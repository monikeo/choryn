import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {spawn} from 'node:child_process';
import {request} from 'node:http';
import {createProject} from '../src/engine.js';
import type {Project} from '../src/types.js';
import {runIn} from './support/sandbox.js';
import {parseSetlistManifest} from '../src/setlists.js';
import {readLink,partLinkNotice,LINK_DECODE_LIMIT} from '../src/my-part.js';

// Regression tests for defects found in the quality pass (docs/quality/report.md).
const app=await readFile(new URL('../src/app.js',import.meta.url),'utf8');
const line=(name:string)=>{const code=app.split(/\r?\n/).find(l=>l.startsWith(`function ${name}(`));assert.ok(code,`Missing actual ${name}`);return code;};

test('Formation actions: an approved formation cannot be deleted, and the dialog says why',()=>{
  const project:Project=createProject('Actions',6),dialogs:{title:string;body:string}[]=[];
  const context={project,form:()=>project.formations[2],icon:()=>'',openDialog:(title:string,body:string)=>{dialogs.push({title,body});}};
  runIn<{formationActionsDialog():void}>(line('formationActionsDialog'),context);
  context.formationActionsDialog();
  assert.doesNotMatch(dialogs[0].body,/data-action="delete-formation" disabled/,'a draft formation can be deleted');
  project.formations[2].status='approved';context.formationActionsDialog();
  assert.match(dialogs[1].body,/data-action="delete-formation" disabled title="Unlock this formation to delete it\."/);
  assert.match(dialogs[1].body,/id="delete-formation-reason">Unlock this formation to delete it\./);
  context.form=()=>project.formations[0];context.formationActionsDialog();
  assert.match(dialogs[2].body,/The opening formation cannot be deleted\./);
});

test('a damaged setlist manifest gets a plain message, not the JSON parser error',()=>{
  assert.throws(()=>parseSetlistManifest('{not json'),/This file is not a CHORYN setlist manifest/);
  assert.throws(()=>parseSetlistManifest(' '.repeat(1_000_001)),/smaller than 1 MB/);
  assert.throws(()=>parseSetlistManifest('{"version":1,"shows":[{"id":1,"items":"x"}]}'),/shows/,'shape errors still come from validation');
  const ok=parseSetlistManifest('{"version":1,"shows":[]}');assert.deepEqual(ok.shows,[]);
  assert.equal(({} as Record<string,unknown>).polluted,undefined);
  parseSetlistManifest('{"version":1,"shows":[],"__proto__":{"polluted":"yes"}}');
  assert.equal(({} as Record<string,unknown>).polluted,undefined,'a __proto__ key in the manifest never reaches Object.prototype');
});

test('links: damaged dancer links and unknown dancers are explained, not silently ignored',()=>{
  const p=createProject('Links',4),data=Buffer.from(JSON.stringify(p)).toString('base64');
  assert.deepEqual(readLink(''),{kind:'none'});assert.deepEqual(readLink('#app=projects'),{kind:'none'});
  assert.deepEqual(readLink('#rehearsal='+data),{kind:'rehearsal',data});
  assert.deepEqual(readLink('#part='+p.performers[1].id+':'+data),{kind:'part',performerId:p.performers[1].id,data});
  for(const bad of ['#part=x','#part=<img>:'+data,'#part=a b:'+data,'#part=:'+data]){const r=readLink(bad);assert.equal(r.kind,'damaged',bad);}
  const huge=readLink('#rehearsal='+'A'.repeat(LINK_DECODE_LIMIT));assert.equal(huge.kind,'damaged');
  assert.equal(partLinkNotice(p,p.performers[1].id),'');
  assert.match(partLinkNotice(p,'someone-else'),/not in this show/);
});

test('security: every exported page carries a strict Content-Security-Policy before any script',async()=>{
  const root=process.env.CHORYN_SOURCE_ROOT;assert.ok(root,'Run this suite through npm test.');
  for(const page of ['index.html','offline.html']){
    const html=await readFile(resolve(root,'dist',page),'utf8'),meta=html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/);
    assert.ok(meta,`${page} has a CSP`);const policy=meta[1],at=html.indexOf(meta[0]),firstScript=html.indexOf('<script');
    assert.ok(firstScript<0||at<firstScript,`${page}: the policy comes before every script`);
    const directive=(name:string)=>policy.split(';').map(s=>s.trim()).find(s=>s.startsWith(name+' '))||'';
    assert.match(directive('default-src'),/^default-src 'self'$/);assert.match(directive('object-src'),/'none'/);assert.match(directive('base-uri'),/'none'/);assert.match(directive('frame-src'),/'none'/);
    assert.doesNotMatch(directive('script-src'),/unsafe-inline|unsafe-eval|https?:|\*/,'scripts: this origin and hashed inline scripts only');
    for(const m of html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g))assert.ok(policy.includes(`'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`),`${page}: inline script allowed by its hash`);
  }
  const headers=await readFile(resolve(root,'dist','_headers'),'utf8');
  for(const h of ["frame-ancestors 'none'",'X-Content-Type-Options: nosniff','Referrer-Policy: no-referrer','X-Frame-Options: DENY'])assert.ok(headers.includes(h),h);
});

test('security: the preview server refuses paths outside dist/, dotfiles and Windows path tricks, and sends security headers',async()=>{
  const root=process.env.CHORYN_SOURCE_ROOT;assert.ok(root,'Run this suite through npm test.');
  const port=4300+Math.floor(Math.random()*500),child=spawn(process.execPath,['scripts/serve.ts'],{cwd:root,env:{...process.env,PORT:String(port)}});
  try{
    await new Promise<void>((ok,fail)=>{child.stdout.on('data',(d:Buffer)=>{if(String(d).includes('CHORYN Studio'))ok();});child.on('exit',()=>fail(new Error('server exited')));setTimeout(()=>fail(new Error('timeout')),10000);});
    const get=(path:string)=>new Promise<{status:number;headers:Record<string,unknown>}>(ok=>{const req=request({host:'127.0.0.1',port,path,method:'GET'},res=>{res.resume();res.on('end',()=>ok({status:res.statusCode||0,headers:res.headers}));});req.on('error',()=>ok({status:0,headers:{}}));req.end();});
    const home=await get('/');assert.equal(home.status,200);
    assert.equal(home.headers['x-content-type-options'],'nosniff');assert.equal(home.headers['content-security-policy'],"frame-ancestors 'none'");assert.equal(home.headers['referrer-policy'],'no-referrer');
    for(const path of ['/../package.json','/..%2fpackage.json','/%2e%2e/package.json','/..%5cpackage.json','/.git/config','/.env','/index.html::$DATA','/index.html.','/index.html%20','/%00','/_next/../../package.json'])assert.ok([403,404].includes((await get(path)).status),path);
  }finally{child.kill();}
});

test('Formation actions: a refusal from the model becomes a message, not an unhandled error',()=>{
  const toasts:string[]=[],context={toast:(text:string)=>{toasts.push(text);},errorMessage:(error:unknown)=>error instanceof Error?error.message:String(error)};
  runIn<{formationAction(run:()=>void):void}>(line('formationAction'),context);
  assert.doesNotThrow(()=>context.formationAction(()=>{throw new Error('Unlock the formation first.');}));
  assert.deepEqual(toasts,['Unlock the formation first.']);
  let ran=false;context.formationAction(()=>{ran=true;});assert.ok(ran);assert.equal(toasts.length,1);
});
