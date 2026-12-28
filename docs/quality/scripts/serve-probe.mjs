// Probes the preview server (npm start / start:lan) with hostile paths.
// Anything outside dist/, any dotfile, and Windows device names must not be served.
import {serve,sleep} from './lib.mjs';
import http from 'node:http';
const server=await serve(4230);
const get=path=>new Promise(resolve=>{const req=http.request({host:'127.0.0.1',port:4230,path,method:'GET',timeout:4000},res=>{let n=0;res.on('data',d=>n+=d.length);res.on('end',()=>resolve({status:res.statusCode,bytes:n,type:res.headers['content-type']||'',headers:res.headers}));});req.on('timeout',()=>{req.destroy();resolve({status:'TIMEOUT'});});req.on('error',e=>resolve({status:'ERROR '+e.code}));req.end();});
const paths=['/','/index.html','/../package.json','/..%2fpackage.json','/%2e%2e/package.json','/..%5cpackage.json','/%2e%2e%5c%2e%2e%5cpackage.json','/.git/config','/.env','/src/.hidden','/_next/../../package.json','/CON','/nul','/aux.txt','/index.html::$DATA','/index.html.','/%00','/%zz','/'+'a'.repeat(5000),'//etc/passwd','/C:/Windows/win.ini','/sw.js','/manifest.json'];
const out=[];for(const p of paths){const r=await get(p);out.push({path:p.length>60?p.slice(0,60)+'…':p,status:r.status,bytes:r.bytes,type:r.type,nosniff:r.headers?.['x-content-type-options']||''});}
server.close();console.table(out);
