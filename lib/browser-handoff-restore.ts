import {listJobs} from './agent/task-journal';
import {browserSession,restoreOwnerSessions} from './browser-session';
import {inThread} from './thread-scope';

/** Restore only a still-live task in this owner's conversation. Never start or resume it. */
export async function restoreHandoffCards(owner:string,threadId:string,taskIds:string[]){
 await restoreOwnerSessions(owner);
 return listJobs(owner).filter(job=>taskIds.includes(job.id)&&inThread(job,threadId)&&job.status!=='completed'&&job.state!=='cancelled').flatMap(job=>{
  const session=job.sessionKey?browserSession(job.sessionKey):undefined;
  if(!session||session.owner!==owner||session.taskId!==job.id||session.expires<=Date.now()||!session.browser.isConnected())return [];
  return [{taskId:job.id,live:session.liveUrl,running:session.workerBusy===true,actionRequired:session.awaitingLogin===true,paymentRequired:session.awaitingPayment===true,manualRequired:session.manualRequired===true}];
 });
}
