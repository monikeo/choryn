// Damaged and hostile files for every importer, and damaged links.
// Each case must: raise no uncaught error, show a message, leave the saved
// projects unchanged, and never pollute Object.prototype.
import {chromium,serveCompressed,seed,watch,ready,sleep,sampleShow} from './lib.mjs';
const only=process.argv[2]||'';
const server=await serveCompressed(4220),browser=await chromium.launch(),show=await sampleShow();
const rand=(n,seed=7)=>{const b=Buffer.alloc(n);let s=seed;for(let i=0;i<n;i++){s=(s*1103515245+12345)>>>0;b[i]=s>>>24;}return b;};
const project=JSON.stringify(show);
const png=(w,h)=>{const sig=Buffer.from([137,80,78,71,13,10,26,10]),ihdr=Buffer.alloc(25);ihdr.writeUInt32BE(13,0);ihdr.write('IHDR',4);ihdr.writeUInt32BE(w,8);ihdr.writeUInt32BE(h,12);ihdr[16]=8;ihdr[17]=6;return Buffer.concat([sig,ihdr,Buffer.from([0,0,0,0,73,69,78,68,174,66,96,130])]);};
const deep=(n)=>'['.repeat(n)+']'.repeat(n);
const cases={
  backup:[
    ['empty.json',Buffer.alloc(0)],['random.choryn',rand(4096)],['null.json',Buffer.from('null')],['array.json',Buffer.from('[]')],['number.json',Buffer.from('42')],
    ['proto-pollution.json',Buffer.from(project.replace('{','{"__proto__":{"polluted":"yes"},"constructor":{"prototype":{"polluted2":"yes"}},'))],
    ['performer-proto.json',Buffer.from(project.replace('"performers":[{','"performers":[{"__proto__":{"polluted3":"yes"},'))],
    ['deep-nesting.json',Buffer.from(deep(200000))],
    ['huge-notes.json',Buffer.from(project.replace('"notes":"','"notes":"'+'x'.repeat(12_000_000)))],
    ['truncated.choryn',Buffer.concat([Buffer.from('CHORYN2\n'),Buffer.from([0,0,0,40]),Buffer.from('{"format":"choryn-bundle"')])],
    ['header-too-large.choryn',Buffer.concat([Buffer.from('CHORYN2\n'),Buffer.from([0x7f,0xff,0xff,0xff])])],
    ['wrong-version.json',Buffer.from(project.replace('"schemaVersion":1','"schemaVersion":999'))],
    ['nan-positions.json',Buffer.from(project.replace(/"x":-?[0-9.]+/,'"x":"NaN"'))],
  ],
  audio:[['empty.mp3',Buffer.alloc(0)],['random.mp3',rand(200000)],['text.wav',Buffer.from('this is not audio')],['too-large.wav',null]],
  setlist:[['bad.json',Buffer.from('{not json')],['too-large.json',Buffer.alloc(1_100_000,32)],['proto.json',Buffer.from('{"version":1,"shows":[],"__proto__":{"polluted4":"yes"}}')],['wrong-shape.json',Buffer.from('{"version":1,"shows":[{"id":1,"items":"x"}]}')]],
  dxf:[['empty.dxf',Buffer.alloc(0)],['random.dxf',rand(50000)],['huge-coords.dxf',Buffer.from('0\nSECTION\n2\nENTITIES\n0\nLINE\n8\n0\n10\n1e308\n20\n-1e308\n11\nInfinity\n21\nNaN\n0\nENDSEC\n0\nEOF\n')],['many-lines.dxf',Buffer.from('0\nSECTION\n2\nENTITIES\n'+'0\nLINE\n8\n0\n10\n1\n20\n1\n11\n2\n21\n2\n'.repeat(200000)+'0\nENDSEC\n0\nEOF\n')]],
  image:[['random.png',rand(30000)],['empty.png',Buffer.alloc(0)],['bomb-header.png',png(60000,60000)]],
  video:[['random.mp4',rand(100000)],['empty.mp4',Buffer.alloc(0)]],
};
const results=[];
async function open(){const context=await browser.newContext({viewport:{width:1440,height:900}});await seed(context,[show],{level:'pro'});const page=await context.newPage(),log=watch(page);await page.goto(server.url,{waitUntil:'load'});await ready(page);await page.evaluate(()=>document.querySelector('.tour-card [data-tour="skip"]')?.click());return {context,page,log};}
const state=page=>page.evaluate(()=>({production:document.querySelector('#production-message')?.textContent||'',stored:localStorage.getItem('choryn.projects.v1')?.length||0,polluted:['polluted','polluted2','polluted3','polluted4'].filter(k=>({})[k]!==undefined),toast:document.querySelector('#toast')?.textContent||'',dialog:document.querySelector('#dialog')?.open?document.querySelector('#dialog h2')?.textContent:'',formRequired:[...document.querySelectorAll('#dialog form')].map(f=>f.checkValidity?.()===false).some(Boolean)}));
async function run(kind,name,data,feed){
  const {context,page,log}=await open();const before=await state(page);let thrown='';
  try{await feed(page,{name,mimeType:'application/octet-stream',buffer:data});}catch(e){thrown=e.message.slice(0,160);}
  await sleep(kind==='audio'||kind==='video'?2500:1500);const after=await state(page);
  results.push({kind,file:name,bytes:data.length,uncaught:[...log.pageErrors].slice(0,2),consoleErrors:log.consoleErrors.slice(0,2),message:(after.production||after.toast||after.dialog||'').slice(0,110),projectChanged:after.stored!==before.stored,polluted:after.polluted,harness:thrown});
  await context.close();
}
const fire=(page,a,v)=>page.evaluate(([a,v])=>{const b=document.createElement('button');b.setAttribute(a,v);b.hidden=true;document.body.append(b);b.click();b.remove();},[a,v]);
if(!only||only==='backup')for(const [n,d] of cases.backup)await run('backup',n,d,(page,f)=>page.setInputFiles('#backup-input',f));
const {writeFileSync:wf}=await import('node:fs'),bigPath=new URL('too-large.wav',import.meta.url).pathname.replace(/^\/([A-Z]:)/,'$1');wf(bigPath,Buffer.alloc(51*1024*1024));
if(!only||only==='audio')for(const [n,d] of cases.audio)await run('audio',n,d||Buffer.alloc(0),(page,f)=>page.setInputFiles('#audio-input',d?f:bigPath));
if(!only||only==='setlist')for(const [n,d] of cases.setlist)await run('setlist',n,d,async(page,f)=>{await page.evaluate(()=>{const i=[...document.querySelectorAll('input[type=file]')].find(i=>i.accept==='.json,application/json');i.dataset.qa='setlist';});await page.setInputFiles('input[data-qa="setlist"]',f);});
if(!only||only==='video')for(const [n,d] of cases.video)await run('reference video',n,d,async(page,f)=>{await page.evaluate(()=>{const i=[...document.querySelectorAll('input[type=file]')].find(i=>i.accept==='video/*');i.dataset.qa='video';});await page.setInputFiles('input[data-qa="video"]',f);});
if(!only||only==='dxf')for(const [n,d] of cases.dxf)await run('dxf',n,d,async(page,f)=>{await page.evaluate(()=>{const b=document.createElement('button');b.dataset.production='tab';b.dataset.tab='stage';b.hidden=true;document.body.append(b);b.click();b.remove();});await sleep(500);const input=page.locator('#dialog input[type=file][accept=".dxf"]');if(!await input.count())throw new Error('DXF input not found');await input.setInputFiles(f);await page.evaluate(()=>{const i=document.querySelector('#dialog input[accept=".dxf"]');i.closest('form')?.requestSubmit();});});
if(!only||only==='image')for(const [n,d] of cases.image)await run('stage image',n,d,async(page,f)=>{await page.evaluate(()=>{const b=document.createElement('button');b.dataset.production='tab';b.dataset.tab='stage';b.hidden=true;document.body.append(b);b.click();b.remove();});await sleep(500);const input=page.locator('#dialog input[type=file][accept^="image/"]');if(!await input.count())throw new Error('image input not found');await input.setInputFiles({...f,mimeType:'image/png'});await page.evaluate(()=>{const i=document.querySelector('#dialog input[accept^="image/"]');i.closest('form')?.requestSubmit();});});
// Damaged links.
const b64=s=>Buffer.from(s).toString('base64');
if(!only||only==='link')for(const [n,hash] of [['rehearsal: not base64','#rehearsal=%%%%'],['rehearsal: base64 of garbage','#rehearsal='+b64('garbage')],['rehearsal: not a project','#rehearsal='+b64('{"a":1}')],['rehearsal: prototype pollution','#rehearsal='+b64(project.replace('{','{"__proto__":{"polluted":"yes"},'))],['rehearsal: 8 MB','#rehearsal='+'A'.repeat(8*1024*1024)],['part: unknown dancer','#part=nobody:'+b64(project)],['part: bad id characters','#part=<img>:'+b64(project)],['part: valid','#part='+show.performers[1].id+':'+b64(project)]]){
  const context=await browser.newContext({viewport:{width:1440,height:900}});await seed(context,[show],{level:'pro'});const page=await context.newPage(),log=watch(page);
  await page.goto(server.url+hash,{waitUntil:'load'}).catch(()=>{});await sleep(1500);
  const r=await page.evaluate(()=>({badge:document.querySelector('.project-badge')?.textContent||'',portal:document.querySelector('.portal-profile h2')?.textContent||'',toast:document.querySelector('#toast')?.textContent||'',polluted:({}).polluted!==undefined,ready:!!document.querySelector('.canvas-panel,.feature-page')})).catch(e=>({error:e.message}));
  results.push({kind:'link',file:n,uncaught:log.pageErrors.slice(0,2),consoleErrors:log.consoleErrors.slice(0,2),message:r.toast||r.portal||r.badge||'',readOnly:r.badge==='VIEW ONLY',polluted:r.polluted?['polluted']:[],ready:r.ready});
  await context.close();
}
await browser.close();server.close();
console.log(JSON.stringify(results,null,1));
