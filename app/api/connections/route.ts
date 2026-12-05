import {withStore} from '../../../lib/runtime/request-store';
import {requestWorkspace} from '../../../lib/runtime/workspace';
import {NextRequest,NextResponse} from 'next/server';
import {localOwner,limitedBody} from '../../../lib/runtime/access';
import {beginGoogleConnection,connectionStatus,disconnectGoogle} from '../../../lib/integrations/google-account';
const json=(v:unknown,status=200)=>NextResponse.json(v,{status,headers:{'Cache-Control':'no-store'}});
async function GET_handler(r:NextRequest){try{return json({connections:connectionStatus(localOwner(r))});}catch{return json({error:'Sessione richiesta.'},401);}}
async function POST_handler(r:NextRequest){let owner;try{owner=localOwner(r);}catch{return json({error:'Sessione richiesta.'},401);}try{const body=await limitedBody(r);if(!['gmail','calendar'].includes(String(body.service)))throw Error('Servizio non valido.');const service=body.service as 'gmail'|'calendar';if(body.action==='disconnect'){await disconnectGoogle(owner,service);return json({ok:true});}if(body.action!=='connect')throw Error('Azione non valida.');const flow=beginGoogleConnection(owner,service,r.headers.get('origin')!);const result=json({url:flow.url});result.cookies.set('lella-oauth',flow.state,{httpOnly:true,secure:r.headers.get('origin')?.startsWith('https:'),sameSite:'lax',path:'/api/connections/callback',maxAge:600});result.cookies.set('lella-oauth-workspace',requestWorkspace(r),{httpOnly:true,secure:r.headers.get('origin')?.startsWith('https:'),sameSite:'lax',path:'/api/connections/callback',maxAge:600});return result;}catch(error){return json({error:error instanceof Error?error.message:'Collegamento non riuscito.'},400);}}
export const GET=withStore(GET_handler);
export const POST=withStore(POST_handler);
