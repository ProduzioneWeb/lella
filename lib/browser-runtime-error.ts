/** Infrastructure failures are terminal for this turn, not model-repair prompts. */
export class BrowserRuntimeUnavailable extends Error {
 readonly code = 'browser_runtime_unavailable';
 constructor(readonly stage: 'computer' | 'connection') {
  super(stage === 'computer'
   ? 'Il computer di Lella non è disponibile. Riavvia il servizio browser e riprova: la richiesta è conservata.'
   : 'Non riesco a collegarmi al computer di Lella. Verifica il servizio browser e riprova: la richiesta è conservata.');
 }
}
