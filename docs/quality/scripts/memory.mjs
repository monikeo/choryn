// Scripted editing session for N minutes (default 10) in Chromium. Every minute,
// after a forced garbage collection, records the JS heap, DOM nodes, event
// listeners, and the WebGL contexts, workers and object URLs still alive.
// Usage: node memory.mjs [--minutes=10] [--dancers=12]
import {chromium,serveCompressed,makeProject,seed,watch,ready,sleep,fire,closeDialog} from './lib.mjs';
const minutes=Number((process.argv.find(a=>a.startsWith('--minutes='))||'--minutes=10').slice(10)),dancers=Number((process.argv.find(a=>a.startsWith('--dancers='))||'--dancers=12').slice(10));
const server=await serveCompressed(4193),browser=await chromium.launch({args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11','--js-flags=--expose-gc']});
const context=await browser.newContext({viewport:{width:1440,height:900}});
await seed(context,[await makeProject(dancers)],{level:'pro'});
await context.addInitScript(()=>{
  const live={gl:0,glLost:0,workers:0,workersEnded:0,urls:0,audioNodes:0};window.__live=live;
  const getContext=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...rest){const ctx=getContext.call(this,type,...rest);if(ctx&&/webgl/.test(type)&&!this.__counted){this.__counted=true;live.gl++;this.addEventListener('webglcontextlost',()=>live.glLost++);}return ctx;};
  const W=window.Worker;if(W){window.Worker=class extends W{constructor(...a){super(...a);live.workers++;}terminate(){live.workersEnded++;return super.terminate();}};}
  const create=URL.createObjectURL.bind(URL),revoke=URL.revokeObjectURL.bind(URL);URL.createObjectURL=o=>{live.urls++;return create(o);};URL.revokeObjectURL=u=>{live.urls--;return revoke(u);};
});
const page=await context.newPage(),log=watch(page),cdp=await context.newCDPSession(page);
await cdp.send('Performance.enable');
await page.goto(server.url,{waitUntil:'load'});await ready(page);await closeDialog(page);
const sample=async label=>{await cdp.send('HeapProfiler.collectGarbage');await sleep(300);await cdp.send('HeapProfiler.collectGarbage');const m=(await cdp.send('Performance.getMetrics')).metrics,v=n=>m.find(x=>x.name===n)?.value||0;const live=await page.evaluate(()=>({...window.__live,activeGl:document.querySelectorAll('canvas').length}));return {label,heapMB:Number((v('JSHeapUsedSize')/1048576).toFixed(2)),nodes:v('Nodes'),listeners:v('JSEventListeners'),documents:v('Documents'),...live};};
// Locators only: element handles would pin old DOM trees through the DevTools protocol and fake a leak.
const click=async sel=>{await page.locator(sel).filter({visible:true}).first().click({timeout:1500}).catch(()=>{});};
let iteration=0;
async function step(){
  iteration++;
  const marker=page.locator('#stage-svg [data-marker]').filter({visible:true}).first();
  if(await marker.count()){const b=await marker.boundingBox().catch(()=>null);if(b){await page.mouse.move(b.x+b.width/2,b.y+b.height/2);await page.mouse.down();for(let k=1;k<=5;k++)await page.mouse.move(b.x+b.width/2+k*4*(iteration%2?1:-1),b.y+b.height/2+k*2);await page.mouse.up();}}
  await fire(page,'data-creative','variations');await sleep(150);await click('#dialog [data-creative="apply-variation"]');await sleep(150);
  await page.keyboard.press('Control+z');await sleep(80);await page.keyboard.press('Control+Shift+z');await sleep(80);
  for(const [a,v] of [['data-action','templates'],['data-action','settings'],['data-creative','history'],['data-creative','transition-designer'],['data-creative','music-structure'],['data-action','workspace-menu']]){await fire(page,a,v);await sleep(120);await closeDialog(page);}
  await click('[data-action="next"]');await sleep(100);await click('[data-action="previous"]');
  if(iteration%4===0){await fire(page,'data-action','play');await sleep(1500);await fire(page,'data-action','play');}
  if(iteration%5===0){await fire(page,'data-view','spatial');await sleep(1200);await fire(page,'data-view','2d');await sleep(300);}
  if(iteration%6===0){for(const m of ['choreography','production','rehearsals','reports','performer','formation']){await fire(page,'data-mode',m);await sleep(200);}}
  if(iteration%10===0){await fire(page,'data-creative','shapes');await sleep(150);await click('.shape-chip[data-shape="circle"]');await sleep(200);await fire(page,'data-creative','shapes');}
}
await step();await step();
const samples=[await sample('start (after 2 warm-up rounds)')],end=Date.now()+minutes*60000;let next=Date.now()+60000;
while(Date.now()<end){await step();if(Date.now()>=next){samples.push(await sample(`minute ${samples.length}`));next+=60000;}}
samples.push(await sample('end'));
await browser.close();server.close();
const first=samples[0],last=samples.at(-1);
console.log(JSON.stringify({minutes,dancers,iterations:iteration,heapGrowthPercent:Number(((last.heapMB/first.heapMB-1)*100).toFixed(1)),nodesGrowth:last.nodes-first.nodes,listenersGrowth:last.listeners-first.listeners,samples,errors:log},null,1));
