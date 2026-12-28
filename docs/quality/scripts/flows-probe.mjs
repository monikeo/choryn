// Investigates two flow results: what a reload mid-drag saves, and Add performer.
import {chromium,serveCompressed,seed,watch,ready,sleep,sampleShow} from './lib.mjs';
const server=await serveCompressed(4241),browser=await chromium.launch(),show=await sampleShow();
const open=async()=>{const context=await browser.newContext({viewport:{width:1440,height:900}});await seed(context,[show],{level:'pro'});const page=await context.newPage(),log=watch(page);await page.goto(server.url,{waitUntil:'load'});await ready(page);await page.evaluate(()=>document.querySelector('.tour-card [data-tour="skip"]')?.click());return {context,page,log};};
const project=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('choryn.projects.v1'))[0]);
const diff=(a,b,path='')=>{if(JSON.stringify(a)===JSON.stringify(b))return [];if(typeof a!=='object'||typeof b!=='object'||!a||!b)return [path+': '+JSON.stringify(a)?.slice(0,60)+' → '+JSON.stringify(b)?.slice(0,60)];const out=[];for(const k of new Set([...Object.keys(a),...Object.keys(b)]))out.push(...diff(a[k],b[k],path+'.'+k));return out;};
{
  const {context,page}=await open();const before=await project(page);
  const m=page.locator('#stage-svg [data-marker]').first(),b=await m.boundingBox();
  await page.mouse.move(b.x+b.width/2,b.y+b.height/2);await page.mouse.down();await page.mouse.move(b.x+b.width/2+60,b.y+b.height/2,{steps:5});
  await sleep(1200);const during=await project(page);
  await page.reload({waitUntil:'load'});await ready(page);const after=await project(page);
  console.log('saved while the pointer was still down:',diff(before,during).filter(d=>!d.startsWith('.updatedAt')).slice(0,6));
  console.log('after reload vs before the drag:',diff(before,after).filter(d=>!d.startsWith('.updatedAt')).slice(0,6));
  const history=await page.evaluate(()=>Object.keys(sessionStorage).filter(k=>k.startsWith('choryn.history')).map(k=>JSON.parse(sessionStorage.getItem(k)).past.length));
  console.log('undo steps after reload:',history,' undo enabled:',await page.locator('[data-action="undo"]').first().isEnabled());
  await context.close();
}
{
  const {context,page,log}=await open();const before=(await project(page)).performers.length;
  await page.evaluate(()=>{const b=document.createElement('button');b.dataset.action='add-performer';b.hidden=true;document.body.append(b);b.click();b.remove();});await sleep(400);
  const dialog=await page.evaluate(()=>({open:document.querySelector('#dialog')?.open,title:document.querySelector('#dialog h2')?.textContent,form:document.querySelector('#dialog form')?.id||document.querySelector('#dialog form')?.getAttribute('data-feature-form')||'',fields:[...document.querySelectorAll('#dialog input,#dialog select')].map(i=>i.name+(i.required?'*':'')+'='+i.value).slice(0,8),buttons:[...document.querySelectorAll('#dialog button')].map(b=>b.textContent.trim()).slice(0,6)}));
  console.log('add performer dialog:',dialog);
  const submit=page.locator('#dialog button[type=submit], #dialog form button:not([type=button])').last();if(await submit.count())await submit.click();await sleep(800);
  console.log('performers before/after submit:',before,(await project(page)).performers.length,' toast:',await page.evaluate(()=>document.querySelector('#toast')?.textContent),' errors:',log.pageErrors);
  await context.close();
}
await browser.close();server.close();
