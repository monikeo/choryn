import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createProject} from '../src/engine.js';
import type {Project} from '../src/types.js';
import {runIn} from './support/sandbox.js';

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

test('Formation actions: a refusal from the model becomes a message, not an unhandled error',()=>{
  const toasts:string[]=[],context={toast:(text:string)=>{toasts.push(text);},errorMessage:(error:unknown)=>error instanceof Error?error.message:String(error)};
  runIn<{formationAction(run:()=>void):void}>(line('formationAction'),context);
  assert.doesNotThrow(()=>context.formationAction(()=>{throw new Error('Unlock the formation first.');}));
  assert.deepEqual(toasts,['Unlock the formation first.']);
  let ran=false;context.formationAction(()=>{ran=true;});assert.ok(ran);assert.equal(toasts.length,1);
});
