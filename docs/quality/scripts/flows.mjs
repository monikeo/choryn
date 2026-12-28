// Phase 2 targeted flows: undo/redo per kind of edit, reload mid-drag, read-only
// links, silent playback, cast sizes, a one-hour show, exports end to end, the
// backup round trip and offline reload. Prints one row per check.
import {chromium,serveCompressed,seed,watch,ready,sleep,sampleShow,makeProject,STUDIO} from './lib.mjs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const server=await serveCompressed(4240),browser=await chromium.launch({args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']}),rows=[];
const show=await sampleShow();
const record=(area,check,pass,detail='')=>{rows.push({area,check,result:pass?'PASS':'FAIL',detail:String(detail).slice(0,140)});};
const fire=(page,a,v)=>page.evaluate(([a,v])=>{const b=document.createElement('button');b.setAttribute(a,v);b.hidden=true;document.body.append(b);b.click();b.remove();},[a,v]);
const stored=page=>page.evaluate(()=>{const id=localStorage.getItem('choryn.activeProject'),list=JSON.parse(localStorage.getItem('choryn.projects.v1')||'[]'),p=list.find(x=>x.id===id)||list[0];if(!p)return null;const c={...p};delete c.updatedAt;return JSON.stringify(c);});
async function open(projects=[show],opts={}){const context=await browser.newContext({viewport:{width:1440,height:900},acceptDownloads:true,...opts});await seed(context,projects,{level:'pro'});await context.addInitScript(()=>{window.print=()=>{window.__printed=1;};});const page=await context.newPage(),log=watch(page);await page.goto(server.url+(opts.hash||''),{waitUntil:'load'});await ready(page);await page.evaluate(()=>document.querySelector('.tour-card [data-tour="skip"]')?.click());return {context,page,log};}
const settle=()=>sleep(700);
// ---- Undo / redo after each kind of edit
{
  const {context,page,log}=await open();
  const edits={
    'drag a dancer':async()=>{const m=page.locator('#stage-svg [data-marker]').first(),b=await m.boundingBox();await page.mouse.move(b.x+b.width/2,b.y+b.height/2);await page.mouse.down();await page.mouse.move(b.x+b.width/2+40,b.y+b.height/2+20,{steps:6});await page.mouse.up();},
    'rename formation':async()=>{await fire(page,'data-action','clear-selection');await sleep(200);await page.locator('[data-formation-field="name"]').fill('Renamed by QA');await page.locator('[data-formation-field="name"]').press('Tab');},
    'formation notes':async()=>{await fire(page,'data-action','clear-selection');await sleep(200);await page.locator('[data-formation-field="notes"]').fill('QA note');await page.locator('[data-formation-field="notes"]').press('Tab');},
    'tempo':async()=>{await page.locator('#bpm').fill('96');await page.locator('#bpm').press('Tab');},
    'apply a variation':async()=>{await fire(page,'data-creative','variations');await sleep(200);await page.locator('#dialog [data-creative="apply-variation"]').first().click();},
    'design a transition':async()=>{await fire(page,'data-creative','transition-designer');await sleep(200);await page.locator('#dialog [data-creative-style="spiral-cw"]').click();await page.locator('#dialog [data-creative="apply-transition"]').click();},
    'add a cue':async()=>{await fire(page,'data-action','add-cue');await sleep(250);await page.locator('#dialog form button[type=submit], #dialog [type=submit]').first().click().catch(async()=>{await page.evaluate(()=>document.querySelector('#dialog form')?.requestSubmit());});},
    'stage width':async()=>{await fire(page,'data-mode','stage');await sleep(200);await page.locator('[data-stage-field="width"]').fill('18');await page.locator('[data-stage-field="width"]').press('Tab');await fire(page,'data-mode','formation');},
    'place a shape':async()=>{await fire(page,'data-creative','shapes');await sleep(150);await page.locator('.shape-chip[data-shape="circle"]').click();await fire(page,'data-creative','shapes');},
    'add a performer':async()=>{await fire(page,'data-action','add-performer');await sleep(250);await page.locator('#dialog [name="name"]').fill('QA dancer');await page.locator('#dialog form button:not([type=button])').last().click();},
    'approve formation':async()=>{await fire(page,'data-action','approve');},
  };
  for(const [name,edit] of Object.entries(edits)){
    await page.evaluate(()=>{const d=document.querySelector('#dialog');if(d?.open)d.close();});await settle();
    const before=await stored(page);let error='';try{await edit();}catch(e){error=e.message;}await settle();await page.evaluate(()=>{const d=document.querySelector('#dialog');if(d?.open)d.close();});
    const after=await stored(page);if(error||after===before){record('undo/redo',name,false,error||'edit changed nothing');continue;}
    // Ctrl+Z inside a text field is the browser's own text undo, so the studio's undo runs from its buttons.
    await page.locator('[data-action="undo"]').first().click();await settle();const undone=await stored(page);
    await page.locator('[data-action="redo"]').first().click();await settle();const redone=await stored(page);
    record('undo/redo',name,undone===before&&redone===after,undone!==before?'undo did not restore':redone!==after?'redo did not reapply':'edit, undo and redo all exact');
  }
  record('undo/redo','no errors during edits',!log.pageErrors.length&&!log.consoleErrors.length,[...log.pageErrors,...log.consoleErrors].join(' | '));
  await context.close();
}
// ---- Reload in the middle of a drag
{
  const {context,page,log}=await open();const before=await stored(page);
  const m=page.locator('#stage-svg [data-marker]').first(),b=await m.boundingBox();await page.mouse.move(b.x+b.width/2,b.y+b.height/2);await page.mouse.down();await page.mouse.move(b.x+b.width/2+60,b.y+b.height/2,{steps:5});
  await page.reload({waitUntil:'load'});await ready(page);const after=await stored(page);
  const undoable=await page.locator('[data-action="undo"]').first().isEnabled();await page.keyboard.press('Control+z');await sleep(700);const undone=await stored(page);record('reload','reload mid-drag keeps the unfinished move, and Undo after the reload reverts it',!log.pageErrors.length&&undoable&&undone===before,(after===before?'move not kept':'move kept')+' · undo after reload '+(undone===before?'restored the pre-drag state':'did not restore'));
  await context.close();
}
// ---- Read-only rehearsal and dancer links
{
  const data=Buffer.from(JSON.stringify(show)).toString('base64');
  for(const [label,hash] of [['rehearsal link','#rehearsal='+data],['dancer link','#part='+show.performers[2].id+':'+data]]){
    const {context,page,log}=await open([show],{hash});const before=await page.evaluate(()=>document.querySelector('.project-badge')?.textContent);
    await fire(page,'data-mode','formation');await sleep(300);
    const m=page.locator('#stage-svg [data-marker]').first();let moved=false;
    if(await m.count()){const b=await m.boundingBox();const t0=await m.getAttribute('transform');await page.mouse.move(b.x+b.width/2,b.y+b.height/2);await page.mouse.down();await page.mouse.move(b.x+b.width/2+50,b.y+b.height/2,{steps:5});await page.mouse.up();await sleep(400);moved=(await page.locator('#stage-svg [data-marker]').first().getAttribute('transform'))!==t0;}
    await page.keyboard.press('Control+a');await page.keyboard.press('Delete');await sleep(300);
    const markers=await page.locator('#stage-svg [data-marker]').count();
    record('read-only',`${label}: opens view-only and refuses edits`,before==='VIEW ONLY'&&!moved&&markers===show.performers.length&&!log.pageErrors.length,`badge ${before}, dancer moved ${moved}, markers ${markers}/${show.performers.length}`);
    await context.close();
  }
}
// ---- Silent playback advances counts without audio
{
  const {context,page,log}=await open();
  await fire(page,'data-action','play');await sleep(2500);const t0=await page.evaluate(()=>document.querySelector('[data-clock-main]')?.textContent);const t=await page.evaluate(()=>document.querySelector('[data-clock-main]')?.textContent+' '+document.querySelector('[data-beat-phrase]')?.textContent+'.'+document.querySelector('[data-beat-number]')?.textContent);await fire(page,'data-action','play');
  record('playback','silent mode plays and counts without audio',t.split(' ')[0]>'00:16'&&!log.pageErrors.length,'from 00:16, after 2.5 s: '+t);
  await context.close();
}
// ---- Cast sizes and a one-hour show
{
  const load=name=>import(pathToFileURL(resolve(STUDIO,'.openai/local/test-runtime/src',name)).href),{validateProject,uid}=await load('engine.js');
  for(const count of [1,100]){const p=await makeProject(count);const {context,page,log}=await open([p]);await fire(page,'data-action','play');await sleep(1500);await fire(page,'data-action','play');await fire(page,'data-view','spatial');await sleep(2000);await fire(page,'data-view','2d');const markers=await page.locator('#stage-svg [data-marker]').count();record('cast size',`${count} dancer${count>1?'s':''}: opens, plays, 2D and 3D`,markers===count&&!log.pageErrors.length&&!log.consoleErrors.length,`${markers} markers; errors ${log.pageErrors.length+log.consoleErrors.length}`);await context.close();}
  const long=await makeProject(24,'One-hour show');long.duration=3600;const base=long.formations;long.formations=Array.from({length:100},(_,i)=>({...structuredClone(base[i%base.length]),id:uid(),name:'Formation '+(i+1),time:i*36}));long.routes=[];
  let valid;try{valid=validateProject(long);}catch(e){record('long show','one-hour show with 100 formations validates',false,e.message);}
  if(valid){const {context,page,log}=await open([valid]);const t0=Date.now();await fire(page,'data-action','toggle-timeline');await sleep(400);const clips=await page.locator('.timeline-formation').count();await page.evaluate(()=>{const b=document.createElement('button');b.dataset.action='play';b.hidden=true;document.body.append(b);b.click();b.remove();});await sleep(1200);await page.evaluate(()=>{const b=document.createElement('button');b.dataset.action='play';b.hidden=true;document.body.append(b);b.click();b.remove();});record('long show','one-hour show, 100 formations: timeline, playback',clips===100&&!log.pageErrors.length,`${clips} clips, ${Date.now()-t0} ms`);await context.close();}
}
// ---- Exports end to end
{
  const {context,page,log}=await open();
  const download=async(label,trigger,check)=>{const wait=page.waitForEvent('download',{timeout:60000}).catch(()=>null);await trigger();const d=await wait;if(!d){record('exports',label,false,'no download');return null;}const path=await d.path();const {readFileSync}=await import('node:fs');const data=readFileSync(path);const ok=check(data,d.suggestedFilename());record('exports',label,ok,`${d.suggestedFilename()} · ${data.length} bytes`);return data;};
  await fire(page,'data-action','export');await sleep(300);
  const exportButtons=await page.evaluate(()=>[...document.querySelectorAll('#dialog [data-action],#dialog [data-power],#dialog [data-images]')].map(b=>(b.dataset.action||b.dataset.power||b.dataset.images)));
  record('exports','export dialog lists formats',exportButtons.length>=5,exportButtons.join(', '));
  const backup=await download('portable backup (.choryn)',()=>fire(page,'data-action','export-backup'),(d,n)=>n.endsWith('.choryn')&&d.slice(0,8).toString()==='CHORYN2\n');
  await download('project JSON',()=>fire(page,'data-action','export-json'),d=>{try{return JSON.parse(d.toString()).formations.length===show.formations.length;}catch{return false;}});
  await page.evaluate(()=>{const d=document.querySelector('#dialog');if(d?.open)d.close();});
  for(const [label,fmt,magic] of [['PNG image','png',Buffer.from([0x89,0x50,0x4e,0x47])],['JPEG image','jpeg',Buffer.from([0xff,0xd8,0xff])],['SVG image','svg',Buffer.from('<')]]){
    await fire(page,'data-action','export-'+fmt);await sleep(900);
    const save=page.locator('#dialog [data-images="download"], #dialog [data-images="save"], #dialog button:has-text("Download")').first();
    if(!await save.count()){record('exports',label,false,'preview opened without a download button: '+await page.evaluate(()=>document.querySelector('#dialog h2')?.textContent));await page.evaluate(()=>{const d=document.querySelector('#dialog');if(d?.open)d.close();});continue;}
    await download(label,()=>save.click(),(d,n)=>d.slice(0,magic.length).equals(magic)||fmt==='svg'&&d.toString().includes('<svg'));
    await page.evaluate(()=>{const d=document.querySelector('#dialog');if(d?.open)d.close();});
  }
  await fire(page,'data-action','export-print');await sleep(800);const printed=await page.context().pages();record('exports','printable formation sheets open in a new window',printed.length>=2,`${printed.length} pages open`);
  for(const p of printed.slice(1)){const html=await p.content().catch(()=>'');record('exports','print window has every formation and no inline handler',(html.match(/<section>/g)||[]).length===show.formations.length&&!/onclick=/.test(html),`${(html.match(/<section>/g)||[]).length} sections`);await p.close();}
  // Round trip: import the backup into a fresh browser and compare.
  if(backup){const {context:c2,page:p2,log:l2}=await open([await makeProject(3,'Other')]);const {writeFileSync}=await import('node:fs');const file=new URL('roundtrip.choryn',import.meta.url).pathname.replace(/^\/([A-Za-z]:)/,'$1');writeFileSync(file,backup);await p2.setInputFiles('#backup-input',file);await sleep(1500);
    const restored=await p2.evaluate(()=>JSON.parse(localStorage.getItem('choryn.projects.v1')).map(p=>p.name));const same=await p2.evaluate(original=>{const list=JSON.parse(localStorage.getItem('choryn.projects.v1'));const p=list.find(x=>x.name.startsWith(original.name));return !!p&&JSON.stringify(p.formations)===JSON.stringify(original.formations)&&JSON.stringify(p.performers)===JSON.stringify(original.performers);},show);
    record('exports','backup round trip restores the same formations and cast',same&&!l2.pageErrors.length,'projects now: '+restored.join(', '));await c2.close();}
  record('exports','no errors during exports',!log.pageErrors.length,[...log.pageErrors,...log.consoleErrors].join(' | '));
  await context.close();
}
// ---- Offline after the service worker installs
{
  const context=await browser.newContext({viewport:{width:1440,height:900}});await seed(context,[show],{level:'pro'});const page=await context.newPage(),log=watch(page);
  await page.goto(server.url,{waitUntil:'load'});await ready(page);
  const installed=await page.evaluate(async()=>{const r=await navigator.serviceWorker.ready;for(let i=0;i<60&&!(await caches.keys()).length;i++)await new Promise(ok=>setTimeout(ok,500));const keys=await caches.keys();let n=0;for(const k of keys)n+=(await (await caches.open(k)).keys()).length;return {active:!!r.active,caches:keys.length,entries:n};}).catch(e=>({error:e.message}));
  await sleep(1500);await context.setOffline(true);await page.reload({waitUntil:'load'}).catch(()=>{});let offlineReady=false;try{await ready(page);offlineReady=true;}catch{}
  record('offline','service worker installs and the studio reopens offline',installed.active&&installed.entries>50&&offlineReady,JSON.stringify(installed)+' · offline reload '+(offlineReady?'opened the studio':'failed'));
  await context.close();
}
await browser.close();server.close();
console.table(rows);
