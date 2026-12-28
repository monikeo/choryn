// Control experiment: a page with no CHORYN code. Each real click replaces a
// container of ~1,400 nodes. If nodes still grow, the growth comes from the
// browser or the test driver, not from the application.
import {chromium,sleep} from './lib.mjs';
const html=`<!doctype html><html><body><div id="app"></div><script>
const draw=()=>{let s='';for(let i=0;i<200;i++)s+='<div class="row"><button data-i="'+i+'">Item '+i+'</button><span>text '+i+'</span><em>x</em></div>';document.getElementById('app').innerHTML=s+'<button id="go">Re-render</button>';};
document.addEventListener('click',e=>{if(e.target.closest('#go,[data-i]'))draw();});draw();
</script></body></html>`;
const browser=await chromium.launch(),page=await browser.newPage(),cdp=await page.context().newCDPSession(page);
await page.setContent(html);await cdp.send('Performance.enable');
const measure=async()=>{await cdp.send('HeapProfiler.collectGarbage');await sleep(200);await cdp.send('HeapProfiler.collectGarbage');const m=(await cdp.send('Performance.getMetrics')).metrics;return {nodes:m.find(x=>x.name==='Nodes').value,listeners:m.find(x=>x.name==='JSEventListeners').value};};
const run=async(label,fn)=>{await fn();const a=await measure();for(let i=0;i<20;i++){await fn();await sleep(50);}const b=await measure();console.log(label,'nodes/repeat',Math.round((b.nodes-a.nodes)/20),'listeners/repeat',(b.listeners-a.listeners)/20);};
await run('real click (CDP input)',()=>page.click('#go'));
await run('synthetic click',()=>page.evaluate(()=>document.getElementById('go').click()));
await browser.close();
