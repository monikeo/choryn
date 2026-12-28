// Phase 1 + 2: harvests every routed control of the studio on each screen,
// then clicks each one (and each control inside the dialogs they open) in a
// production build, recording errors and what visibly happened.
// Usage: node crawl.mjs [--engine=chromium|firefox|webkit] [--width=1440] [--height=900] [--level=pro]
import {chromium,firefox,webkit,serveCompressed,seed,watch,ready,sleep,sampleShow} from './lib.mjs';
import {writeFileSync} from 'node:fs';
const arg=(k,d)=>(process.argv.find(a=>a.startsWith(`--${k}=`))||`--${k}=${d}`).split('=')[1];
const engineName=arg('engine','chromium'),width=Number(arg('width',1440)),height=Number(arg('height',900)),level=arg('level','pro'),only=arg('only','');
const engines={chromium,firefox,webkit};
const NS=['action','creative','power','feature-action','score','production','mode','view','tab','ensemble','rehearsal','workbench','images','pwa','nav','timeline-action','preset','open-project','formation','cue','stage-object','design-command','design-kind','tour','beat-cue'];
const SELECTOR=NS.map(n=>`[data-${n}]`).join(',');
// Screens: how to reach them from a fresh studio.
const SCREENS=[
  {name:'studio 2D',setup:[]},
  {name:'studio 2D, dancer selected',setup:[['select']]},
  {name:'studio 3D',setup:[['data-view','spatial'],['wait',2500]]},
  {name:'studio, timeline expanded',setup:[['data-action','toggle-timeline']]},
  {name:'stage settings',setup:[['data-mode','stage']]},
  {name:'notes',setup:[['data-mode','notes']]},
  ...['choreography','production','rehearsals','review','reports','performer'].map(m=>({name:`mode: ${m}`,setup:[['data-mode',m]]})),
];
const DESTRUCTIVE=/remove|delete|trash|clear|reset|discard|confirm-delete|archive/i;
const browser=await engines[engineName].launch();
const server=await serveCompressed(Number(arg('port',4194+['chromium','firefox','webkit'].indexOf(engineName))));
const inventory=new Map(),results=[],seedFile=arg('seed',''),show=seedFile?JSON.parse((await import('node:fs')).readFileSync(new URL(seedFile,import.meta.url),'utf8')):await sampleShow();
const key=(ns,value)=>`${ns}=${value}`;
async function freshPage(){
  const context=await browser.newContext({viewport:{width,height},acceptDownloads:true});
  await seed(context,[show],{level});
  await context.addInitScript(()=>{window.print=()=>{window.__printed=(window.__printed||0)+1;};window.open=()=>{window.__opened=(window.__opened||0)+1;return null;};try{Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>{window.__clip=t;},readText:async()=>''},configurable:true});}catch{}try{navigator.share=async()=>{window.__shared=1;};navigator.canShare=()=>true;}catch{}});
  const page=await context.newPage(),log=watch(page);
  page.on('dialog',d=>{log.nativeDialogs=(log.nativeDialogs||[]);log.nativeDialogs.push(d.type()+': '+d.message().slice(0,120));d.dismiss().catch(()=>{});});
  page.on('filechooser',fc=>{log.fileChoosers=(log.fileChoosers||0)+1;fc.setFiles([]).catch(()=>{});});
  page.on('download',d=>{log.downloads=(log.downloads||[]);log.downloads.push(d.suggestedFilename());d.cancel().catch(()=>{});});
  await page.goto(server.url,{waitUntil:'load'});await ready(page);
  await page.evaluate(()=>{document.querySelector('.tour-card [data-tour="skip"]')?.click();});
  return {context,page,log};
}
async function setupScreen(page,screen){
  for(const [a,v] of screen.setup){
    if(a==='wait'){await sleep(v);continue;}
    if(a==='select'){await page.evaluate(()=>{const m=document.querySelector('#stage-svg [data-marker]');m?.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,button:0,pointerId:1,pointerType:'mouse',clientX:0,clientY:0}));m?.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,button:0,pointerId:1,pointerType:'mouse'}));m?.focus();m?.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));});await sleep(300);continue;}
    await page.evaluate(([a,v])=>{const b=document.createElement('button');b.setAttribute(a,v);b.hidden=true;document.body.append(b);b.click();b.remove();},[a,v]);await sleep(450);
  }
}
const harvest=(page,scope)=>page.evaluate(([sel,scope,ns])=>{
  const root=scope?document.querySelector(scope):document;if(!root)return [];
  const area=el=>{const map=[['#dialog','dialog'],['.app-header','header'],['.app-rail','rail'],['.project-nav','project nav'],['.native-nav','phone nav'],['.inspector','inspector'],['.assets-panel','workspace panel'],['.timeline','timeline'],['.canvas-toolbar','stage toolbar'],['.canvas-bottom','stage controls'],['.shape-palette','shapes palette'],['.stage-viewport','stage'],['.feature-page','feature page'],['.formation-strip','formation strip'],['.status-bar','status bar'],['.tour-card','tour']];for(const [s,n] of map)if(el.closest(s))return n;return 'other';};
  const out=[];
  for(const el of root.querySelectorAll(sel)){
    const n=ns.find(n=>el.hasAttribute('data-'+n));const value=el.getAttribute('data-'+n);
    const r=el.getBoundingClientRect(),st=getComputedStyle(el),visible=r.width>0&&r.height>0&&st.visibility!=='hidden'&&st.display!=='none';
    const label=(el.getAttribute('aria-label')||el.getAttribute('title')||el.textContent||'').replace(/\s+/g,' ').trim().slice(0,70);
    out.push({ns:n,value,label,visible,disabled:!!el.disabled||el.getAttribute('aria-disabled')==='true',area:area(el),tag:el.tagName.toLowerCase(),w:Math.round(r.width),h:Math.round(r.height)});
  }
  return out;
},[SELECTOR,scope,NS]);
async function observe(page,log,fn){
  const before={errors:log.pageErrors.length+log.consoleErrors.length,downloads:(log.downloads||[]).length,choosers:log.fileChoosers||0,natives:(log.nativeDialogs||[]).length};
  const pre=await page.evaluate(()=>({mode:document.querySelector('.mode-tabs .active')?.dataset.mode||'',html:document.querySelector('#app')?.innerHTML.length||0,dialog:document.querySelector('#dialog')?.open||false,toast:document.querySelector('#toast')?.textContent||''}));
  let thrown='';try{await fn();}catch(e){thrown=e.message.slice(0,200);}
  await sleep(450);
  const post=await page.evaluate(()=>({xss:(window.__xss||0)+(document.querySelector('[data-xss]')?1:0)+[...document.querySelectorAll('iframe,object,embed')].length*0,mode:document.querySelector('.mode-tabs .active')?.dataset.mode||'',html:document.querySelector('#app')?.innerHTML.length||0,dialog:document.querySelector('#dialog')?.open||false,title:document.querySelector('#dialog h2')?.textContent||'',toast:document.querySelector('#toast.visible')?.textContent||'',printed:window.__printed||0,opened:window.__opened||0,clip:!!window.__clip,shared:!!window.__shared}));
  const errors=[...log.pageErrors,...log.consoleErrors].slice(before.errors);if(post.xss)errors.push('XSS: an injected payload ran or became an element');
  const effects=[];
  if(post.dialog)effects.push(`dialog “${post.title}”`);if(post.toast&&post.toast!==pre.toast)effects.push(`toast “${post.toast.slice(0,80)}”`);
  if(post.mode!==pre.mode)effects.push(`mode → ${post.mode}`);if((log.downloads||[]).length>before.downloads)effects.push('download '+log.downloads.at(-1));
  if((log.fileChoosers||0)>before.choosers)effects.push('file chooser');if((log.nativeDialogs||[]).length>before.natives)effects.push('native '+log.nativeDialogs.at(-1));
  if(post.printed)effects.push('print');if(post.opened)effects.push('window.open');if(post.clip)effects.push('clipboard');if(post.shared)effects.push('share sheet');
  if(!effects.length&&post.html!==pre.html)effects.push('workspace updated');
  return {errors:thrown?[...errors,'click: '+thrown]:errors,effects,dialogTitle:post.dialog?post.title:null};
}
const clickControl=(page,c,scope)=>page.evaluate(([c,scope])=>{const root=scope?document.querySelector(scope):document;const list=[...root.querySelectorAll(`[data-${c.ns}]`)].filter(el=>el.getAttribute('data-'+c.ns)===c.value);const el=list.find(el=>{const r=el.getBoundingClientRect();return r.width>0&&r.height>0;})||list[0];if(!el)throw new Error('control gone');el.scrollIntoView?.({block:'nearest'});if(typeof el.click==='function')el.click();else el.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));},[c,scope]);
for(const screen of SCREENS){
  if(only&&!screen.name.includes(only))continue;
  let {context,page,log}=await freshPage();await setupScreen(page,screen);
  const controls=(await harvest(page,null)).filter(c=>c.area!=='dialog');
  const seen=new Set();
  for(const c of controls){
    const k=key(c.ns,c.value);if(!inventory.has(k))inventory.set(k,{...c,screens:new Set(),results:[]});inventory.get(k).screens.add(screen.name);
    if(seen.has(k))continue;seen.add(k);
    if(!c.visible||c.disabled){inventory.get(k).results.push({screen:screen.name,status:c.disabled?'disabled here':'hidden here'});continue;}
    const destructive=DESTRUCTIVE.test(c.value);
    const r=await observe(page,log,()=>clickControl(page,c,null));
    const entry={screen:screen.name,status:r.errors.length?'ERROR':r.effects.length?'ok':'no visible effect',effects:r.effects,errors:r.errors};
    inventory.get(k).results.push(entry);
    // Controls inside the dialog this control opened (one level deep).
    if(r.dialogTitle){
      const inner=(await harvest(page,'#dialog')).filter(x=>x.visible&&!x.disabled&&!(x.ns==='action'&&x.value==='close-dialog'));
      const innerSeen=new Set();
      for(const d of inner){
        const ik=key(d.ns,d.value);if(innerSeen.has(ik))continue;innerSeen.add(ik);
        if(!inventory.has(ik))inventory.set(ik,{...d,screens:new Set(),results:[]});inventory.get(ik).screens.add(`${screen.name} › ${r.dialogTitle}`);
        // Reopen the parent dialog so each inner control starts from the same state.
        await page.evaluate(()=>{const dlg=document.querySelector('#dialog');if(dlg?.open)dlg.close();});await observe(page,log,()=>clickControl(page,c,null));
        const ir=await observe(page,log,()=>clickControl(page,d,'#dialog'));
        inventory.get(ik).results.push({screen:`${screen.name} › ${r.dialogTitle}`,status:ir.errors.length?'ERROR':ir.effects.length?'ok':'no visible effect',effects:ir.effects,errors:ir.errors});
        if(DESTRUCTIVE.test(d.value)||ir.errors.length){await context.close();({context,page,log}=await freshPage());await setupScreen(page,screen);}
      }
    }
    await page.evaluate(()=>{const d=document.querySelector('#dialog');if(d?.open)d.close();document.querySelector('.tour-card [data-tour="skip"]')?.click();document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));});
    if(destructive||r.errors.length||r.effects.some(e=>e.startsWith('mode'))){await context.close();({context,page,log}=await freshPage());await setupScreen(page,screen);}
  }
  await context.close();
}
await browser.close();server.close();
const rows=[...inventory.values()].map(v=>({ns:v.ns,value:v.value,label:v.label,area:v.area,tag:v.tag,size:`${v.w}×${v.h}`,screens:[...v.screens],results:v.results}));
const file=`crawl-${engineName}-${width}x${height}-${level}${seedFile?'-'+seedFile.replace(/\.json$/,''):''}.json`;writeFileSync(new URL(file,import.meta.url),JSON.stringify(rows,null,1));
const errorRows=rows.filter(r=>r.results.some(x=>x.status==='ERROR'));
console.log(JSON.stringify({engine:engineName,viewport:`${width}x${height}`,level,controls:rows.length,clicked:rows.filter(r=>r.results.some(x=>x.status==='ok'||x.status==='ERROR'||x.status==='no visible effect')).length,withErrors:errorRows.length,noEffect:rows.filter(r=>r.results.length&&r.results.every(x=>x.status==='no visible effect')).length,errors:errorRows.map(r=>({control:`${r.ns}=${r.value}`,label:r.label,errors:r.results.filter(x=>x.status==='ERROR').map(x=>x.screen+': '+x.errors.join(' | '))}))},null,1));
