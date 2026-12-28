// Builds docs/quality/inventory.md from crawl JSON files, cross-checked against
// the `case '…'` values each click handler supports in the source.
// Usage: node inventory.mjs crawl-chromium-1440x900-pro.json [more crawl files…]
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {STUDIO} from './lib.mjs';
const files=process.argv.slice(2);
const rows=new Map();
for(const file of files){for(const r of JSON.parse(readFileSync(new URL(file,import.meta.url),'utf8'))){const k=r.ns+'='+r.value;const cur=rows.get(k)||{...r,results:[],screens:[]};cur.results.push(...r.results.map(x=>({...x,run:file})));cur.screens=[...new Set([...cur.screens,...r.screens])];rows.set(k,cur);}}
// Handler cases per namespace (from the files that route that attribute).
const handlerFiles={action:['app.ts'],creative:['creative-studio.ts'],power:['studio-power.ts'],'feature-action':['features.ts'],score:['score-tools.ts'],production:['production-next.ts'],ensemble:['ensemble-tools.ts'],rehearsal:['rehearsal-tools.ts'],workbench:['workbench.ts'],images:['image-exports.ts'],pwa:['pwa-ui.ts'],'timeline-action':['timeline-ui.ts'],nav:['navigation-dock.ts'],tour:['tour.ts']};
const handled=new Map();
for(const [ns,list] of Object.entries(handlerFiles))for(const f of list){const src=readFileSync(resolve(STUDIO,'src',f),'utf8');for(const m of src.matchAll(/case '([a-z0-9][a-z0-9-]*)'/g)){const k=ns+'='+m[1];if(!handled.has(k))handled.set(k,f);}}
const dynamic=/^(formation|cue|open-project|stage-object|preset|tab)$/;
const area=r=>{const a=r.area||'other',s=r.screens.join(' ');if(/› /.test(s)&&a==='dialog'){const d=s.split('› ')[1]||'';if(/export|image|video|print/i.test(d))return 'exports';if(/setting|preferences|studio yours/i.test(d))return 'settings';if(/install|offline/i.test(d))return 'PWA';}
  if(r.ns==='pwa')return 'PWA';if(r.ns==='images')return 'exports';if(r.ns==='ensemble')return 'cast & show';if(r.ns==='rehearsal')return 'rehearsal';if(r.ns==='production'||r.ns==='design-command'||r.ns==='design-kind')return 'production';if(r.ns==='workbench')return 'analysis & workbench';if(r.ns==='tour')return 'tour';
  // Feature-page controls belong to the page they were first seen on; everything else to its DOM region.
  if(a==='feature page'){const first=r.screens.find(x=>x.startsWith('mode: '))||'';if(/performer/.test(first))return 'My part';if(/review/.test(first))return 'review';if(/reports/.test(first))return 'analysis & workbench';if(/rehearsals/.test(first))return 'rehearsal';if(/production/.test(first))return 'production';return 'studio';}
  return {header:'header','project nav':'header',rail:'rail','phone nav':'header',inspector:'inspector',timeline:'timeline','stage toolbar':'studio','stage controls':'studio',stage:'studio','shapes palette':'studio','workspace panel':'studio','formation strip':'studio','status bar':'studio',dialog:'dialogs (various)','feature page':'studio',tour:'tour'}[a]||'studio';};
const statusOf=r=>{const res=r.results;if(res.some(x=>x.status==='ERROR'))return 'ERROR';if(res.some(x=>x.status==='ok'))return 'verified';if(res.some(x=>x.status==='no visible effect'))return 'clicked, no visible effect';if(res.some(x=>x.status==='disabled here'))return 'disabled where seen';return 'hidden where seen';};
const groups=new Map();
for(const r of rows.values()){if(dynamic.test(r.ns))continue;const g=area(r);if(!groups.has(g))groups.set(g,[]);groups.get(g).push(r);}
// Instance controls (one per formation, cue, project…) are summarised per kind.
const instances=[...rows.values()].filter(r=>dynamic.test(r.ns));
const order=['header','rail','studio','inspector','timeline','production','rehearsal','cast & show','review','analysis & workbench','My part','exports','settings','PWA','tour','dialogs (various)'];
let md='';const counts={};
for(const g of [...order,...[...groups.keys()].filter(k=>!order.includes(k))]){const list=groups.get(g);if(!list)continue;list.sort((a,b)=>(a.ns+a.value).localeCompare(b.ns+b.value));
  md+=`\n### ${g} (${list.length})\n\n| Control | Label | Status | Evidence |\n| --- | --- | --- | --- |\n`;
  for(const r of list){const s=statusOf(r);counts[s]=(counts[s]||0)+1;const ok=r.results.find(x=>x.status==='ok'),err=r.results.find(x=>x.status==='ERROR');const ev=err?err.errors[0]:ok?(ok.effects.join('; ')+' — '+ok.screen):r.results[0]?.status+' — '+(r.results[0]?.screen||'');md+=`| \`${r.ns}=${r.value}\` | ${String(r.label).replace(/\|/g,'/').slice(0,60)} | ${s} | ${String(ev).replace(/\|/g,'/').replace(/\n/g,' ').slice(0,140)} |\n`;}}
const instanceSummary=Object.entries(instances.reduce((acc,r)=>{(acc[r.ns]||=[]).push(statusOf(r));return acc;},{})).map(([ns,list])=>`| \`data-${ns}\` | ${list.length} | ${list.filter(s=>s==='verified').length} | ${list.filter(s=>s==='ERROR').length} |`).join('\n');
// Handlers the crawler cannot reach (form submissions, state-dependent flows) and the check that covers each.
const covered={'action=export-json':'flows.mjs: project JSON export','action=export-jpeg':'flows.mjs: JPEG export','action=close-dialog':'keyboard.mjs: dialogs close and return focus','action=performer-form':'flows.mjs: add a performer, with undo/redo','action=cue-form':'flows.mjs: add a cue, with undo/redo','action=preset-form':'flows.mjs: place a shape (same layout path); 0.20 tests','action=select-all':'flows.mjs: read-only links refuse Ctrl+A, Delete','action=fix-spacing':'creative tests; 0.20 browser checks','creative=level-menu':'0.20 browser checks (Simple/Pro)','creative=tour':'0.20 browser and WebKit checks','creative=history-jump':'0.20 browser checks; history-store tests','creative=fix-problem':'0.20 browser checks; problems tests','creative=fix-all-problems':'0.20 browser checks','creative=snap-phrases':'music-structure tests','creative=find-sections':'0.20 browser check (demo music)','creative=section-cues':'0.20 browser check; music-structure tests','creative=section-formations':'music-structure tests','creative=seek-section':'0.20 browser check'};
const seen=new Set(rows.keys()),unreached=[...handled].filter(([k])=>!seen.has(k)).map(([k,f])=>covered[k]?`| \`${k}\` | ${f} | verified elsewhere | ${covered[k]} |`:`| \`${k}\` | ${f} | not yet verified in this pass | needs its state set up (resume: Phase 3) |`);
writeFileSync(new URL('inventory-body.md',import.meta.url),JSON.stringify({counts,total:rows.size,unreached},null,1)+'\n\n'+md+'\n\n#### Per-item instances\n\n| Attribute | Instances | Verified | Errors |\n| --- | --- | --- | --- |\n'+instanceSummary+'\n\n### Handlers the crawler did not reach\n\n| Handler | File | Status | Evidence |\n| --- | --- | --- | --- |\n'+unreached.join('\n')+'\n');
console.log(JSON.stringify({total:rows.size,counts,unreached:unreached.length},null,1));
