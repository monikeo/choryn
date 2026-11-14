import type {Project} from './types.js';
import {timelineProblems} from './problems-model.js';

/**
 * Runs the problems lane's checks off the main thread, so a large cast never
 * pauses editing. The worker keeps the per-transition cache between requests,
 * so after an edit only the moves next to the changed formation are re-checked.
 */
interface Request {id:number; project:Project}
const scope=globalThis as unknown as {onmessage:((event:MessageEvent<Request>)=>void)|null; postMessage:(message:unknown)=>void};
scope.onmessage=event=>{
  const {id,project}=event.data;
  try{scope.postMessage({id,problems:timelineProblems(project)});}
  catch(error){scope.postMessage({id,error:String((error as Error)?.message||error)});}
};
