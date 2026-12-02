import {localOwner} from '../../../../../lib/runtime/access';
import {NextRequest,NextResponse} from 'next/server';
import {readArtifact} from '../../../../../lib/agent/artifacts';
export async function GET(request:NextRequest,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;let owner:string;try{owner=localOwner(request);}catch{return NextResponse.json({error:'Documento non disponibile.'},{status:404});}
 const a=owner?readArtifact(owner,id):undefined;
 if(!a)return NextResponse.json({error:'Documento non disponibile o scaduto.'},{status:404});
 const mime={txt:'text/plain',csv:'text/csv',json:'application/json',html:'text/html'}[a.format];
 return new Response(a.content,{headers:{'Content-Type':mime+'; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"sandbox; default-src 'none'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",'Content-Disposition':`${a.format==='html'?'inline':'attachment'}; filename="lella-${id.slice(0,8)}.${a.format}"`}});
}
