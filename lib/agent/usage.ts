import {appendFileSync,mkdirSync} from 'node:fs';
import path from 'node:path';
export type UsageContext={kind:'chat'|'browser'|'router';taskId:string};
const count=(value:unknown)=>typeof value==='number'&&Number.isFinite(value)&&value>=0?value:0;
/** Numeric billing metadata only: never prompts, URLs, screenshots, secrets or response text. */
export function recordUsage(model:string,usage:Record<string,unknown>|undefined,context?:UsageContext){
 const record={time:new Date().toISOString(),model,kind:context?.kind||'unknown',taskId:context?.taskId||null,reported:Boolean(usage),inputTokens:count(usage?.input_tokens),outputTokens:count(usage?.output_tokens),cacheWriteTokens:count(usage?.cache_creation_input_tokens),cacheReadTokens:count(usage?.cache_read_input_tokens??(usage?.input_tokens_details as {cached_tokens?:number}|undefined)?.cached_tokens)};
 console.info('Lella usage',JSON.stringify(record));
 if(!process.env.VERCEL)try{const directory=path.join(process.cwd(),'.local','llm-usage');mkdirSync(directory,{recursive:true,mode:0o700});appendFileSync(path.join(directory,record.time.slice(0,10)+'.jsonl'),JSON.stringify(record)+'\n',{mode:0o600});}catch{console.warn('Lella usage: local usage log unavailable');}
 return record;
}
