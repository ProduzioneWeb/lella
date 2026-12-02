import {access} from 'node:fs/promises';
import {constants} from 'node:fs';
import {isAbsolute} from 'node:path';
// Configuration inspection only: does not print credentials or call any provider.
const binary=process.env.LELLA_OPENHUMAN_BINARY;
const checks={binaryConfigured:Boolean(binary&&isAbsolute(binary)),modelConfigured:Boolean(process.env.LELLA_OPENHUMAN_MODEL),keyConfigured:Boolean(process.env.OPENAI_API_KEY),executable:false};
if(checks.binaryConfigured)try{await access(binary,constants.X_OK);checks.executable=true;}catch{}
console.log(JSON.stringify(checks,null,2));
if(!Object.values(checks).every(Boolean))process.exitCode=1;
