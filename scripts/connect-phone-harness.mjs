// Server administrator provisioning. Never pass grants or owner identifiers in chat.
import {readFile,stat} from 'node:fs/promises';
import {moduleLoader} from '../tests/server-module-loader.mjs';
const [ownerFile,grantFile]=process.argv.slice(2);
if(!ownerFile||!grantFile)throw Error('Usage: node scripts/connect-phone-harness.mjs <private-owner-file> <private-grant-json-file>');
for(const file of [ownerFile,grantFile])if((await stat(file)).mode&0o077)throw Error('Credential files must have mode 0600');
const load=moduleLoader();const {validateGrant}=load('lib/phone-harness/session.ts');const {putSecure}=load('lib/agent/secure-store.ts');
const owner=(await readFile(ownerFile,'utf8')).trim();if(!owner)throw Error('Owner required');
const grant=validateGrant(JSON.parse(await readFile(grantFile,'utf8')));
putSecure(owner,'phone-harness-grant',grant);console.log('Phone Harness control grant stored encrypted for this owner.');
