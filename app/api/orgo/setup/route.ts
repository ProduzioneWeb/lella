import {withStore} from '../../../../lib/runtime/request-store';
import {NextRequest,NextResponse} from 'next/server';
import {randomBytes} from 'node:crypto';
import {localOwner} from '../../../../lib/runtime/access';
import {authRequired} from '../../../../lib/runtime/auth';
import {getSecure,putSecure,removeSecure} from '../../../../lib/agent/secure-store';
import {validateOrgoBinding,type OrgoBinding} from '../../../../lib/orgo/client';
export const runtime='nodejs';
function local(request:NextRequest){if(authRequired()||!['127.0.0.1','localhost'].includes(request.nextUrl.hostname))throw Error('Local setup only');return localOwner(request);}
async function GET_handler(request:NextRequest){
 try{
 const owner=local(request);const ticket=request.nextUrl.searchParams.get('ticket')||'';
 if(!/^[a-f0-9]{64}$/.test(ticket)||!getSecure<OrgoBinding>('orgo-provisioning',ticket))return new NextResponse('Setup unavailable',{status:404});
 const csrf=randomBytes(24).toString('hex');putSecure(owner,'orgo-setup-csrf',{csrf,ticket,expires:Date.now()+120000});
 return new NextResponse(`<!doctype html><html lang="it"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Collega Orgo a Lella</title><body><h1>Collega il computer Orgo a Lella</h1><p>Solo il computer già autorizzato, fino alla scadenza originale. Nessun nuovo noleggio.</p><form method="post"><input type="hidden" name="csrf" value="${csrf}"><button type="submit">Collega questo account Lella</button></form></body></html>`,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; form-action 'self'; frame-ancestors 'none'"}});
 }catch{return new NextResponse('Unauthorized',{status:401});}
}
async function POST_handler(request:NextRequest){
 try{
 const owner=local(request);if(Number(request.headers.get('content-length')||0)>1024)return new NextResponse('Too large',{status:413});
 const raw=await request.text();if(raw.length>1024)return new NextResponse('Too large',{status:413});
 const csrf=new URLSearchParams(raw).get('csrf');const saved=getSecure<{csrf:string;ticket:string;expires:number}>(owner,'orgo-setup-csrf');
 if(!saved||saved.expires<Date.now()||csrf!==saved.csrf)return new NextResponse('Expired setup',{status:403});
 const pending=getSecure<OrgoBinding>('orgo-provisioning',saved.ticket);if(!pending)return new NextResponse('Already used',{status:409});
 validateOrgoBinding(pending);putSecure(owner,'orgo-computer',pending);removeSecure('orgo-provisioning',saved.ticket);removeSecure(owner,'orgo-setup-csrf');
 return NextResponse.redirect(new URL('/app',request.url),303);
 }catch{return new NextResponse('Setup failed',{status:400});}
}
export const GET=withStore(GET_handler);
export const POST=withStore(POST_handler);
