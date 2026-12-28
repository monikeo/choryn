// Is the node growth real memory? Compares full heap snapshots (V8 + Blink's
// C++ heap) after 10 and after 40 real-click re-renders: total size, element
// objects, detached elements and their reachability, plus Blink's node counter.
import {chromium,serveCompressed,makeProject,seed,ready,sleep,closeDialog} from './lib.mjs';
const server=await serveCompressed(4198),browser=await chromium.launch();
const context=await browser.newContext({viewport:{width:1440,height:900}});await seed(context,[await makeProject(12)],{level:'pro'});
const page=await context.newPage(),cdp=await context.newCDPSession(page);await cdp.send('Performance.enable');await cdp.send('HeapProfiler.enable');
await page.goto(server.url,{waitUntil:'load'});await ready(page);await closeDialog(page);
let clicks=0;const click=async n=>{for(let i=0;i<n;i++){const cards=[];for(const c of await page.$$('.formation-card'))if(await c.isVisible())cards.push(c);await cards[1+clicks%2].click();clicks++;await sleep(120);}};
async function snapshot(){
  for(let i=0;i<3;i++){await cdp.send('HeapProfiler.collectGarbage');await sleep(300);}
  const counters=(await cdp.send('Performance.getMetrics')).metrics;let chunks=[];const on=e=>chunks.push(e.chunk);cdp.on('HeapProfiler.addHeapSnapshotChunk',on);
  await cdp.send('HeapProfiler.takeHeapSnapshot',{reportProgress:false});cdp.off('HeapProfiler.addHeapSnapshotChunk',on);
  const s=JSON.parse(chunks.join(''));chunks=null;const m=s.snapshot.meta,NF=m.node_fields.length,N=s.nodes,S=s.strings,nameF=m.node_fields.indexOf('name'),sizeF=m.node_fields.indexOf('self_size'),detF=m.node_fields.indexOf('detachedness');
  let total=0,elements=0,detached=0,detachedSize=0;for(let i=0;i<N.length;i+=NF){total+=N[i+sizeF];const name=S[N[i+nameF]];if(/^(HTML|SVG)\w*Element$/.test(name)){elements++;if(N[i+detF]===2){detached++;detachedSize+=N[i+sizeF];}}}
  return {clicks,blinkNodesCounter:counters.find(x=>x.name==='Nodes').value,listeners:counters.find(x=>x.name==='JSEventListeners').value,snapshotMB:Number((total/1048576).toFixed(2)),elementObjects:elements,detachedElements:detached};
}
await click(10);const a=await snapshot();await click(30);const b=await snapshot();
console.log(JSON.stringify({after10:a,after40:b,perClick:{snapshotKB:Number(((b.snapshotMB-a.snapshotMB)*1024/30).toFixed(1)),elementObjects:(b.elementObjects-a.elementObjects)/30,blinkNodesCounter:(b.blinkNodesCounter-a.blinkNodesCounter)/30}},null,1));
await browser.close();server.close();
