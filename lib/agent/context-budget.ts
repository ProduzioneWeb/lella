/** Bound model replay, not stored conversation history. Latest user input is kept whole. */
export function modelHistory<T extends {role:string;content:unknown}>(messages:T[],limit=16000){
 const kept:T[]=[];let size=0;
 for(let i=messages.length-1;i>=0;i--){let m=messages[i];if(m.role==='assistant'&&typeof m.content==='string'&&m.content.length>2000)m={...m,content:m.content.slice(0,2000)+'\n[Earlier answer shortened; use saved task context and evidence.]'};
  const n=JSON.stringify(m).length;if(kept.length&&size+n>limit)continue;kept.unshift(m);size+=n;if(kept.length>=12)break;
 }return kept;
}
/** Parse a positive integer env cap; missing, zero or invalid values keep the production default. */
function envLimit(name:string,fallback:number,min:number,max:number){
 const raw=process.env[name];
 if(raw==null||raw==='')return fallback;
 const n=Number(raw);
 if(!Number.isFinite(n)||n<min)return fallback;
 return Math.min(Math.floor(n),max);
}
/**
 * Per-turn model-call and serialized-input caps, aligned with the chat step loop.
 * These are call/input limits, not a dollar cap. Invalid or zero env values must not
 * block the first model call. The last remaining call is reserved for a delivery.
 */
export class ChatCallBudget{
 private calls=0;private characters=0;
 readonly maxCalls:number;
 readonly maxInputChars:number;
 readonly maxTurnChars:number;
 constructor(){
  this.maxCalls=envLimit('LELLA_CHAT_MAX_CALLS',15,2,30);
  this.maxInputChars=envLimit('LELLA_CHAT_MAX_INPUT_CHARS',100000,20000,500000);
  this.maxTurnChars=envLimit('LELLA_CHAT_MAX_TURN_CHARS',800000,100000,2000000);
 }
 remainingCalls(){return Math.max(0,this.maxCalls-this.calls);}
 /** True when only the final delivery call is left (or none remain). */
 nearLimit(){return this.remainingCalls()<=1;}
 reserve(input:unknown){const size=JSON.stringify(input).length;if(size>this.maxInputChars||this.calls>=this.maxCalls||this.characters+size>this.maxTurnChars)throw Error('Limite di costo del turno raggiunto prima della prossima chiamata AI. Il contesto dell’attività è conservato.');this.calls++;this.characters+=size;}
}
export function canRecoverBrowser(job:{pendingAction?:string;outcome?:string;status:string;state?:string}){const safePause=job.pendingAction==='login'||job.pendingAction==='payment';return (!job.pendingAction||safePause)&&(job.outcome!=='uncertain'||safePause)&&!['approval','completed'].includes(job.status)&&job.state!=='cancelled';}
