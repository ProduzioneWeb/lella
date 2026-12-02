import {moduleLoader} from '../tests/server-module-loader.mjs';
const {marketingCapabilities}=moduleLoader()('lib/marketing-capabilities.ts');
for(const item of marketingCapabilities)console.log(`${item.status.padEnd(15)} ${item.id}: ${item.remaining}`);
const ready=marketingCapabilities.every(item=>item.status==='production-verified');
console.log(ready?'READY: all advertised capabilities verified':'NOT READY: advertised capabilities still have unsupported or unverified boundaries.');
process.exitCode=ready?0:1;
