import {test} from 'node:test';
import assert from 'node:assert/strict';
import {selectRequest,matchingRef} from '../deployment/openbot/desktop.mjs';
const marker='lella-select-'+ 'a'.repeat(32);
test('desktop adapter rejects arbitrary commands and raw refs',()=>{
 for(const action of ['click','type','press','shell','clipboard-get'])assert.throws(()=>selectRequest({action,marker,value:'Milan'}));
 assert.throws(()=>selectRequest({action:'select',marker:'@e1',value:'Milan'}));
 assert.equal(selectRequest({action:'select',marker,value:'Milan'}).value,'Milan');
});
test('desktop selection requires exactly one qualified combobox in a complete snapshot',()=>{
 const node={name:marker,role:'combobox',ref_id:'@s123:e2'};
 const snapshot=children=>({ok:true,data:{complete:true,tree:{children}}});
 assert.equal(matchingRef(snapshot([node]),marker),'@s123:e2');
 for(const s of [snapshot([]),snapshot([node,node]),snapshot([{...node,role:'button'}]),snapshot([{...node,ref_id:'@e2'}]),{ok:true,data:{complete:false,tree:node}}])assert.throws(()=>matchingRef(s,marker));
});
