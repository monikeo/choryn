// Builds a valid show whose every user-entered text field carries an HTML/SVG
// payload. If any payload is ever parsed as markup, it sets window.__xss or
// leaves a [data-xss] element. Writes hostile.json (validated by the app's own validator).
import {sampleShow,STUDIO} from './lib.mjs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {writeFileSync} from 'node:fs';
const load=name=>import(pathToFileURL(resolve(STUDIO,'.openai/local/test-runtime/src',name)).href);
const {validateProject,uid}=await load('engine.js'),{newStageObject}=await load('production-model.js');
const A=`<img src=x onerror="window.__xss=(window.__xss||0)+1" data-xss>`,B=`"'><svg onload="window.__xss=(window.__xss||0)+1" data-xss>`;
const S='<svg onload=__xss=1 data-xss>',T=`'><svg onload=__xss=1 data-xss>`;
// Each payload fits the field's limit, so the validator keeps it whole.
const pick=(i,max=100)=>max>=80?(i%2?B:A).slice(0,max):(i%2?T:S).slice(0,max);
const p=await sampleShow();let n=0;
p.name=pick(n++,80);p.description=pick(n++);p.notes=pick(n++)+' '+pick(n++);p.venue=pick(n++);p.discipline=pick(n++,60);
p.performers.forEach(v=>{v.name=pick(n++);v.role=pick(n++);v.group=pick(n++,40);v.tags=[pick(n++,30),pick(n++,30)];v.costume=pick(n++);});
p.formations.forEach(f=>{f.name=pick(n++);f.notes=pick(n++);});
p.cues.forEach(c=>{c.label=pick(n++,80);});
const prop=newStageObject('prop');prop.name=pick(n++);p.props=[prop];
const zone=newStageObject('restricted');zone.name=pick(n++);p.props.push(zone);
p.actions=[{id:uid(),name:pick(n++),start:2,end:8,category:pick(n++,40),performerIds:p.performers.slice(0,3).map(v=>v.id),notes:pick(n++),status:'to-rehearse',reference:pick(n++)}];
p.rehearsals=[{id:uid(),name:pick(n++),location:pick(n++),start:'2027-01-05T18:00',minutes:90,notes:pick(n++),performerIds:p.performers.map(v=>v.id),status:'planned'}];
p.comments=[{id:uid(),author:pick(n++,60),text:pick(n++),time:4,createdAt:Date.now(),resolved:false}];
p.checkpoints=[{id:uid(),time:6,label:pick(n++,80)}];
let valid;
try{valid=validateProject(p);}catch(e){console.error('validation failed:',e.message);process.exit(1);}
// Report fields the validator dropped or shortened, so the test's coverage is honest.
const kept=JSON.stringify(valid),lost=[],payloads=(kept.match(/data-xss/g)||[]).length;
writeFileSync(new URL('hostile.json',import.meta.url),JSON.stringify(valid));
console.log(JSON.stringify({payloadFields:n,payloadsKeptByValidator:payloads}));
