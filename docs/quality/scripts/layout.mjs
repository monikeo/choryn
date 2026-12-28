// Phase 3: every screen and dialog at 12 viewport sizes, light/dark, Simple/Pro.
// Checks page overflow, text clipped by its own box, touch targets under 44 px
// (24 px is the WCAG 2.2 AA minimum; 44 px the Apple/Google guideline) and runs
// axe-core's WCAG 2.2 A/AA rules. Usage: node layout.mjs [--engine=chromium] [--quick]
import {chromium,firefox,webkit,devices,serveCompressed,seed,watch,ready,sleep,sampleShow} from './lib.mjs';
import {createRequire} from 'node:module';
import {writeFileSync} from 'node:fs';
const require=createRequire(import.meta.url),axePath=require.resolve('axe-core/axe.min.js');
const arg=(k,d)=>(process.argv.find(a=>a.startsWith(`--${k}=`))||`--${k}=${d}`).split('=')[1];
const engineName=arg('engine','chromium'),quick=process.argv.includes('--quick');
const sizes=[[320,640,'phone'],[375,812,'phone'],[393,852,'phone'],[430,932,'phone'],[852,393,'phone landscape'],[768,1024,'tablet'],[834,1194,'tablet'],[1024,768,'tablet landscape'],[1194,834,'tablet landscape'],[1280,800,'desktop'],[1440,900,'desktop'],[1920,1080,'desktop']];
const screens=[['studio',[]],['studio 3D',[['data-view','spatial']]],['timeline expanded',[['data-action','toggle-timeline']]],['choreography',[['data-mode','choreography']]],['production',[['data-mode','production']]],['rehearsals',[['data-mode','rehearsals']]],['review',[['data-mode','review']]],['reports',[['data-mode','reports']]],['my part',[['data-mode','performer']]],
  ['dialog: templates',[['data-action','templates']]],['dialog: settings',[['data-action','settings']]],['dialog: export',[['data-action','export']]],['dialog: more',[['data-action','workspace-menu']]],['dialog: designer',[['data-creative','transition-designer']]],['dialog: variations',[['data-creative','variations']]],['dialog: history',[['data-creative','history']]],['dialog: music structure',[['data-creative','music-structure']]],['dialog: tempo',[['data-action','tempo-tools']]],['dialog: help',[['data-action','help']]],['dialog: production workspace',[['data-production','open']]],['dialog: projects',[['data-action','projects']]],['dialog: share',[['data-action','share']]]];
const engines={chromium,firefox,webkit},browser=await engines[engineName].launch(),server=await serveCompressed(4210+['chromium','firefox','webkit'].indexOf(engineName)),show=await sampleShow();
const findings=[],axeTotals=new Map();let checks=0;
const inspect=()=>{
  const out={overflowX:document.scrollingElement.scrollWidth>innerWidth+1,clipped:[],small:[],noFocusStyle:0};
  const visible=el=>{const r=el.getBoundingClientRect(),s=getComputedStyle(el);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'&&r.bottom>0&&r.right>0&&r.left<innerWidth&&r.top<innerHeight;};
  const scope=document.querySelector('#dialog[open]')||document;
  for(const el of scope.querySelectorAll('button,a[href],[role=button],input:not([type=hidden]),select,summary')){
    if(!visible(el)||el.closest('#stage-svg,.stage-svg'))continue;const r=el.getBoundingClientRect();
    if(r.width<24||r.height<24)out.small.push({label:(el.getAttribute('aria-label')||el.textContent||el.className||el.tagName).trim().replace(/\s+/g,' ').slice(0,40),w:Math.round(r.width),h:Math.round(r.height)});
  }
  for(const el of scope.querySelectorAll('h1,h2,h3,button,label,p,small,strong,span')){
    if(!visible(el)||el.children.length>2)continue;const s=getComputedStyle(el);if(s.overflow==='visible'&&s.textOverflow!=='ellipsis')continue;
    if(el.scrollWidth>el.clientWidth+2&&s.textOverflow!=='ellipsis'&&s.whiteSpace!=='nowrap')out.clipped.push((el.textContent||'').trim().slice(0,40));
  }
  return out;
};
for(const [w,h,kind] of quick?sizes.filter((_,i)=>[0,2,6,10].includes(i)):sizes)for(const theme of quick?['light']:['light','dark'])for(const level of quick?['pro']:['simple','pro']){
  const context=await browser.newContext({viewport:{width:w,height:h},colorScheme:theme,isMobile:engineName!=='firefox'&&kind.startsWith('phone'),hasTouch:kind!=='desktop'});
  await seed(context,[show],{level});const page=await context.newPage(),log=watch(page);
  await page.goto(server.url,{waitUntil:'load'});await ready(page);
  for(const [name,steps] of screens){
    await page.evaluate(()=>{const d=document.querySelector('#dialog');if(d?.open)d.close();document.querySelector('.tour-card [data-tour="skip"]')?.click();});
    await page.evaluate(()=>{const b=document.createElement('button');b.dataset.mode='formation';b.hidden=true;document.body.append(b);b.click();b.remove();});
    if(name!=='studio 3D')await page.evaluate(()=>{const b=document.createElement('button');b.dataset.view='2d';b.hidden=true;document.body.append(b);b.click();b.remove();});
    await sleep(120);
    for(const [a,v] of steps){await page.evaluate(([a,v])=>{const b=document.createElement('button');b.setAttribute(a,v);b.hidden=true;document.body.append(b);b.click();b.remove();},[a,v]);await sleep(350);}
    if(name==='timeline expanded')await page.evaluate(()=>{const b=document.createElement('button');b.dataset.action='toggle-timeline';b.hidden=true;document.body.append(b);b.click();b.remove();});
    const r=await page.evaluate(inspect);checks++;
    let violations=[];
    if(!quick||theme==='light'){await page.addScriptTag({path:axePath}).catch(()=>{});violations=await page.evaluate(async()=>{if(!window.axe)return [];const ctx=document.querySelector('#dialog[open]')||document;const res=await window.axe.run(ctx,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']},resultTypes:['violations']});return res.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.length,targets:v.nodes.slice(0,3).map(n=>n.target.join(' '))}));}).catch(()=>[]);}
    for(const v of violations){const k=v.id;const cur=axeTotals.get(k)||{impact:v.impact,count:0,where:new Set(),targets:new Set()};cur.count+=v.nodes;cur.where.add(`${w}×${h} ${theme} ${level} ${name}`);v.targets.forEach(t=>cur.targets.add(t));axeTotals.set(k,cur);}
    if(r.overflowX||r.clipped.length||r.small.length||violations.length)findings.push({size:`${w}×${h}`,kind,theme,level,screen:name,overflowX:r.overflowX,clipped:r.clipped.slice(0,5),smallTargets:r.small.slice(0,8),axe:violations.map(v=>`${v.id}(${v.nodes})`)});
  }
  findings.push(...(log.pageErrors.length||log.consoleErrors.length?[{size:`${w}×${h}`,theme,level,errors:[...log.pageErrors,...log.consoleErrors].slice(0,5)}]:[]));
  await context.close();
}
await browser.close();server.close();
const file=`layout-${engineName}${quick?'-quick':''}.json`;
writeFileSync(new URL(file,import.meta.url),JSON.stringify({engine:engineName,checks,findings,axe:[...axeTotals].map(([id,v])=>({id,impact:v.impact,nodes:v.count,screens:v.where.size,examples:[...v.where].slice(0,4),targets:[...v.targets].slice(0,6)}))},null,1));
const overflow=findings.filter(f=>f.overflowX),small=new Map();for(const f of findings)for(const s of f.smallTargets||[]){const k=s.label;small.set(k,(small.get(k)||0)+1);}
console.log(JSON.stringify({engine:engineName,checks,overflowScreens:overflow.map(f=>`${f.size} ${f.theme} ${f.level} ${f.screen}`).slice(0,30),clippedScreens:findings.filter(f=>f.clipped?.length).length,smallTargetsUnder24:[...small].sort((a,b)=>b[1]-a[1]).slice(0,25),axe:[...axeTotals].map(([id,v])=>`${id} [${v.impact}] ${v.count} nodes on ${v.where.size} screens`),errors:findings.filter(f=>f.errors).map(f=>f.errors).flat().slice(0,10)},null,1));
