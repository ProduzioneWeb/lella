/** A model's finish decision is not itself proof that a browser task succeeded. */
export function completionProblem(evidence:unknown,pageText:string,goal:string){
 if(typeof evidence!=='string'||evidence.trim().length<8||evidence.length>1000||!pageText.replace(/\s+/g,' ').includes(evidence.trim().replace(/\s+/g,' ')))return 'Provide completion_evidence: an exact visible page excerpt proving the requested outcome. Navigation alone is not completion.';
 if(/fermati.{0,60}(?:SPID|CIE|credenzial|login)|stop.{0,40}(?:login|authentication|credentials)/i.test(goal))return 'Authentication is a handoff, not completion. Choose login at credential fields, or blocked at an identity-provider choice; preserve the task for resume.';
 if(/(?:failed|declined|not completed|not submitted|pending|in attesa|non (?:riuscit|completat|inviat)|rifiutat|errore)/i.test(evidence))return 'The cited evidence describes a pending or failed outcome, not completion.';
 const requestedGoal=goal.replace(/(?:do not|don't|never|non)\s+(?:submit|pay|purchase|buy|book|cancel|inviare|pagare|acquistare|prenotare|annullare)\b[^.!?;]*/gi,'');
 const transaction=/\b(?:buy|purchase|book|pay|submit|cancel|acquista|compra|prenota|paga|invia|presenta|annulla)\b/i.test(requestedGoal);
 if(transaction&&!/(?:confirmation|confirmed|success|receipt|order\s*(?:number|#|id)|booking\s*(?:number|#|id)|submitted|cancelled|confermat|ricevuta|protocollo|operazione.{0,20}completata|inviata|annullat)/i.test(evidence))return 'A consequential task needs an observed receipt, confirmation identifier or explicit completed state. A button or checkout heading is not proof.';
 return null;
}
