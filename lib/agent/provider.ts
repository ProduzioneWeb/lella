/** Typed provider outage. Messages are generic so a fallback never leaks which vendor failed or why. */
export class ProviderUnavailable extends Error{
 constructor(public reason:'credit'|'temporary'|'authentication'){
  super(reason==='authentication'?'Chiave API non valida.':reason==='credit'?'Credito API esaurito.':'Il servizio AI è temporaneamente indisponibile.');
 }
}
