/** Bound model replay, not stored conversation history. Latest user input is kept whole. */
export function modelHistory<T extends {role:string;content:unknown}>(messages:T[],limit=16000){
 const kept:T[]=[];let size=0;
 for(let i=messages.length-1;i>=0;i--){let m=messages[i];if(m.role==='assistant'&&typeof m.content==='string'&&m.content.length>2000)m={...m,content:m.content.slice(0,2000)+'\n[Earlier answer shortened; use saved task context and evidence.]'};
  const n=JSON.stringify(m).length;if(kept.length&&size+n>limit)continue;kept.unshift(m);size+=n;if(kept.length>=12)break;
 }return kept;
}
export class ChatCallBudget{
 private calls=0;private characters=0;
 reserve(input:unknown){const size=JSON.stringify(input).length;if(size>100000||this.calls>=6||this.characters+size>300000)throw Error('Limite di costo del turno raggiunto prima della prossima chiamata AI. Il contesto dell’attività è conservato.');this.calls++;this.characters+=size;}
}
export function canRecoverBrowser(job:{pendingAction?:string;outcome?:string;status:string;state?:string}){const safePause=job.pendingAction==='login'||job.pendingAction==='payment';return (!job.pendingAction||safePause)&&(job.outcome!=='uncertain'||safePause)&&!['approval','completed'].includes(job.status)&&job.state!=='cancelled';}
