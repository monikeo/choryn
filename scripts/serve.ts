import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {networkInterfaces} from 'node:os';

// Previews the exported Next.js site in dist/ (run `npm run build` first). Use `npm run dev` for hot reload.
const root=resolve(fileURLToPath(new URL('../',import.meta.url)),'dist');
// `npm run start:lan` (or `--lan`) also answers other devices on this Wi-Fi, so a real iPhone or iPad can open
// the build. It serves the read-only files in dist/ only; stop it when you are done on a shared network.
const port=Number(process.env.PORT||4173),lan=process.argv.includes('--lan')||process.env.HOST==='0.0.0.0';
// The headers dist/_headers asks static hosts for. The page's own <meta> Content-Security-Policy covers
// scripts and resources; frame-ancestors has to come from a header.
const SECURITY_HEADERS={'X-Content-Type-Options':'nosniff','Content-Security-Policy':"frame-ancestors 'none'",'X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','Permissions-Policy':'camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=(), bluetooth=(), hid=()','Cross-Origin-Opener-Policy':'same-origin'};
const types:Record<string,string>={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.json':'application/json; charset=utf-8','.webmanifest':'application/manifest+json','.txt':'text/plain; charset=utf-8','.png':'image/png','.ico':'image/x-icon','.woff2':'font/woff2','.woff':'font/woff'};
http.createServer(async(req,res)=>{
  try{
    const pathname=decodeURIComponent(new URL(req.url||'/','http://localhost').pathname);
    // No dotfiles, and nothing Windows would reinterpret: alternate data streams (:), backslashes, NUL,
    // or a trailing dot or space (Windows drops those, so "index.html." would open index.html).
    if(pathname.split('/').some(part=>part.startsWith('.')&&part!=='.')||/[:\\\0]|[. ]$/.test(pathname)){res.writeHead(403).end();return;}
    const path=resolve(root,`.${pathname==='/'?'/index.html':pathname==='/offline'?'/offline.html':pathname}`);
    if(path!==root&&!path.startsWith(root+sep)){res.writeHead(403).end();return;}
    const data=await readFile(path);
    res.writeHead(200,{'Content-Type':types[extname(path)]||'application/octet-stream','Cache-Control':'no-cache',...SECURITY_HEADERS});
    res.end(data);
  }catch{res.writeHead(404).end('Not found');}
}).listen(port,lan?'0.0.0.0':'127.0.0.1',()=>{
  console.log(`CHORYN Studio: http://127.0.0.1:${port}`);
  if(!lan)return;
  const addresses=Object.values(networkInterfaces()).flat().filter(a=>a&&a.family==='IPv4'&&!a.internal).map(a=>a!.address);
  for(const address of addresses)console.log(`On your phone or tablet (same Wi-Fi): http://${address}:${port}`);
  if(!addresses.length)console.log('No Wi-Fi or network address was found on this computer.');
  console.log('Over plain http the studio runs normally, but installing it as an app and offline mode need https or localhost.');
});
