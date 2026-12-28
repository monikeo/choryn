// After 40 real-click re-renders: what keeps old DOM trees alive?
// Finds closure contexts holding an SVG root in a variable named `e`, and
// prints their retainer chains and the other variables of the context.
import {chromium,serveCompressed,makeProject,seed,ready,sleep,closeDialog} from './lib.mjs';
const server=await serveCompressed(4199),browser=await chromium.launch();
const context=await browser.newContext({viewport:{width:1440,height:900}});await seed(context,[await makeProject(12)],{level:'pro'});
const page=await context.newPage(),cdp=await context.newCDPSession(page);await cdp.send('HeapProfiler.enable');
await page.goto(server.url,{waitUntil:'load'});await ready(page);await closeDialog(page);
for(let i=0;i<40;i++){const cards=[];for(const c of await page.$$('.formation-card'))if(await c.isVisible())cards.push(c);await cards[1+i%2].click();await sleep(120);}
for(let i=0;i<3;i++){await cdp.send('HeapProfiler.collectGarbage');await sleep(300);}
let chunks=[];cdp.on('HeapProfiler.addHeapSnapshotChunk',e=>chunks.push(e.chunk));await cdp.send('HeapProfiler.takeHeapSnapshot',{reportProgress:false});
const s=JSON.parse(chunks.join(''));chunks=null;await browser.close();server.close();
const m=s.snapshot.meta,NF=m.node_fields.length,EF=m.edge_fields.length,N=s.nodes,E=s.edges,S=s.strings,types=m.node_types[0],etypes=m.edge_types[0];
const F=k=>m.node_fields.indexOf(k),nameF=F('name'),ecF=F('edge_count'),typeF=F('type');
const count=N.length/NF,name=i=>S[N[i*NF+nameF]],type=i=>types[N[i*NF+typeF]];
const first=new Int32Array(count+1);for(let i=0,e=0;i<count;i++){first[i]=e;e+=N[i*NF+ecF];}first[count]=E.length/EF;
const label=e=>{const t=etypes[E[e*EF]];return t==='element'||t==='hidden'?'['+E[e*EF+1]+']':S[E[e*EF+1]];};
const rev=Array.from({length:count},()=>[]);
for(let i=0;i<count;i++)for(let e=first[i];e<first[i+1];e++){const t=etypes[E[e*EF]];if(t==='weak')continue;rev[E[e*EF+2]/NF].push([i,t,label(e)]);}
const contexts=[];
for(let i=0;i<count;i++)for(let e=first[i];e<first[i+1];e++)if(etypes[E[e*EF]]==='context'&&S[E[e*EF+1]]==='e'&&name(E[e*EF+2]/NF)==='SVGSVGElement')contexts.push(i);
console.log('closure contexts holding an <svg> in variable e:',contexts.length);
const describe=i=>type(i)+' '+name(i).slice(0,90);
// Distance of every object from the snapshot root (BFS over strong edges), then the shortest retaining path.
const dist=new Int32Array(count).fill(-1);dist[0]=0;const queue=[0];
for(let q=0;q<queue.length;q++){const i=queue[q];for(let e=first[i];e<first[i+1];e++){if(etypes[E[e*EF]]==='weak')continue;const to=E[e*EF+2]/NF;if(dist[to]<0){dist[to]=dist[i]+1;queue.push(to);}}}
for(const c of contexts.slice(0,3)){
  const lines=[describe(c)+' (distance '+dist[c]+')'];let cur=c;
  for(let d=0;d<40&&cur!==0;d++){const r=rev[cur].filter(([f])=>dist[f]>=0&&dist[f]<dist[cur]);if(!r.length){lines.push('  (unreachable)');break;}const pick=r.sort((a,b)=>dist[a[0]]-dist[b[0]])[0];lines.push('  <-'+pick[1]+':'+String(pick[2]).slice(0,40)+'- '+describe(pick[0]));cur=pick[0];}
  console.log('\n'+lines.join('\n'));
  const vars=[];for(let e=first[c];e<first[c+1];e++)if(etypes[E[e*EF]]==='context')vars.push(S[E[e*EF+1]]+'='+name(E[e*EF+2]/NF).slice(0,40));
  console.log('  context variables: '+vars.join(', '));
}
