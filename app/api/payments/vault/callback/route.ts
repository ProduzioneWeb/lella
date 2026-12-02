import {NextRequest,NextResponse} from 'next/server';
import {limitedBody} from '../../../../../lib/runtime/access';
import {completeCardCapture,validVaultCallback} from '../../../../../lib/payments/vault';
export const runtime='nodejs';
const json=(value:unknown,status=200)=>NextResponse.json(value,{status,headers:{'Cache-Control':'no-store'}});
export async function POST(r:NextRequest){
 // Added/overwritten ONLY by the configured VGS inbound route, never the client.
 if(!validVaultCallback(r.headers.get('x-lella-vault-secret')))return json({error:'Unauthorized vault callback'},401);
 if(!r.headers.get('content-type')?.startsWith('application/json'))return json({error:'JSON required'},415);
 try{return json(completeCardCapture(await limitedBody(r,2048)));}catch{return json({error:'Card capture rejected; create a new capture or check the vault route.'},400);}
}
