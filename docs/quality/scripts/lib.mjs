// Shared helpers for the CHORYN quality-pass measurements (Playwright).
import {chromium,firefox,webkit,devices} from 'playwright';
import {spawn} from 'node:child_process';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
export {chromium,firefox,webkit,devices};
// The studio checkout: three folders up from docs/quality/scripts, unless STUDIO_DIR is set.
export const STUDIO=process.env.STUDIO_DIR||fileURLToPath(new URL('../../../',import.meta.url));
export const sleep=ms=>new Promise(r=>setTimeout(r,ms));

/** Serves dist/ like a typical static host: brotli or gzip when the browser accepts it. */
export async function serveCompressed(port=4190){
  const http=await import('node:http'),fs=await import('node:fs/promises'),path=await import('node:path'),zlib=await import('node:zlib');
  const root=path.resolve(STUDIO,'dist'),types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.ico':'image/x-icon','.woff2':'font/woff2','.txt':'text/plain'},cache=new Map();
  const server=http.createServer(async(req,res)=>{try{const u=decodeURIComponent(new URL(req.url,'http://x').pathname),file=path.resolve(root,'.'+(u==='/'?'/index.html':u==='/offline'?'/offline.html':u));if(!file.startsWith(root)){res.writeHead(403).end();return;}const data=await fs.readFile(file),ext=path.extname(file),accept=String(req.headers['accept-encoding']||''),compressible=/\.(html|js|css|svg|json|txt)$/.test(ext);let body=data,enc=null;if(compressible&&accept.includes('br')){enc='br';body=cache.get(file+'br')||zlib.brotliCompressSync(data);cache.set(file+'br',body);}else if(compressible&&accept.includes('gzip')){enc='gzip';body=cache.get(file+'gz')||zlib.gzipSync(data);cache.set(file+'gz',body);}res.writeHead(200,{'Content-Type':types[ext]||'application/octet-stream',...(enc?{'Content-Encoding':enc}:{}),'Cache-Control':'no-cache'});res.end(body);}catch{res.writeHead(404).end();}});
  // Precompress like a static host's build step, so no request pays for compression.
  const walk=async d=>(await Promise.all((await fs.readdir(d,{withFileTypes:true})).map(e=>e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)]))).flat();
  for(const file of await walk(root))if(/\.(html|js|css|svg|json|txt)$/.test(file)){const data=await fs.readFile(file);cache.set(file+'br',zlib.brotliCompressSync(data));cache.set(file+'gz',zlib.gzipSync(data));}
  await new Promise(ok=>server.listen(port,'127.0.0.1',ok));
  return {url:`http://127.0.0.1:${port}/`,close:()=>server.close()};
}
export const median=list=>{const s=[...list].sort((a,b)=>a-b);return s.length?s[Math.floor((s.length-1)/2)]:0;};
/** Serves dist/ with the project's own preview server on a private port. */
export async function serve(port=4180){
  const child=spawn(process.execPath,['scripts/serve.ts'],{cwd:STUDIO,env:{...process.env,PORT:String(port)}});
  await new Promise((ok,fail)=>{let out='';child.stdout.on('data',d=>{out+=d;if(out.includes('CHORYN Studio'))ok();});child.on('exit',code=>fail(new Error('server exited '+code)));setTimeout(()=>fail(new Error('server timeout')),10000);});
  return {url:`http://127.0.0.1:${port}/`,close:()=>child.kill()};
}
const runtime=name=>import(pathToFileURL(resolve(STUDIO,'.openai/local/test-runtime/src',name)).href);
/** A generated show with `count` dancers (the engine's createProject). */
export async function makeProject(count,name=`QA ${count} dancers`){const {createProject}=await runtime('engine.js');return createProject(name,count);}
/** The sample show a new user starts with, generated once so ids stay the same across pages. */
export async function sampleShow(){const {sampleProject}=await runtime('sample-project.js');return sampleProject();}
/** Puts projects in local storage before the studio starts (once per context), and marks the tour done unless `tour` is set. */
export async function seed(context,projects,{tour=false,level=null}={}){
  await context.addInitScript(([data,tour,level])=>{try{if(localStorage.getItem('qa-seeded'))return;localStorage.setItem('qa-seeded','1');if(data){localStorage.setItem('choryn.projects.v1',data.raw);localStorage.setItem('choryn.activeProject',data.active);}if(!tour)localStorage.setItem('choryn.tour','done');if(level)localStorage.setItem('choryn.level',level);}catch{}},[projects?{raw:JSON.stringify(projects),active:projects[0].id}:null,tour,level]);
}
/** Collects page errors, console errors and failed requests. */
export function watch(page){
  const log={pageErrors:[],consoleErrors:[],failed:[],badStatus:[]};
  page.on('pageerror',e=>log.pageErrors.push(String(e.message||e).slice(0,300)));
  page.on('console',m=>{if(m.type()==='error')log.consoleErrors.push(m.text().slice(0,300));});
  page.on('requestfailed',r=>log.failed.push(r.url()+' '+(r.failure()?.errorText||'')));
  page.on('response',r=>{if(r.status()>=400)log.badStatus.push(r.status()+' '+r.url());});
  return log;
}
export async function ready(page){await page.waitForSelector('.canvas-panel, .feature-page, .performer-portal',{timeout:30000});await sleep(400);}
/** Clicks an element in the page by selector without moving a real pointer (for hidden or off-screen controls). */
export async function fire(page,attr,value){await page.evaluate(([a,v])=>{const b=document.createElement('button');b.setAttribute(a,v);b.hidden=true;document.body.append(b);b.click();b.remove();},[attr,value]);}
export async function closeDialog(page){await page.evaluate(()=>{const d=document.querySelector('#dialog');if(d?.open)d.close();document.querySelector('.tour-card [data-tour="skip"]')?.click();});}
