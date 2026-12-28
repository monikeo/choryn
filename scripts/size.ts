import {readFile,readdir} from 'node:fs/promises';
import {resolve,relative,sep,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gzipSync,brotliCompressSync,constants} from 'node:zlib';

// Reports the size of the exported build in dist/ (run `npm run build` first):
// what the first page asks for (scripts and stylesheets in index.html), and
// every other script chunk, which loads later or on demand. Sizes are raw,
// gzip (level 6, the usual server default) and brotli. `--json` prints JSON.
const root=fileURLToPath(new URL('../',import.meta.url)),dist=resolve(root,'dist');
const walk=async(dir:string):Promise<string[]>=>(await Promise.all((await readdir(dir,{withFileTypes:true})).map(e=>e.isDirectory()?walk(resolve(dir,e.name)):[resolve(dir,e.name)]))).flat();
const html=await readFile(resolve(dist,'index.html'),'utf8');
const initialScripts=new Set([...html.matchAll(/<script[^>]*\ssrc="([^"]+)"/g)].map(m=>m[1]));
const initialStyles=new Set([...html.matchAll(/<link[^>]*\shref="([^"]+\.css)"/g)].map(m=>m[1]));
interface Entry {path:string; kind:'initial-js'|'initial-css'|'lazy-js'|'other-css'; raw:number; gzip:number; brotli:number}
const entries:Entry[]=[];
for(const file of await walk(resolve(dist,'_next'))){
  const ext=extname(file);if(ext!=='.js'&&ext!=='.css')continue;
  const path='/'+relative(dist,file).split(sep).join('/'),data=await readFile(file);
  const kind:Entry['kind']=ext==='.js'?(initialScripts.has(path)?'initial-js':'lazy-js'):(initialStyles.has(path)?'initial-css':'other-css');
  entries.push({path,kind,raw:data.length,gzip:gzipSync(data,{level:6}).length,brotli:brotliCompressSync(data,{params:{[constants.BROTLI_PARAM_QUALITY]:11}}).length});
}
entries.sort((a,b)=>a.kind.localeCompare(b.kind)||b.gzip-a.gzip);
const total=(kind:Entry['kind'])=>entries.filter(e=>e.kind===kind).reduce((s,e)=>({raw:s.raw+e.raw,gzip:s.gzip+e.gzip,brotli:s.brotli+e.brotli}),{raw:0,gzip:0,brotli:0});
const totals={initialJs:total('initial-js'),initialCss:total('initial-css'),lazyJs:total('lazy-js'),html:{raw:html.length,gzip:gzipSync(html).length,brotli:brotliCompressSync(html).length}};
if(process.argv.includes('--json')){console.log(JSON.stringify({totals,entries},null,1));}
else{
  const kb=(n:number)=>(n/1024).toFixed(1).padStart(7)+' kB';
  console.log('kind         gzip        brotli      raw         file');
  for(const e of entries)console.log(`${e.kind.padEnd(12)} ${kb(e.gzip)} ${kb(e.brotli)} ${kb(e.raw)}  ${e.path}`);
  for(const [name,t] of Object.entries(totals))console.log(`TOTAL ${name.padEnd(10)} gzip ${kb(t.gzip)} · brotli ${kb(t.brotli)} · raw ${kb(t.raw)}`);
}
