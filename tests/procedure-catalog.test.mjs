import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {moduleLoader} from './server-module-loader.mjs';
const {validateProcedureRecords,procedureKnowledgeAdapter}=moduleLoader()('lib/integrations/procedure-knowledge.ts');
test('INPS public inventory reconciles unique official service records',()=>{
 const rows=validateProcedureRecords(JSON.parse(fs.readFileSync('data/procedures/inps.json','utf8')));
 const coverage=JSON.parse(fs.readFileSync('data/procedures/coverage.json','utf8'));
 assert.equal(rows.length,coverage.catalogs[0].expected);
 assert.equal(new Set(rows.map(r=>r.sourceUrl)).size,rows.length);
 assert.ok(rows.every(r=>new URL(r.sourceUrl).hostname==='www.inps.it'));
 assert.equal(coverage.exhaustive,false);
 assert.equal(coverage.catalogs[0].executionVerified,0);
});
test('runtime knowledge adapter retrieves bundled services without manual import',async()=>{
 const result=await procedureKnowledgeAdapter.execute({query:'NASpI'});
 assert.ok(result.records.length>0);
 assert.ok(result.records.every(r=>r.description.includes('not yet reviewed')));
});
test('natural language requests retrieve relevant Poste and SPID sources',async()=>{
 for(const query of ['vorrei recuperare il mio account PosteID','aiutami con SPID','permesso di soggiorno']){
  const result=await procedureKnowledgeAdapter.execute({query});
  assert.ok(result.records.length>0,query);
  assert.ok(result.records.length<=6);
 }
 const {searchProcedureKnowledge}=moduleLoader()('lib/integrations/procedure-knowledge.ts');
 assert.equal((await searchProcedureKnowledge('write a funny poem')).records.length,0);
});
