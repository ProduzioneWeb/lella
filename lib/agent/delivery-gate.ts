/** Failed, unused research leads must not veto a reply grounded in other retrieved pages. */
export function deliveryNeedsFetchFallback(raw:unknown,failures:Map<string,number>,retrieved:Set<string>){
 const response=raw as {sends?:{type?:string}[];notes?:{facts?:{sources?:string[]}[]}}|null;
 if(response?.sends?.length&&response.sends.every(s=>s.type==='question'))return undefined;
 const cited=response?.notes?.facts?.flatMap(f=>Array.isArray(f.sources)?f.sources:[])||[];
 const pending=[...failures].filter(([url,n])=>n>0&&!retrieved.has(url));
 if(!pending.length)return undefined;
 // Grounding validates every cited source separately; only retry failed sources actually used.
 if(cited.length)return pending.find(([url])=>cited.includes(url));
 return retrieved.size===0?pending[0]:undefined;
}
export function asksForInput(raw:unknown){const sends=(raw as {sends?:{type?:string}[]}|null)?.sends;return !!sends?.length&&sends.every(s=>s.type==='question');}

/** A request for screenshots/manual navigation is not an essential missing preference. */
export function unattemptedBrowserHandoff(raw:unknown,attempted:boolean){
 if(attempted)return false;
 const text=((raw as {sends?:{text?:string}[]}|null)?.sends||[]).map(s=>s.text||'').join(' ').replace(/[’‘]/g,"'");
 return /(?:screenshot|schermata|schermate)|(?:non posso|non riesco|non ho accesso|non ho una sessione|cannot|can't|unable to|no access|do not have access|don't have access).{0,70}(?:session|riprend|browser|navig)|(?:apri|cerca|seleziona|scegli).{0,30}(?:tu|manualmente|sul sito)/i.test(text);
}
