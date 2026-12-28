// Playback frame rate with 12, 40 and 100 dancers, in 2D and 3D (Chromium).
// Counts animation frames during 6 s of playback, the frame-interval spread,
// and long animation frames (> 50 ms). GPU: uses the machine's GPU through ANGLE
// when available; the WebGL renderer string is reported so the numbers can be read honestly.
import {chromium,serveCompressed,makeProject,seed,watch,ready,sleep,fire,closeDialog,median} from './lib.mjs';
const server=await serveCompressed(4192);
const CPU=Number((process.argv.find(a=>a.startsWith('--cpu='))||'--cpu=1').slice(6));
const browser=await chromium.launch({args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11','--enable-unsafe-swiftshader'],headless:true});
const out={renderer:null,cpuSlowdown:CPU,rows:[]};
for(const count of [12,40,100]){
  const project=await makeProject(count);
  for(const view of ['2d','spatial']){
    const context=await browser.newContext({viewport:{width:1440,height:900}});
    await seed(context,[project],{level:'pro'});
    const page=await context.newPage(),log=watch(page),cdp=await context.newCDPSession(page);await cdp.send('Emulation.setCPUThrottlingRate',{rate:CPU});await cdp.send('Performance.enable');
    await page.goto(server.url,{waitUntil:'load'});await ready(page);await closeDialog(page);
    if(!out.renderer)out.renderer=await page.evaluate(()=>{const c=document.createElement('canvas'),gl=c.getContext('webgl');if(!gl)return 'no WebGL';const ext=gl.getExtension('WEBGL_debug_renderer_info');return ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);});
    if(view==='spatial'){await fire(page,'data-view','spatial');await page.waitForSelector('#stage-wrap canvas',{timeout:20000});await sleep(2500);}
    await page.evaluate(()=>{window.__frames=[];window.__loaf=[];const loop=t=>{window.__frames.push(t);if(window.__frames.length<5000)requestAnimationFrame(loop);};requestAnimationFrame(loop);try{new PerformanceObserver(l=>{for(const e of l.getEntries())window.__loaf.push(e.duration);}).observe({type:'long-animation-frame',buffered:false});}catch{}});
    await sleep(500);
    await page.evaluate(()=>{window.__frames=[];window.__loaf=[];});
    const t0=(await cdp.send('Performance.getMetrics')).metrics.find(m=>m.name==='TaskDuration').value;
    await fire(page,'data-action','play');await sleep(6000);
    const t1=(await cdp.send('Performance.getMetrics')).metrics.find(m=>m.name==='TaskDuration').value;
    const canvas=await page.evaluate(()=>{const c=document.querySelector('#stage-wrap canvas');return c?c.width+'x'+c.height:null;});
    const r=await page.evaluate(()=>({frames:window.__frames.slice(),loaf:window.__loaf.slice(),playing:document.querySelector('.play-button')?.getAttribute('aria-label')||''}));
    await fire(page,'data-action','play');
    const gaps=r.frames.slice(1).map((t,i)=>t-r.frames[i]),seconds=(r.frames.at(-1)-r.frames[0])/1000;
    const p95=[...gaps].sort((a,b)=>a-b)[Math.floor(gaps.length*.95)]||0;
    out.rows.push({dancers:count,view:view==='2d'?'2D':'3D',fps:Number(((r.frames.length-1)/seconds).toFixed(1)),medianFrameMs:Number(median(gaps).toFixed(1)),p95FrameMs:Number(p95.toFixed(1)),longFrames:r.loaf.length,longestFrameMs:Math.round(Math.max(0,...r.loaf)),mainThreadMsPerFrame:Number(((t1-t0)*1000/Math.max(1,r.frames.length-1)).toFixed(2)),canvas,playing:r.playing.startsWith('Pause'),errors:[...log.pageErrors,...log.consoleErrors].slice(0,3)});
    await context.close();
  }
}
await browser.close();server.close();console.log(JSON.stringify(out,null,1));
