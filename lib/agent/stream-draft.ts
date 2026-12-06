/**
 * Live preview of the reply while the model is still writing it. The deliver_response tool arrives as partial JSON;
 * this pulls the first bubble's text out of the partial string. The preview is display-only: the validated reply
 * from the same call always replaces it, and a rejected delivery clears it.
 */
export function extractBubbleText(partial:string):string{
 const sends=partial.search(/"sends"\s*:/);
 if(sends<0)return '';
 const rest=partial.slice(sends);
 const key=/"text"\s*:\s*"/.exec(rest);
 if(!key)return '';
 let out='';
 for(let i=key.index+key[0].length;i<rest.length;i++){
  const c=rest[i];
  if(c==='"')break;
  if(c!=='\\'){out+=c;continue;}
  const n=rest[i+1];
  if(n===undefined)break;
  if(n==='u'){const hex=rest.slice(i+2,i+6);if(hex.length<4)break;const code=parseInt(hex,16);out+=Number.isFinite(code)?String.fromCharCode(code):'';i+=5;continue;}
  out+=n==='n'||n==='r'||n==='t'?' ':n;
  i++;
 }
 return out;
}
/** Search query of a streamed web_search call, once its closing quote has arrived. */
export function extractQuery(partial:string):string{
 const m=/"query"\s*:\s*"((?:[^"\\]|\\.)*)"/.exec(partial);
 if(!m)return '';
 try{return JSON.parse('"'+m[1]+'"');}catch{return m[1];}
}
/** Host name of a streamed fetch_page url, once complete. */
export function extractHost(partial:string):string{
 const m=/"url"\s*:\s*"((?:[^"\\]|\\.)*)"/.exec(partial);
 if(!m)return '';
 try{return new URL(m[1]).hostname.replace(/^www\./,'');}catch{return '';}
}
