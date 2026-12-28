// Web Vitals on a first visit (FCP, LCP, CLS), the scripts loaded at startup,
// idle CPU and animation frames, and INP for common edits. Each profile runs
// RUNS times on a fresh browser profile; the report gives medians and the worst.
// Profiles: desktop (1440×900, no throttling) and phone (393×852, 4× CPU
// slowdown, Lighthouse-like slow 4G: 150 ms RTT, 1.6 Mbps down).
// Usage: node vitals.mjs [--compressed] [--runs=3]
import {chromium,serve,serveCompressed,seed,watch,ready,sleep,closeDialog,median} from './lib.mjs';
const compressed=process.argv.includes('--compressed'),RUNS=Number((process.argv.find(a=>a.startsWith('--runs='))||'--runs=3').slice(7));
const server=compressed?await serveCompressed(4191):await serve(4181),browser=await chromium.launch();
const profiles=[
  {name:'desktop',viewport:{width:1440,height:900},cpu:1,net:null,mobile:false},
  {name:'phone (4× CPU, slow 4G)',viewport:{width:393,height:852},cpu:4,net:{offline:false,latency:150,downloadThroughput:1.6*1024*1024/8,uploadThroughput:750*1024/8},mobile:true},
];
const observe=()=>{
  window.__qa={lcp:0,lcpTag:'',cls:0,fcp:0,events:[],raf:0,label:''};
  new PerformanceObserver(l=>{for(const e of l.getEntries()){window.__qa.lcp=e.startTime;window.__qa.lcpTag=(e.element?.tagName||'(text)')+(e.element?.className&&typeof e.element.className==='string'?'.'+e.element.className.split(' ')[0]:'');}}).observe({type:'largest-contentful-paint',buffered:true});
  new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)window.__qa.cls+=e.value;}).observe({type:'layout-shift',buffered:true});
  new PerformanceObserver(l=>{for(const e of l.getEntries())if(e.name==='first-contentful-paint')window.__qa.fcp=e.startTime;}).observe({type:'paint',buffered:true});
  new PerformanceObserver(l=>{for(const e of l.getEntries())if(e.interactionId)window.__qa.events.push({id:e.interactionId,name:e.name,duration:e.duration,label:window.__qa.label});}).observe({type:'event',buffered:true,durationThreshold:16});
  const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>{window.__qa.raf++;return raf(cb);};
};
const visibleClick=async(page,selector)=>{for(const x of await page.$$(selector))if(await x.isVisible()){await x.click();return;}throw new Error('no visible '+selector);};
const report=[];
for(const profile of profiles){
  const runs=[];
  for(let run=0;run<RUNS;run++){
    const context=await browser.newContext({viewport:profile.viewport,isMobile:profile.mobile,hasTouch:profile.mobile,deviceScaleFactor:profile.mobile?3:1});
    await seed(context,null,{tour:false,level:'pro'});await context.addInitScript(observe);
    const page=await context.newPage(),log=watch(page),cdp=await context.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate',{rate:profile.cpu});
    if(profile.net){await cdp.send('Network.enable');await cdp.send('Network.emulateNetworkConditions',profile.net);}
    const requests=[];page.on('response',async r=>{const u=r.url();if(/\.(js|css)(\?|$)/.test(u)){let bytes=0,wire=0;try{bytes=(await r.body()).length;}catch{}try{wire=(await r.request().sizes()).responseBodySize;}catch{}requests.push({url:u.replace(server.url,'/'),bytes,wire,at:Date.now()});}});
    const start=Date.now();await page.goto(server.url,{waitUntil:'load'});
    await ready(page);const readyMs=Date.now()-start;await sleep(3000);
    const v=await page.evaluate(()=>({...window.__qa,events:undefined,nodes:document.getElementsByTagName('*').length}));
    await closeDialog(page);await sleep(1000);
    await cdp.send('Performance.enable');const m0=await cdp.send('Performance.getMetrics'),raf0=await page.evaluate(()=>window.__qa.raf);
    await sleep(10000);
    const m1=await cdp.send('Performance.getMetrics'),raf1=await page.evaluate(()=>window.__qa.raf),metric=(m,n)=>m.metrics.find(x=>x.name===n)?.value||0;
    const interact=async(label,fn)=>{await page.evaluate(l=>{window.__qa.label=l;},label);try{await fn();}catch(e){log.pageErrors.push('harness '+label+': '+e.message);}await sleep(profile.cpu>1?800:350);};
    const marker=async()=>{for(const m of await page.$$('#stage-svg [data-marker]')){const b=await m.boundingBox();if(b&&b.y>0&&b.y<profile.viewport.height-80)return b;}throw new Error('no visible marker');};
    if(profile.mobile)await interact('tap a dancer',async()=>{const b=await marker();await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);});
    else{
      await interact('select a dancer',async()=>{const b=await marker();await page.mouse.click(b.x+b.width/2,b.y+b.height/2);});
      await interact('drag a dancer',async()=>{const b=await marker();await page.mouse.move(b.x+b.width/2,b.y+b.height/2);await page.mouse.down();for(let k=1;k<=8;k++)await page.mouse.move(b.x+b.width/2+k*6,b.y+b.height/2+k*3);await page.mouse.up();});
    }
    await interact('next formation',()=>visibleClick(page,'[data-action="next"]'));
    await interact('undo',()=>page.keyboard.press('Control+z'));
    await interact('open a dialog',()=>visibleClick(page,profile.mobile?'.native-nav [data-action="workspace-menu"]':'[data-action="templates"]'));
    await interact('close dialog',()=>page.keyboard.press('Escape'));
    await interact('play',()=>visibleClick(page,'[data-action="play"]'));await sleep(1500);
    await interact('pause',()=>visibleClick(page,'[data-action="play"]'));
    await interact('switch to 3D',()=>visibleClick(page,'[data-view="spatial"]'));await sleep(2500);
    await interact('switch to 2D',()=>visibleClick(page,'[data-view="2d"]'));
    const events=await page.evaluate(()=>window.__qa.events),worst=new Map();
    for(const e of events){const cur=worst.get(e.id);if(!cur||e.duration>cur.duration)worst.set(e.id,e);}
    const startupJs=requests.filter(r=>r.url.endsWith('.js')&&r.at-start<=readyMs+500),css=requests.filter(r=>r.url.endsWith('.css'));
    runs.push({fcp:v.fcp,lcp:v.lcp,lcpTag:v.lcpTag,cls:v.cls,ready:readyMs,nodes:v.nodes,jsBytes:startupJs.reduce((s,r)=>s+r.bytes,0),jsWire:startupJs.reduce((s,r)=>s+r.wire,0),cssBytes:css.reduce((s,r)=>s+r.bytes,0),jsFiles:startupJs.map(r=>r.url),
      idleTask:(metric(m1,'TaskDuration')-metric(m0,'TaskDuration'))*100,idleRaf:(raf1-raf0)/10,interactions:[...worst.values()].map(e=>({label:e.label,ms:e.duration})),errors:log});
    await context.close();
  }
  const labels=[...new Set(runs.flatMap(r=>r.interactions.map(i=>i.label)))];
  report.push({profile:profile.name,server:compressed?'brotli (typical static host)':'npm start (no compression)',runs:RUNS,
    firstVisit:{fcpMs:Math.round(median(runs.map(r=>r.fcp))),lcpMs:Math.round(median(runs.map(r=>r.lcp))),lcpMsWorst:Math.round(Math.max(...runs.map(r=>r.lcp))),lcpElement:runs[0].lcpTag,cls:Number(median(runs.map(r=>r.cls)).toFixed(4)),studioReadyMs:median(runs.map(r=>r.ready)),domNodes:runs[0].nodes},
    startup:{jsFiles:runs[0].jsFiles.length,jsBytes:runs[0].jsBytes,jsWireBytes:runs[0].jsWire,cssBytes:runs[0].cssBytes,files:runs[0].jsFiles},
    idle:{taskMsPerSecond:Number(median(runs.map(r=>r.idleTask)).toFixed(2)),rafPerSecond:median(runs.map(r=>r.idleRaf))},
    inp:{worstMs:Math.round(Math.max(0,...runs.flatMap(r=>r.interactions.map(i=>i.ms)))),byInteraction:Object.fromEntries(labels.map(l=>{const v=runs.flatMap(r=>r.interactions.filter(i=>i.label===l).map(i=>i.ms));return [l,{median:Math.round(median(v)),worst:Math.round(Math.max(...v))}];}))},
    errors:{page:runs.flatMap(r=>r.errors.pageErrors),console:runs.flatMap(r=>r.errors.consoleErrors),failed:runs.flatMap(r=>r.errors.failed),status:runs.flatMap(r=>r.errors.badStatus)}});
}
await browser.close();server.close();console.log(JSON.stringify(report,null,1));
