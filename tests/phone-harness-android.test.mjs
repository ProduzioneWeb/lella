import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
test('upstream Android bridge pins each ADB command and normalizes screen capture',()=>{
 const dir=mkdtempSync(join(tmpdir(),'lella-adb-fixture-'));
 try{
 writeFileSync(join(dir,'adb'),`#!/usr/bin/env python3
import sys,base64
a=sys.argv[1:]
if a[0]=='connect':
 assert a[1]=='device.phone-harness.com:5555'
 print('connected');sys.exit(0)
assert a[:2]==['-s','device.phone-harness.com:5555']
s=' '.join(a[2:])
if 'screencap' in s: sys.stdout.buffer.write(base64.b64decode('iVBORw0KGgo='))
elif 'wm size' in s: print('Physical size: 360x640')
elif 'unlock' in s: print('ok')
`,{mode:0o700});
 const r=spawnSync('python3',['scripts/phone-harness-android.py'],{input:JSON.stringify({link:{host:'device.phone-harness.com',port:5555,code:'fixture'},op:'screen.capture',kw:{}}),encoding:'utf8',env:{...process.env,PATH:dir+':'+process.env.PATH},timeout:10000});
 assert.equal(r.status,0,r.stderr);const data=JSON.parse(r.stdout);assert.equal(data.result.bounds.w,360);assert.equal(data.result.bounds.h,640);assert.equal(data.result.png_b64,'iVBORw0KGgo=');
 }finally{rmSync(dir,{recursive:true,force:true});}
});
