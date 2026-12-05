import {withStore} from '../../../../lib/runtime/request-store';
import {NextRequest,NextResponse} from 'next/server';
import {randomBytes} from 'node:crypto';
import {allowedOrigin,authRequired,resolveOwner} from '../../../../lib/runtime/auth';
async function POST_handler(request:NextRequest){
 if(!allowedOrigin(request.headers.get('origin'),request.headers.get('host')))return NextResponse.json({error:'Origine non valida'},{status:403});
 const existing=request.cookies.get('lella-browser')?.value;
 if(authRequired()){try{resolveOwner(existing);return NextResponse.json({ok:true},{headers:{'Cache-Control':'no-store'}});}catch{return NextResponse.json({error:'Accedi a Lella per continuare.'},{status:401});}}
 const token=existing&&/^[a-f0-9]{64}$/.test(existing)?existing:randomBytes(32).toString('hex');
 return NextResponse.json({ok:true},{headers:{'Cache-Control':'no-store','Set-Cookie':`lella-browser=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=2592000`}});
}
export const POST=withStore(POST_handler);
