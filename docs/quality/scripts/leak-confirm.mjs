// Confirms the harness diagnosis: real clicks through locators (no lingering
// element handles) versus page.$$ handles that are never disposed.
import {chromium,serveCompressed,makeProject,seed,ready,sleep,closeDialog} from './lib.mjs';
const server=await serveCompressed(4200),browser=await chromium.launch(),project=await makeProject(12);
const run=async(label,click)=>{
  const context=await browser.newContext({viewport:{width:1440,height:900}});await seed(context,[project],{level:'pro'});
  const page=await context.newPage(),cdp=await context.newCDPSession(page);await cdp.send('Performance.enable');
  await page.goto(server.url,{waitUntil:'load'});await ready(page);await closeDialog(page);
  const measure=async()=>{for(let i=0;i<2;i++){await cdp.send('HeapProfiler.collectGarbage');await sleep(200);}const m=(await cdp.send('Performance.getMetrics')).metrics;return {nodes:m.find(x=>x.name==='Nodes').value,listeners:m.find(x=>x.name==='JSEventListeners').value};};
  await click(page,0);const a=await measure();for(let i=1;i<=30;i++){await click(page,i);await sleep(100);}const b=await measure();
  console.log(label.padEnd(52),'nodes/click',Math.round((b.nodes-a.nodes)/30),' listeners/click',((b.listeners-a.listeners)/30).toFixed(1));
  await context.close();
};
await run('real click via locator (handles released)',(page,i)=>page.locator('.formation-card').filter({visible:true}).nth(1+i%2).click());
await run('real click via page.$$ handles (never disposed)',async(page,i)=>{const cards=[];for(const c of await page.$$('.formation-card'))if(await c.isVisible())cards.push(c);await cards[1+i%2].click();});
await run('real click via page.$$ handles, disposed',async(page,i)=>{const all=await page.$$('.formation-card'),cards=[];for(const c of all)if(await c.isVisible())cards.push(c);await cards[1+i%2].click();for(const c of all)await c.dispose();});
await browser.close();server.close();
