import {listJobs} from './agent/task-journal';
import {inThread} from './thread-scope';
import {browserSession} from './browser-session';
/** A new goal may reuse a completed task's computer, never replay its old goal. */
export function completedTaskSession(owner:string,thread:string|undefined,id:unknown){
 if(typeof id!=='string')throw Error('Indica l’attività della sessione da riusare.');
 const source=listJobs(owner).find(j=>j.id===id&&!!thread&&inThread(j,thread)&&j.status==='completed'&&j.state!=='cancelled');
 const session=source?.sessionKey?browserSession(source.sessionKey):null;
 if(!source?.sessionKey||!session||session.owner!==owner||session.taskId!==source.id||!session.browser.isConnected())throw Error('La sessione originale non è disponibile. Nessun nuovo browser aperto.');
 if(session.manual||session.awaitingLogin||session.awaitingPayment||session.workerBusy)throw Error('Restituisci prima il controllo della sessione a Lella.');
 return {key:source.sessionKey,source,session};
}
