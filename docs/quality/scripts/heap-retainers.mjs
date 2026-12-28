// Takes a heap snapshot after repeated real clicks that re-render the studio,
// finds detached DOM elements and prints the shortest retainer path of a few.
import {chromium,serveCompressed,makeProject,seed,ready,sleep,closeDialog} from './lib.mjs';
const server=await serveCompressed(4197),browser=await chromium.launch();
const context=await browser.newContext({viewport:{width:1440,height:900}});await seed(context,[await makeProject(12)],{level:'pro'});
const page=await context.newPage(),cdp=await context.newCDPSession(page);
await page.goto(server.url,{waitUntil:'load'});await ready(page);await closeDialog(page);
for(let i=0;i<10;i++){const cards=[];for(const c of await page.$$('.formation-card'))if(await c.isVisible())cards.push(c);await cards[1+i%2].click();await sleep(150);}
await cdp.send('HeapProfiler.enable');await cdp.send('HeapProfiler.collectGarbage');await sleep(300);await cdp.send('HeapProfiler.collectGarbage');
let chunks=[];cdp.on('HeapProfiler.addHeapSnapshotChunk',e=>chunks.push(e.chunk));
await cdp.send('HeapProfiler.takeHeapSnapshot',{reportProgress:false,captureNumericValue:false});
const snap=JSON.parse(chunks.join(''));chunks=null;
await browser.close();server.close();
const m=snap.snapshot.meta,NF=m.node_fields.length,EF=m.edge_fields.length,nodeTypes=m.node_types[0],edgeTypes=m.edge_types[0],S=snap.strings,N=snap.nodes,E=snap.edges;
const nameAt=i=>S[N[i*NF+m.node_fields.indexOf('name')]],typeAt=i=>nodeTypes[N[i*NF+m.node_fields.indexOf('type')]];
const count=N.length/NF,firstEdge=new Int32Array(count+1);for(let i=0,e=0;i<count;i++){firstEdge[i]=e;e+=N[i*NF+m.node_fields.indexOf('edge_count')];}firstEdge[count]=E.length/EF;
// Reverse edges (skip weak).
const rev=Array.from({length:count},()=>[]);
for(let i=0;i<count;i++)for(let e=firstEdge[i];e<firstEdge[i+1];e++){const t=edgeTypes[E[e*EF]],to=E[e*EF+2]/NF;if(t==='weak')continue;const label=t==='element'||t==='hidden'?`[${E[e*EF+1]}]`:S[E[e*EF+1]];rev[to].push([i,t,label]);}
const DF=m.node_fields.indexOf('detachedness');console.log('node fields:',m.node_fields.join(','));const detached=[];for(let i=0;i<count;i++){const n=nameAt(i);if(n.startsWith('Detached ')||(DF>=0&&N[i*NF+DF]===2&&/^(HTML|SVG)\w*Element/.test(n)))detached.push(i);}
console.log('detached DOM objects:',detached.length);
const byName=new Map();for(const i of detached){const n=nameAt(i);byName.set(n,(byName.get(n)||0)+1);}console.log([...byName].sort((a,b)=>b[1]-a[1]).slice(0,8));
// BFS from a detached node back to a root (node 0 is the synthetic root).
const pathFor=start=>{const prev=new Map([[start,null]]),queue=[start];while(queue.length){const cur=queue.shift();if(cur===0||typeAt(cur)==='synthetic'&&nameAt(cur).includes('(GC roots)'))break;for(const [from,t,label] of rev[cur]){if(prev.has(from))continue;prev.set(from,[cur,t,label]);if(from===0){queue.length=0;let path=[],node=0;while(node!==start&&prev.get(node)){const [next,tt,l]=prev.get(node);path.push(`${nameAt(node).slice(0,60)} --${tt}:${String(l).slice(0,40)}-->`);node=next;}path.push(nameAt(start));return path.reverse().slice(-14).reverse();}queue.push(from);}}return null;};
const seenRoots=new Set();for(const i of detached.filter(i=>/SVG(SVG|G)Element/.test(nameAt(i))).slice(0,30))if(seenRoots.size<4){const p=pathFor(i);const sig=(p||[]).slice(-4).join('|');if(seenRoots.has(sig))continue;seenRoots.add(sig);console.log('\nretainers of',nameAt(i),':');console.log((p||['(no path found)']).join('\n  '));}
