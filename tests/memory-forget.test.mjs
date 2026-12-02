import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {moduleLoader} from './server-module-loader.mjs';
const {MemoryStore,memoryDeletionRequested}=moduleLoader()('lib/agent/memory.ts');
test('forget persists, isolates owners and preserves unrelated preferences',()=>{
 const dir=mkdtempSync(join(tmpdir(),'lella-forget-'));
 try{
  const store=new MemoryStore(dir),scope={subject:'hotel',place:'',person:'',occasion:''};
  const save=quote=>store.save('owner',{kind:'preference',quote,sourceId:'user',scope},[{id:'user',content:quote}]);
  const first=save('Per hotel preferisco camere silenziose.'),second=save('Per hotel preferisco la colazione inclusa.');
  assert.equal(store.forget('other',first),false);assert.equal(store.list('owner').length,2);
  assert.equal(store.forget('owner',first),true);assert.equal(store.forget('owner',first),false);
  assert.deepEqual(new MemoryStore(dir).list('owner').map(m=>m.id),[second]);
  assert.throws(()=>store.forget('owner','../../other'));assert.equal(store.list('owner').length,1);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test('forget needs an explicit non-negated request and cannot run in background',()=>{
 for(const text of ['Dimentica la preferenza hotel','Forget my hotel preference'])assert.ok(memoryDeletionRequested(text));
 for(const text of ['Non dimenticare la preferenza','Do not forget it','What do you remember?'])assert.equal(memoryDeletionRequested(text),false);
 const {assertToolPolicy}=moduleLoader()('lib/agent/tool-policy.ts');
 assert.throws(()=>assertToolPolicy('forget_memory',true));assert.throws(()=>assertToolPolicy('list_memories',true));
});
