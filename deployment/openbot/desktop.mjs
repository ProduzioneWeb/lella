// Narrow private adapter: never accepts shell commands, arbitrary refs or secret text.
export function selectRequest(input){
 if(input?.action!=='select'||!/^lella-select-[a-f0-9]{32}$/.test(input.marker)||typeof input.value!=='string'||!input.value||input.value.length>1000)throw Error('Invalid desktop selection');
 return input;
}
export function matchingRef(snapshot,marker){
 const matches=[];
 function visit(node){if(!node||typeof node!=='object')return;if(node.name===marker&&['combobox','combo_box','combo box','ComboBox'].includes(node.role)&&typeof node.ref_id==='string')matches.push(node.ref_id);for(const child of node.children||[])visit(child);}
 visit(snapshot?.data?.tree);
 if(snapshot?.ok!==true||snapshot.data.complete!==true||matches.length!==1||!/^@[a-zA-Z0-9]+:e\d+$/.test(matches[0]))throw Error('Desktop control unavailable or ambiguous');
 return matches[0];
}
async function command(args){
 const child=Bun.spawn(['agent-desktop',...args],{stdout:'pipe',stderr:'ignore'});
 const timer=setTimeout(()=>child.kill(),12000);
 try{const raw=await new Response(child.stdout).text();if(raw.length>2_000_000)throw Error();const result=JSON.parse(raw);if(await child.exited!==0||!result.ok)throw Error();return result;}finally{clearTimeout(timer);}
}
let pending=Promise.resolve();
export async function desktopOperation(input){
 const work=pending.catch(()=>{}).then(async()=>{
  if(input?.action==='status'){const result=await command(['status']);return {available:result.data?.permissions?.accessibility?.state==='granted'};}
  const {marker,value}=selectRequest(input);
  const snapshot=await command(['snapshot','--app','chrome','-i']);
  const ref=matchingRef(snapshot,marker);
  await command(['select',ref,value]);
  return {selected:true}; // The caller must verify the actual DOM value.
 });pending=work;return work;
}
