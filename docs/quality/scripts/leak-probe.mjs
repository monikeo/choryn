// Repeats one kind of action 20 times and reports DOM nodes and event listeners
// that survive garbage collection, to find which action leaks.
import {chromium,serveCompressed,makeProject,seed,ready,sleep,fire,closeDialog} from './lib.mjs';
const server=await serveCompressed(4196),browser=await chromium.launch({args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']});
const project=await makeProject(12),REPEAT=Number((process.argv.find(a=>a.startsWith('--repeat='))||'--repeat=20').slice(9));
const actions={
  'nothing (control)':async()=>{},
  'full render (select next formation)':async page=>{await page.evaluate(()=>{const b=document.createElement('button');b.dataset.action='next';b.hidden=true;document.body.append(b);b.click();b.remove();});},
  'open and close a dialog':async page=>{await fire(page,'data-action','settings');await sleep(30);await closeDialog(page);},
  'apply a variation (replace + render)':async page=>{await fire(page,'data-creative','variations');await sleep(30);await page.evaluate(()=>document.querySelector('#dialog [data-creative="apply-variation"]')?.click());},
  'undo + redo':async page=>{await page.keyboard.press('Control+z');await sleep(30);await page.keyboard.press('Control+Shift+z');},
  'drag a dancer (partial refresh)':async page=>{const m=await page.$('#stage-svg [data-marker]');const b=await m.boundingBox();await page.mouse.move(b.x+b.width/2,b.y+b.height/2);await page.mouse.down();await page.mouse.move(b.x+b.width/2+8,b.y+b.height/2+4);await page.mouse.up();},
  'timeline refresh (rename formation)':async page=>{await page.evaluate(()=>{const i=document.querySelector('[data-formation-field="name"]');if(i){i.value='Name '+Math.random().toString(36).slice(2,6);i.dispatchEvent(new Event('change',{bubbles:true}));}});},
  'switch mode and back':async page=>{await fire(page,'data-mode','choreography');await sleep(30);await fire(page,'data-mode','formation');},
  'play and pause':async page=>{await fire(page,'data-action','play');await sleep(200);await fire(page,'data-action','play');},
  '2D → 3D → 2D':async page=>{await fire(page,'data-view','spatial');await sleep(400);await fire(page,'data-view','2d');},
  'templates dialog':async page=>{await fire(page,'data-action','templates');await sleep(60);await closeDialog(page);},
  'history dialog':async page=>{await fire(page,'data-creative','history');await sleep(60);await closeDialog(page);},
  'transition designer':async page=>{await fire(page,'data-creative','transition-designer');await sleep(60);await closeDialog(page);},
  'music structure':async page=>{await fire(page,'data-creative','music-structure');await sleep(60);await closeDialog(page);},
  'more menu':async page=>{await fire(page,'data-action','workspace-menu');await sleep(60);await closeDialog(page);},
  'mode production':async page=>{await fire(page,'data-mode','production');await sleep(60);await fire(page,'data-mode','formation');},
  'mode rehearsals':async page=>{await fire(page,'data-mode','rehearsals');await sleep(60);await fire(page,'data-mode','formation');},
  'mode reports':async page=>{await fire(page,'data-mode','reports');await sleep(60);await fire(page,'data-mode','formation');},
  'mode performer':async page=>{await fire(page,'data-mode','performer');await sleep(60);await fire(page,'data-mode','formation');},
  'shapes palette + chip':async page=>{await fire(page,'data-creative','shapes');await sleep(60);await page.evaluate(()=>document.querySelector('.shape-chip[data-shape="circle"]')?.click());await sleep(60);await fire(page,'data-creative','shapes');},
  'real click: formation card (assets panel)':async page=>{const cards=await page.$$('.formation-card');const visible=[];for(const c of cards)if(await c.isVisible())visible.push(c);await visible[(Date.now()/1000|0)%2?1:2].click();},
  'real click: timeline next only':async page=>{const x=await page.$('.timeline [data-action="next"]');await x.click();await page.evaluate(()=>{const b=document.createElement('button');b.dataset.action='previous';b.hidden=true;document.body.append(b);b.click();b.remove();});},
  'real click: grid toggle (stage controls)':async page=>{const x=await page.$('[data-action="grid"]');await x.click();},
  'real click: timeline play twice':async page=>{const x=await page.$('.timeline .play-button');await x.click();await sleep(150);await (await page.$('.timeline .play-button')).click();},
  'real? no: focus + synthetic click on card':async page=>{await page.evaluate(()=>{const c=[...document.querySelectorAll('.formation-card')].filter(e=>e.getBoundingClientRect().width>0);const el=c[1+(Date.now()/1000|0)%2];el.focus();el.click();});},
  'real? no: pointer events, no focus':async page=>{await page.evaluate(()=>{const c=[...document.querySelectorAll('.formation-card')].filter(e=>e.getBoundingClientRect().width>0);const el=c[1+(Date.now()/1000|0)%2];const r=el.getBoundingClientRect(),o={bubbles:true,cancelable:true,clientX:r.x+5,clientY:r.y+5,button:0,pointerId:1,pointerType:'mouse',isPrimary:true};el.dispatchEvent(new PointerEvent('pointerdown',o));el.dispatchEvent(new MouseEvent('mousedown',o));el.dispatchEvent(new PointerEvent('pointerup',o));el.dispatchEvent(new MouseEvent('mouseup',o));el.click();});},
  'press? real click on status text, then synthetic render':async page=>{const t=await page.$('.status-bar span');const b=await t.boundingBox();await page.mouse.click(b.x+4,b.y+4);await page.evaluate(()=>{const b=document.createElement('button');b.dataset.action=(Date.now()/1000|0)%2?'next':'previous';b.hidden=true;document.body.append(b);b.click();b.remove();});},
  'press? real mouse move only, then synthetic render':async page=>{await page.mouse.move(300+Math.random()*200,400);await page.evaluate(()=>{const b=document.createElement('button');b.dataset.action=(Date.now()/1000|0)%2?'next':'previous';b.hidden=true;document.body.append(b);b.click();b.remove();});},
  'press? keyboard Enter on focused card':async page=>{await page.evaluate(()=>{const c=[...document.querySelectorAll('.formation-card')].filter(e=>e.getBoundingClientRect().width>0);c[1+(Date.now()/1000|0)%2].focus();});await page.keyboard.press('Enter');},
  'activation? real click, wait 6 s, then synthetic render':async page=>{const t=await page.$('.status-bar span');const b=await t.boundingBox();await page.mouse.click(b.x+4,b.y+4);await sleep(6000);await page.evaluate(()=>{const b=document.createElement('button');b.dataset.action=(Date.now()/1000|0)%2?'next':'previous';b.hidden=true;document.body.append(b);b.click();b.remove();});},
  'activation? synthetic render 3 times after ONE real click':async page=>{if(!page.__clicked){const t=await page.$('.status-bar span');const b=await t.boundingBox();await page.mouse.click(b.x+4,b.y+4);page.__clicked=true;}await page.evaluate(()=>{const b=document.createElement('button');b.dataset.action=(Date.now()/1000|0)%2?'next':'previous';b.hidden=true;document.body.append(b);b.click();b.remove();});},
  'next/previous via real click':async page=>{for(const s of ['[data-action="next"]','[data-action="previous"]'])for(const x of await page.$$(s))if(await x.isVisible()){await x.click();break;}},
};
const results=[];
for(const [name,act] of Object.entries(actions)){
  if(process.argv[2]&&!process.argv[2].startsWith('--')&&!name.includes(process.argv[2]))continue;if(process.argv.includes('--new-only')&&Object.keys(actions).indexOf(name)<10)continue;if(process.argv.includes('--real')&&!name.startsWith('real'))continue;if(process.argv.includes('--why')&&!name.startsWith('real?'))continue;if(process.argv.includes('--press')&&!name.startsWith('press?'))continue;if(process.argv.includes('--activation')&&!name.startsWith('activation?'))continue;
  const context=await browser.newContext({viewport:{width:1440,height:900}});await seed(context,[project],{level:'pro'});
  const page=await context.newPage(),cdp=await context.newCDPSession(page);await cdp.send('Performance.enable');
  await page.goto(server.url,{waitUntil:'load'});await ready(page);await closeDialog(page);
  const measure=async()=>{await cdp.send('HeapProfiler.collectGarbage');await sleep(200);await cdp.send('HeapProfiler.collectGarbage');const m=(await cdp.send('Performance.getMetrics')).metrics,v=n=>m.find(x=>x.name===n)?.value||0;return {nodes:v('Nodes'),listeners:v('JSEventListeners'),heap:v('JSHeapUsedSize')};};
  await act(page);await sleep(250);await closeDialog(page);// warm-up
  const a=await measure();
  for(let i=0;i<REPEAT;i++){await act(page);await sleep(120);await closeDialog(page);}
  await sleep(300);const b=await measure();
  results.push({action:name,nodesPerRepeat:Math.round((b.nodes-a.nodes)/REPEAT),listenersPerRepeat:Number(((b.listeners-a.listeners)/REPEAT).toFixed(1)),heapKBPerRepeat:Math.round((b.heap-a.heap)/1024/REPEAT)});
  await context.close();
}
await browser.close();server.close();console.table(results);
