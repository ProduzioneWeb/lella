import {withStore} from '../../../lib/runtime/request-store';
import {scopedOwner} from '../../../lib/runtime/workspace';
import {NextRequest,NextResponse} from 'next/server';
import {allowedOrigin,resolveOwner} from '../../../lib/runtime/auth';
import {managedView,decideManagedOrigin,cancelManaged} from '../../../lib/managed/runtime';
export const runtime='nodejs';
async function GET_handler(request:NextRequest){try{const owner=scopedOwner(resolveOwner(request.cookies.get('lella-browser')?.value),request);return NextResponse.json(managedView(owner,request.nextUrl.searchParams.get('id')||''),{headers:{'Cache-Control':'no-store'}});}catch{return NextResponse.json({error:'Attività non disponibile.'},{status:404});}}
async function POST_handler(request:NextRequest){if(!allowedOrigin(request.headers.get('origin'),request.headers.get('host')))return NextResponse.json({error:'Origine non valida.'},{status:403});try{const owner=scopedOwner(resolveOwner(request.cookies.get('lella-browser')?.value),request),raw=await request.text();if(raw.length>2048)throw Error('Richiesta troppo grande.');const body=JSON.parse(raw);if(body.action==='cancel')await cancelManaged(owner,body.id);else if(body.action==='origin'&&['approve','deny'].includes(body.decision))await decideManagedOrigin(owner,body.id,body.requestId,body.decision);else throw Error('Azione non valida.');return NextResponse.json({ok:true},{headers:{'Cache-Control':'no-store'}});}catch(error){return NextResponse.json({error:error instanceof Error?error.message:'Richiesta non valida.'},{status:400});}}
export const GET=withStore(GET_handler);
export const POST=withStore(POST_handler);
