export class VoiceTranscript {
 private seen=new Set<string>();
 private parts:{text:string;end:number}[]=[];
 private consumed=-1;
 add(event:{event_id:string;delta:string;end_ms:number}){
  if(this.seen.has(event.event_id))return;
  this.seen.add(event.event_id);this.parts.push({text:event.delta,end:event.end_ms});
 }
 take(offset:number){
  const parts=this.parts.filter(p=>p.end>this.consumed&&p.end<=offset);
  if(!parts.length)return '';
  this.consumed=Math.max(...parts.map(p=>p.end));this.parts=this.parts.filter(p=>p.end>this.consumed);
  return parts.map(p=>p.text).join('').trim().slice(0,2000);
 }
}
