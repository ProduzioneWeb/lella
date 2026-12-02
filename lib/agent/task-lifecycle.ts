/** Public lifecycle, independent of legacy transport status names. Events contain no page/user data. */
export type TaskPhase='CREATED'|'PLANNING'|'RUNNING'|'WAITING_FOR_USER'|'RESUMING'|'VERIFYING'|'COMPLETED'|'FAILED'|'CANCELLED';
export type TaskResult='COMPLETED'|'PARTIALLY_COMPLETED'|'NEEDS_USER_ACTION'|'BLOCKED'|'FAILED'|'UNVERIFIED';
export type Lifecycle={phase:TaskPhase;events:{phase:TaskPhase;at:number}[]};
const transitions:Record<TaskPhase,TaskPhase[]>={CREATED:['PLANNING','CANCELLED'],PLANNING:['RUNNING','FAILED','CANCELLED'],RUNNING:['WAITING_FOR_USER','VERIFYING','FAILED','CANCELLED'],WAITING_FOR_USER:['RESUMING','FAILED','CANCELLED'],RESUMING:['RUNNING','WAITING_FOR_USER','FAILED','CANCELLED'],VERIFYING:['COMPLETED','RUNNING','FAILED','WAITING_FOR_USER','CANCELLED'],COMPLETED:[],FAILED:['RESUMING','CANCELLED'],CANCELLED:[]};
export function transitionTask(current:Lifecycle|undefined,phase:TaskPhase,at=Date.now()):Lifecycle{
 const state=current||{phase:'CREATED' as TaskPhase,events:[{phase:'CREATED' as TaskPhase,at}]};
 if(state.phase===phase)return state;
 if(!transitions[state.phase].includes(phase))throw Error(`Invalid task transition: ${state.phase} -> ${phase}`);
 return {phase,events:[...state.events,{phase,at}].slice(-80)};
}
export function lifecycleForStatus(current:Lifecycle|undefined,status:string,cancelled=false):Lifecycle{
 let state=current;const move=(phase:TaskPhase)=>{state=transitionTask(state,phase);};
 if(!state){move('PLANNING');if(status!=='queued')move('RUNNING');}
 if(cancelled){move('CANCELLED');return state!;}
 if(state!.phase==='CANCELLED'||state!.phase==='COMPLETED')return state!;
 if(status==='queued')return state!;
 if(status==='running'){
  if(['WAITING_FOR_USER','FAILED'].includes(state!.phase))move('RESUMING');
  move('RUNNING');
 }else if(status==='completed'){if(state!.phase!=='VERIFYING')move('VERIFYING');move('COMPLETED');}
 else if(status==='awaiting_input'||status==='approval')move('WAITING_FOR_USER');
 else if(status==='blocked'||status==='interrupted')move('FAILED');
 return state!;
}
export function resultForStatus(status:string,pendingAction?:string):TaskResult{
 if(pendingAction&&(status==='interrupted'||status==='blocked'))return 'UNVERIFIED';
 if(status==='completed')return 'COMPLETED';
 if(status==='awaiting_input'||status==='approval')return 'NEEDS_USER_ACTION';
 if(status==='blocked')return 'BLOCKED';
 if(status==='interrupted')return 'UNVERIFIED';
 return 'PARTIALLY_COMPLETED';
}
