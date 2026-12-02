/** Preserve validated user quotes across a continuation. Conflicts remain visible,
 * rather than silently treating an old answer as a new authorization. */
export function mergeTaskContext(previous:Record<string,unknown>,incoming:Record<string,unknown>){
 const result={...previous,...incoming};
 for(const key of ['known','rules']){
  if(incoming[key]!==undefined&&!Array.isArray(incoming[key]))continue;
  result[key]=[...new Set([...(Array.isArray(previous[key])?previous[key]:[]),...(Array.isArray(incoming[key])?incoming[key]:[])])];
 }
 return result;
}
