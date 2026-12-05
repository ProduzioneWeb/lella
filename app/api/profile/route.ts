import {withStore} from '../../../lib/runtime/request-store';
import {NextRequest,NextResponse} from 'next/server';
import {localOwner,limitedBody} from '../../../lib/runtime/access';
import {readProfile,saveProfile,validateProfile} from '../../../lib/agent/profile';
async function GET_handler(r:NextRequest){try{return NextResponse.json({profile:readProfile(localOwner(r))},{headers:{'Cache-Control':'no-store'}});}catch{return NextResponse.json({error:'Sessione richiesta'},{status:403});}}
async function POST_handler(r:NextRequest){let owner;try{owner=localOwner(r);}catch{return NextResponse.json({error:'Sessione richiesta'},{status:403});}try{const data=await limitedBody(r,5000);if(data.consent!==true)throw Error('Conferma il salvataggio');saveProfile(owner,validateProfile(data.profile));return NextResponse.json({ok:true},{headers:{'Cache-Control':'no-store'}});}catch(error){return NextResponse.json({error:error instanceof Error?error.message:'Profilo non valido'},{status:400});}}
export const GET=withStore(GET_handler);
export const POST=withStore(POST_handler);
