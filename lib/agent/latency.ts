/** Stop repair spirals without weakening source, approval or permission checks. */
export class RepairBudget{
 private counts=new Map<string,number>();
 last='';
 fail(message:string){this.last=message;const key=message.slice(0,240);const count=(this.counts.get(key)||0)+1;this.counts.set(key,count);return count>=2;}
}
export function failureMessage(reason:string){
 if(/^La sessione è scaduta dopo/.test(reason))return reason;
 if(/Limite raggiunto|Limite di costo|Browser budget limit/i.test(reason))return 'Limite di questa attività raggiunto. La sessione e le risposte sono conservate; non ripeto automaticamente le chiamate.';
 if(browserCapacityError(reason))return 'I minuti del browser sono esauriti. Aggiorna il piano Browserbase per riprendere la navigazione. Nessuna operazione è stata inviata.';
 if(/credit|credito/i.test(reason))return 'Il credito del servizio AI è esaurito. Ripristinalo per continuare.';
 if(/fetch|source|sources|verified|evidence|fee|authoritative/i.test(reason))return 'Non sono riuscita a verificare le informazioni necessarie nelle fonti disponibili. Non ho completato l’attività.';
 if(/homepage|service|navigation|browser|action request/i.test(reason))return 'La navigazione non ha raggiunto il servizio richiesto. Non ho completato l’operazione.';
 if(/missing|preference|context/i.test(reason))return 'Non ho risolto i dettagli necessari per procedere. L’attività non è stata completata.';
 if(/format|response|bubble|card|text|answer|column|comparison/i.test(reason))return 'Non sono riuscita a presentare correttamente il risultato. L’attività non risulta completata.';
 return 'L’attività si è fermata prima di ottenere un risultato verificato. Non è stata completata.';
}

export function browserCapacityError(reason:string){return /(?:browser minutes.*(?:limit|exhaust)|402.*(?:plan|quota|upgrade)|(?:quota|minutes).*exceeded)/i.test(reason);}
