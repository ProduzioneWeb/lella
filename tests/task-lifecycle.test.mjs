import test from 'node:test';
import assert from 'node:assert/strict';
import {moduleLoader} from './server-module-loader.mjs';
const {transitionTask,lifecycleForStatus,resultForStatus}=moduleLoader()('lib/agent/task-lifecycle.ts');
test('task preserves handoff and resumption history through verification',()=>{
 let state;
 for(const status of ['queued','running','awaiting_input','running','completed'])state=lifecycleForStatus(state,status);
 assert.deepEqual(state.events.map(e=>e.phase),['CREATED','PLANNING','RUNNING','WAITING_FOR_USER','RESUMING','RUNNING','VERIFYING','COMPLETED']);
 assert.throws(()=>transitionTask(state,'RUNNING'),/Invalid task transition/);
});
test('interruption remains unverified, cancellation cannot resume',()=>{
 let state=lifecycleForStatus(undefined,'running');state=lifecycleForStatus(state,'interrupted');state=lifecycleForStatus(state,'running');
 assert.equal(state.phase,'RUNNING');state=lifecycleForStatus(state,'interrupted',true);
 assert.equal(lifecycleForStatus(state,'running').phase,'CANCELLED');
 assert.equal(resultForStatus('interrupted','click'),'UNVERIFIED');
 assert.equal(resultForStatus('approval'),'NEEDS_USER_ACTION');
});
