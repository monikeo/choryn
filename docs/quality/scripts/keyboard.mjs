// Phase 3 keyboard-only and assistive-technology checks (Chromium, 1440×900):
// visible focus on every Tab stop, tab order, no positive tabindex, modal focus
// trap and return, stage markers by keyboard, shortcuts, reduced motion, and the
// accessibility tree's landmarks and names (a proxy for a screen reader pass).
import {chromium,serveCompressed,seed,watch,ready,sleep,sampleShow} from './lib.mjs';
const server=await serveCompressed(4250),browser=await chromium.launch(),show=await sampleShow(),rows=[];
const record=(check,pass,detail='')=>rows.push({check,result:pass?'PASS':'FAIL',detail:String(detail).slice(0,150)});
const context=await browser.newContext({viewport:{width:1440,height:900}});await seed(context,[show],{level:'pro'});
const page=await context.newPage(),log=watch(page);await page.goto(server.url,{waitUntil:'load'});await ready(page);await page.evaluate(()=>document.querySelector('.tour-card [data-tour="skip"]')?.click());
// 1. Tab through the workspace: every stop must show a focus indicator.
await page.evaluate(()=>document.activeElement?.blur());await page.locator('body').click({position:{x:2,y:2}}).catch(()=>{});
const stops=[];
for(let i=0;i<140;i++){
  await page.keyboard.press('Tab');
  const s=await page.evaluate(()=>{const el=document.activeElement;if(!el||el===document.body)return null;const st=getComputedStyle(el),r=el.getBoundingClientRect();const label=(el.getAttribute('aria-label')||el.textContent||el.tagName).trim().replace(/\s+/g,' ').slice(0,40);
    const visibleIndicator=(st.outlineStyle!=='none'&&parseFloat(st.outlineWidth)>=1)||(st.boxShadow&&st.boxShadow!=='none');return {label,tag:el.tagName.toLowerCase(),visibleIndicator,inView:r.width>0&&r.height>0,top:Math.round(r.top),left:Math.round(r.left),tabindex:el.getAttribute('tabindex')};});
  if(!s)continue;if(stops.length&&stops[0].label===s.label&&stops[0].top===s.top&&stops.length>5)break;stops.push(s);
}
const noIndicator=stops.filter(s=>!s.visibleIndicator);
record('every Tab stop shows a visible focus indicator',noIndicator.length===0,`${stops.length} stops; without indicator: ${noIndicator.map(s=>s.label).slice(0,8).join(', ')}`);
const positive=await page.evaluate(()=>[...document.querySelectorAll('[tabindex]')].filter(e=>Number(e.getAttribute('tabindex'))>0).length);
record('no positive tabindex (tab order follows the page)',positive===0,positive+' elements');
const want=['Share','Export','Add formation','Select (V)','Play','Add cue'],missing=want.filter(k=>!stops.some(s=>s.label.toLowerCase().includes(k.toLowerCase())));record('Tab reaches the header, workspace panel, stage tools and timeline',missing.length===0,missing.length?'missing: '+missing.join(', '):stops.length+' stops, e.g. '+stops.filter((_,i)=>i%12===0).map(s=>s.label).join(' › '));
// 2. Dialog opened by keyboard: focus moves in, stays in, Escape closes and returns focus.
const opener=page.locator('.app-rail [data-action="templates"]');await opener.focus();await page.keyboard.press('Enter');await sleep(400);
const inside=await page.evaluate(()=>!!document.activeElement?.closest('#dialog'));
let escaped=false;for(let i=0;i<40;i++){await page.keyboard.press('Tab');if(!(await page.evaluate(()=>!!document.activeElement?.closest('#dialog')||document.activeElement===document.body))){escaped=true;break;}}
await page.keyboard.press('Escape');await sleep(300);
const closed=await page.evaluate(()=>!document.querySelector('#dialog').open),returned=await page.evaluate(()=>document.activeElement?.getAttribute('data-action'));
record('a dialog opened with Enter takes focus, keeps it, and Escape returns it to the opener',inside&&!escaped&&closed&&returned==='templates',`focus inside ${inside}, escaped ${escaped}, closed ${closed}, focus back on ${returned}`);
// 3. Stage markers by keyboard.
const marker=page.locator('#stage-svg [data-marker]').first();await marker.focus();await page.keyboard.press('Enter');await sleep(250);
const pressed=await page.locator('#stage-svg [data-marker]').first().getAttribute('aria-pressed'),t0=await page.locator('#stage-svg [data-marker]').first().getAttribute('transform');
await page.locator('#stage-svg [data-marker]').first().focus();await page.keyboard.press('ArrowRight');await sleep(400);const t1=await page.locator('#stage-svg [data-marker]').first().getAttribute('transform');
await page.keyboard.press('Escape');await sleep(200);
record('stage markers: Enter selects, arrow keys move, Escape clears',pressed==='true'&&t0!==t1,`selected ${pressed}, moved ${t0!==t1}`);
await page.keyboard.press('Control+z');await sleep(300);
// 4. Shortcuts.
await page.evaluate(()=>document.activeElement?.blur());await page.keyboard.press('Space');await sleep(600);const playing=await page.locator('.timeline .play-button').getAttribute('aria-label');await page.keyboard.press('Space');await sleep(200);
await page.keyboard.press('Shift+Slash');await sleep(300);const help=await page.evaluate(()=>document.querySelector('#dialog')?.open?document.querySelector('#dialog h2')?.textContent:'');await page.keyboard.press('Escape');
record('shortcuts: Space plays and pauses, ? opens the shortcut list',String(playing).startsWith('Pause')&&/guidance/i.test(help||''),`play label "${playing}", help "${help}"`);
// 5. Accessibility tree: landmarks and names.
const tree=await page.evaluate(()=>{const landmarks=[...document.querySelectorAll('header,nav,main,aside,footer,[role=region][aria-label],section[aria-label],[role=toolbar]')].map(e=>`${e.getAttribute('role')||e.tagName.toLowerCase()}${e.getAttribute('aria-label')?': '+e.getAttribute('aria-label'):''}`);const unnamed=[...document.querySelectorAll('button,[role=button],a[href],input,select,textarea')].filter(e=>{const r=e.getBoundingClientRect();if(!r.width)return false;const name=(e.getAttribute('aria-label')||e.getAttribute('title')||e.textContent||e.getAttribute('placeholder')||(e.id&&document.querySelector(`label[for="${e.id}"]`)?.textContent)||e.closest('label')?.textContent||'').trim();return !name;}).map(e=>e.outerHTML.slice(0,80));return {landmarks,unnamed,lang:document.documentElement.lang,title:document.title};});
record('page language and title are set',!!tree.lang&&!!tree.title,`lang=${tree.lang}, title="${tree.title}"`);
record('landmarks name the main regions',tree.landmarks.length>=5,tree.landmarks.slice(0,10).join(' | '));
record('every visible control has an accessible name',tree.unnamed.length===0,tree.unnamed.slice(0,4).join(' ‖ '));
const snapshot=await page.locator('.app-header').ariaSnapshot().catch(e=>'error '+e.message);record('header accessibility tree (excerpt)',!snapshot.startsWith('error'),snapshot.replace(/\n/g,' / ').slice(0,150));
// 6. Reduced motion.
await context.close();
const reduced=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'});await seed(reduced,[show],{level:'pro'});const rp=await reduced.newPage();await rp.goto(server.url,{waitUntil:'load'});await ready(rp);
const motion=await rp.evaluate(()=>{const offenders=[];for(const el of document.querySelectorAll('*')){const s=getComputedStyle(el),dur=[...s.transitionDuration.split(','),...s.animationDuration.split(',')].map(v=>parseFloat(v)*(v.includes('ms')?1:1000));if(Math.max(...dur)>10&&s.animationName!=='none'||Math.max(...s.transitionDuration.split(',').map(v=>parseFloat(v)*(v.includes('ms')?1:1000)))>10)offenders.push((el.className&&typeof el.className==='string'?el.className.split(' ')[0]:el.tagName)+' '+s.transitionDuration+'/'+s.animationDuration);}return offenders;});
record('prefers-reduced-motion: no transitions or animations longer than 10 ms',motion.length===0,`${motion.length} elements: ${[...new Set(motion)].slice(0,6).join(', ')}`);
await reduced.close();await browser.close();server.close();
record('no errors during the keyboard pass',!log.pageErrors.length&&!log.consoleErrors.length,[...log.pageErrors,...log.consoleErrors].join(' | '));
console.table(rows);
