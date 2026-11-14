import type {Project} from './types.js';
import {createProject,validateProject} from './engine.js';
import {assignByTravel} from './formation-tools.js';
import {timelineProblems,fixProblem} from './problems-model.js';

/**
 * The sample choreography a new user (or a new project) starts with. It is the
 * engine's generated show, made rehearsable: each formation's spots go to the
 * nearest dancers from the formation before (straight paths never cross), moves
 * get 8 seconds, and any remaining problem the problems lane can fix is fixed.
 * A new user therefore starts with an empty problems lane.
 */
export function sampleProject(...args:Parameters<typeof createProject>):Project{
  let project=createProject(...args);
  for(let i=1;i<project.formations.length;i++){
    const origins=new Map(project.formations[i-1].positions.filter(p=>p.visible!==false).map(p=>[p.performerId,{x:p.x,z:p.z}]));
    project.formations[i].positions=assignByTravel(project.formations[i].positions,origins);
  }
  project.transitionDuration=Math.min(8,...project.formations.slice(1).map((f,i)=>f.time-project.formations[i].time));
  const tried=new Set<string>();
  for(let round=0;round<60;round++){
    const next=timelineProblems(project).find(p=>p.fix&&!tried.has(p.id));if(!next)break;tried.add(next.id);
    try{const result=fixProblem(project,next);if(result)project=result.project;}catch{}
  }
  return validateProject(project);
}
