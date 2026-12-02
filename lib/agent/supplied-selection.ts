/** Only recover an unambiguous option explicitly supplied by the user.
 * Do not use the worker goal, page text, or prior assistant claims as authority. */
export function suppliedSelection(controls:{id:string;tag?:string;options?:string[];selectedOption?:string}[],known:unknown){
 if(!Array.isArray(known))return null;
 const normalize=(s:string)=>s.normalize('NFKC').trim().toLocaleLowerCase('it').replace(/\s+/g,' ');
 const quotes=known.filter((q):q is string=>typeof q==='string').map(normalize);
 const matches=controls.filter(c=>c.tag==='SELECT').flatMap(c=>(c.options||[]).filter(option=>{
  const value=normalize(option);return value.length>=3&&quotes.some(q=>q===value||q.startsWith(value+' a ')||q.startsWith(value+' in '));
 }).map(value=>({element:c.id,value,selected:normalize(c.selectedOption||'')===normalize(value)})));
 const safe=matches.filter(m=>matches.filter(other=>other.element===m.element).length===1&&!m.selected);
 // Multiple independent known fields may be restored one at a time. Identical
 // options in multiple controls remain ambiguous.
 return safe.length&&new Set(safe.map(m=>normalize(m.value))).size===safe.length?{element:safe[0].element,value:safe[0].value}:null;
}
