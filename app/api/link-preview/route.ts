import {withStore} from '../../../lib/runtime/request-store';
import {NextRequest,NextResponse} from 'next/server';
import {localOwner} from '../../../lib/runtime/access';
import {readLinkPreview} from '../../../lib/link-preview';
export const runtime='nodejs';
// Per-owner, short-lived metadata only; no site cookies or page bodies retained.
const cache=new Map<string,{expires:number;promise:Promise<{image?:string}>}>();
async function GET_handler(request:NextRequest){
 let owner:string;try{owner=localOwner(request);}catch{return NextResponse.json({}, {status:401});}
 const value=request.nextUrl.searchParams.get('url')||'';if(!value||value.length>2048)return NextResponse.json({}, {status:400});
 const key=owner+'|'+value;let entry=cache.get(key);
 if(!entry||entry.expires<Date.now()){if(cache.size>=100)cache.delete(cache.keys().next().value!);entry={expires:Date.now()+300000,promise:readLinkPreview(value).catch(()=>({}))};cache.set(key,entry);}
 return NextResponse.json(await entry.promise,{headers:{'Cache-Control':'private, no-store'}});
}
export const GET=withStore(GET_handler);
