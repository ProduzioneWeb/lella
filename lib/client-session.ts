let pending:Promise<void>|null=null;
export function ensureOwnerSession(){if(!pending)pending=fetch('/api/chat/session',{method:'POST'}).then(r=>{if(!r.ok)throw Error('Impossibile avviare la sessione.');}).catch(error=>{pending=null;throw error;});return pending;}
