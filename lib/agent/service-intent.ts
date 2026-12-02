import {matchProcedures} from './procedures';
/** Navigation intent only. This never grants submission or payment approval. */
export function bureaucracyActionRequested(messages:{role:string;content:string}[],hasOpenBrowserTask=false){
 const users=messages.filter(m=>m.role==='user').map(m=>m.content.trim());const latest=users.at(-1)||'';
 const informational=/\b(?:quanto|costa|costo|quali documenti|come\b|how\b|why\b|what\b|spiega|solo informazioni|non\b|stop\b|annulla\b|don't\b|do not\b)/i;
 if(informational.test(latest))return false;
 const action=/\b(?:devo|voglio|vorrei|ho bisogno di|aiutami a|i need to|i want to)\s+(?:chiedere|richiedere|rinnovare|rifare|sostituire|cambiare|presentare|inviare|ottenere|pagare|prenotare|iscrivermi|fare|scegliere|choose|select|renew|replace|request|apply|pay|book|change|submit)\b|^(?:richiedi|rinnova|presenta|prenota|paga|cambia|scegli|invia|choose|select|change|request|apply|renew|book|pay|submit)\b/i;
 const explicit=(text:string)=>action.test(text)&&matchProcedures(text).length>0&&!informational.test(text);
 if(explicit(latest))return true;
 // A concrete imperative follow-up continues the recent service task even when
 // the assistant did not end its previous reply with a question mark.
 const followup=/^(?:(?:ok|okay|sì|si|yes|va bene)[,!.]?\s+)?(?:vai\s+)?(?:selezional[oi]|sceglil[oi]|scegli tu|procedi|continua|riprova|riprendi|fallo|go ahead|continue|retry|resume|select (?:it|them)|choose (?:it|them))(?:\s|[.!?]|$)/i.test(latest);
 if(followup&&(hasOpenBrowserTask||messages.slice(-7,-1).some(m=>matchProcedures(m.content).length>0)))return true;
 // Only inherit a short clarification when the assistant actually asked a question.
 const preceding=messages.slice(0,-1).at(-1);
 return latest.split(/\s+/).length<=4&&preceding?.role==='assistant'&&preceding.content.includes('?')&&explicit(users.at(-2)||'');
}
export const documentActionRequested=bureaucracyActionRequested;

/** Re-enable the worker for an explicit continuation, regardless of the service.
 * This exposes a capability only: the worker still validates the chosen task,
 * conversation, budget, authentication and consequential-action approval. */
export function browserContinuationRequested(messages:{role:string;content:string}[],hasOpenBrowserTask:boolean){
 if(!hasOpenBrowserTask)return false;
 const latest=messages.filter(m=>m.role==='user').at(-1)?.content.trim()||'';
 if(/^(?:why|how|what|when|can you explain|perch[eé]|come|quando|quanto|spiega)\b|\b(?:don't|do not|not yet|stop|cancel|annulla|fermati|non procedere|non continuare|non riprendere)\b/i.test(latest))return false;
 if(bureaucracyActionRequested(messages,true))return true;
 return /^(?:(?:ok|okay|yes|sì|si|va bene)[,!.]?\s+)?(?:(?:please|per favore)\s+)?(?:(?:i (?:want|would like|need) to|can you|could you|voglio|vorrei|puoi)\s+)?(?:proceed|continue|resume|retry|go ahead|procedere|continuare|riprendere|riprovare|procedi|continua|riprendi|riprova)(?:\s|[.!?]|$)/i.test(latest);
}
