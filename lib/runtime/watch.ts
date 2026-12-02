import {randomBytes,randomInt,createHash} from 'node:crypto';
import {getSecure,putSecure,removeSecure} from '../agent/secure-store';
type Device={id:string;owner:string;created:number;expires:number};
const hash=(token:string)=>createHash('sha256').update(token).digest('hex');
let attempts={count:0,until:0};
export function createWatchPairing(owner:string){const code=String(randomInt(10000000,100000000));putSecure('watch-pair',code,{owner,expires:Date.now()+120000});return {code,expires:Date.now()+120000};}
export function pairWatch(code:string){if(attempts.until<Date.now())attempts={count:0,until:Date.now()+60000};if(attempts.count++>=20)throw Error('Troppi tentativi. Riprova tra un minuto.');if(!/^\d{8}$/.test(code))throw Error('Codice non valido.');const pairing=getSecure<{owner:string;expires:number}>('watch-pair',code);if(!pairing||pairing.expires<Date.now())throw Error('Codice scaduto o non valido.');removeSecure('watch-pair',code);const token=randomBytes(32).toString('hex'),device:Device={id:hash(token),owner:pairing.owner,created:Date.now(),expires:Date.now()+30*86400000};putSecure('watch-device',device.id,device);const previous=watchDevices(pairing.owner);for(const expired of previous.slice(0,Math.max(0,previous.length-4)))removeSecure('watch-device',expired.id);putSecure(pairing.owner,'watch-devices',[...previous.slice(-4),device]);return {token};}
export function watchOwner(token:string){if(!/^[a-f0-9]{64}$/.test(token))throw Error('Collega di nuovo Apple Watch.');const device=getSecure<Device>('watch-device',hash(token));if(!device||device.expires<Date.now())throw Error('Collega di nuovo Apple Watch.');return device.owner;}
export function watchDevices(owner:string){return getSecure<Device[]>(owner,'watch-devices')||[];}
export function revokeWatch(owner:string){for(const device of watchDevices(owner))removeSecure('watch-device',device.id);putSecure(owner,'watch-devices',[]);}
