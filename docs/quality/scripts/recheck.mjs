// Re-checks, one at a time on a fresh page, the controls the crawler reported as
// "control gone" (an earlier click on the same page had removed them).
import {chromium,serveCompressed,seed,watch,ready,sleep,sampleShow} from './lib.mjs';
const server=await serveCompressed(4260),browser=await chromium.launch(),show=await sampleShow(),rows=[];
const fire=(page,a,v)=>page.evaluate(([a,v])=>{const b=document.createElement('button');b.setAttribute(a,v);b.hidden=true;document.body.append(b);b.click();b.remove();},[a,v]);
async function check(name,size,setup,act,verify){
  const context=await browser.newContext({viewport:size});await seed(context,[show],{level:'pro'});const page=await context.newPage(),log=watch(page);
  await page.goto(server.url,{waitUntil:'load'});await ready(page);await page.evaluate(()=>document.querySelector('.tour-card [data-tour="skip"]')?.click());
  let detail='';try{await setup(page);await act(page);await sleep(500);detail=await verify(page);}catch(e){detail='ERROR '+e.message.split('\n')[0];}
  rows.push({control:name,result:!detail.startsWith('ERROR')&&!detail.startsWith('FAIL')&&!log.pageErrors.length?'PASS':'FAIL',detail:(detail+(log.pageErrors.length?' | '+log.pageErrors[0]:'')).slice(0,140)});await context.close();
}
const desktop={width:1440,height:900},phone={width:393,height:852};
const select=async page=>{const m=page.locator('#stage-svg [data-marker]').first();await m.focus();await page.keyboard.press('Enter');await sleep(300);};
await check('nav=mode select (view controls)',desktop,async page=>{await page.locator('.viewport-navigation summary').first().click();await page.locator('[data-nav="mode"][data-mode="pan"]').first().click();},async page=>{await page.locator('[data-nav="mode"][data-mode="select"]').first().click();},async page=>{const p=await page.locator('[data-nav="mode"][data-mode="select"]').first().getAttribute('aria-pressed');return p==='true'?'select mode active':'FAIL aria-pressed '+p;});
await check('action=toggle-highlight (dancer selected)',desktop,select,async page=>{await page.locator('[data-action="toggle-highlight"]').first().click();},async page=>(await page.locator('#stage-svg .performer-marker.is-highlighted').count())>0?'dancer highlighted':'FAIL no highlight');
await check('action=clear-selection (dancer selected)',desktop,select,async page=>{await page.locator('[data-action="clear-selection"]').first().click();},async page=>(await page.locator('#stage-svg [data-marker][aria-pressed="true"]').count())===0?'selection cleared':'FAIL still selected');
await check('action=new-formation (notes view)',desktop,async page=>{await fire(page,'data-mode','notes');await sleep(300);},async page=>{await page.locator('[data-action="new-formation"]').filter({visible:true}).first().click();},async page=>{const t=await page.evaluate(()=>document.querySelector('#dialog')?.open?document.querySelector('#dialog h2')?.textContent:'');return t?'dialog “'+t+'”':'FAIL no dialog';});
await check('action=transform (phone stage properties)',phone,async page=>{await fire(page,'data-mode','stage');await sleep(400);},async page=>{await fire(page,'data-action','transform');},async page=>{const t=await page.evaluate(()=>document.querySelector('#dialog')?.open?document.querySelector('#dialog h2')?.textContent+' / '+(document.querySelector('#toast')?.textContent||''):document.querySelector('#toast')?.textContent||'');return t?'opens: '+t:'FAIL nothing';});
{
  const hostile=JSON.parse((await import('node:fs')).readFileSync(new URL('hostile.json',import.meta.url),'utf8'));
  const context=await browser.newContext({viewport:desktop});await seed(context,[hostile],{level:'pro'});const page=await context.newPage(),log=watch(page);
  await page.goto(server.url,{waitUntil:'load'});await ready(page);await page.evaluate(()=>document.querySelector('.tour-card [data-tour="skip"]')?.click());
  await page.evaluate(()=>{const g=document.querySelector('#stage-svg [data-stage-object]');g?.dispatchEvent(new MouseEvent('click',{bubbles:true}));});await sleep(500);
  const t=await page.evaluate(()=>({dialog:document.querySelector('#dialog')?.open?document.querySelector('#dialog h2')?.textContent:'',xss:(window.__xss||0)+(document.querySelector('[data-xss]')?1:0)}));
  rows.push({control:'feature-action=edit-prop (hostile prop name)',result:t.dialog&&!t.xss&&!log.pageErrors.length?'PASS':'FAIL',detail:`dialog “${String(t.dialog).slice(0,60)}”, payload ran ${t.xss>0}`});await context.close();
}
await browser.close();server.close();console.table(rows);
