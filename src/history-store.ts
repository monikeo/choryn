import type {Project} from './types.js';

/**
 * Keeps the undo history of each project in this tab's session storage, so a
 * reload (or an app update) does not lose it. Closing the tab ends the session,
 * as with any editor. Steps are serialised once and reused; the oldest steps are
 * dropped to stay within `budget` characters, and a history is ignored if the
 * project was saved since (for example from another tab).
 */
export interface StepContext {active:string; time:number; selected:string[]; clip:{kind:string;id:string}|null}
export interface Step {project:Project; context:StepContext|null}
type Store=Pick<Storage,'getItem'|'setItem'|'removeItem'|'key'>&{readonly length:number};
const PREFIX='choryn.history.v1:',serialized=new WeakMap<Project,string>();
const json=(project:Project)=>{let text=serialized.get(project);if(text===undefined){text=JSON.stringify(project);serialized.set(project,text);}return text;};

/** Saves `past` (oldest first) and `future` (next redo last) for the project; returns how many past steps fit. */
export function saveHistory(store:Store|null|undefined,project:Project,past:readonly Step[],future:readonly Step[],{budget=1_500_000,limit=40}:{budget?:number;limit?:number}={}):number{
  if(!store)return 0;
  const key=PREFIX+project.id;
  let keepPast=past.slice(-limit),keepFuture=future.slice(-limit);
  const size=(list:readonly Step[])=>list.reduce((sum,s)=>sum+json(s.project).length+200,0);
  while(keepPast.length&&size(keepPast)+size(keepFuture)>budget)keepPast=keepPast.slice(1);
  while(keepFuture.length&&size(keepFuture)>budget)keepFuture=keepFuture.slice(1);
  const write=()=>store.setItem(key,`{"version":1,"projectId":${JSON.stringify(project.id)},"updatedAt":${project.updatedAt},"past":[${keepPast.map(s=>json(s.project)).join(',')}],"pastContext":${JSON.stringify(keepPast.map(s=>s.context))},"future":[${keepFuture.map(s=>json(s.project)).join(',')}],"futureContext":${JSON.stringify(keepFuture.map(s=>s.context))}}`);
  let clearedOthers=false;
  for(;;){
    try{if(!keepPast.length&&!keepFuture.length){store.removeItem(key);return 0;}write();return keepPast.length;}
    catch{
      // Full: first make room by forgetting other projects' histories, then drop the oldest steps.
      if(!clearedOthers){clearedOthers=true;for(let i=store.length-1;i>=0;i--){const other=store.key(i);if(other?.startsWith(PREFIX)&&other!==key)store.removeItem(other);}continue;}
      if(keepPast.length)keepPast=keepPast.slice(Math.ceil(keepPast.length/2));else keepFuture=keepFuture.slice(Math.ceil(keepFuture.length/2));
    }
  }
}

/** The saved history of `project`, or null when there is none or the project was saved since. */
export function loadHistory(store:Store|null|undefined,project:Project):{past:Step[];future:Step[]}|null{
  try{
    const raw=store?.getItem(PREFIX+project.id);if(!raw)return null;
    const data=JSON.parse(raw);
    if(data?.version!==1||data.projectId!==project.id||data.updatedAt!==project.updatedAt||!Array.isArray(data.past)||!Array.isArray(data.future))return null;
    const steps=(list:Project[],contexts:unknown):Step[]=>list.map((p,i)=>({project:p,context:Array.isArray(contexts)&&contexts[i]&&typeof contexts[i]==='object'?contexts[i] as StepContext:null})).filter(({project:p})=>p&&typeof p==='object'&&Array.isArray(p.formations)&&p.formations.length>0&&p.id===project.id);
    return {past:steps(data.past,data.pastContext),future:steps(data.future,data.futureContext)};
  }catch{return null;}
}
