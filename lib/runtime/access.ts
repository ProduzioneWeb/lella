import {scopedOwner} from './workspace';
import {NextRequest} from 'next/server';
import {allowedOrigin,authRequired,resolveOwner} from './auth';
export function localOwner(request:NextRequest){if(request.method!=='GET'&&!allowedOrigin(request.headers.get('origin'),request.headers.get('host')))throw Error('Origine non valida');if(!authRequired()&&!['localhost','127.0.0.1'].includes(request.nextUrl.hostname))throw Error('Accesso locale richiesto');return scopedOwner(resolveOwner(request.cookies.get('lella-browser')?.value),request);}
export async function limitedBody(request:Request,max=12000){if(Number(request.headers.get('content-length')||0)>max)throw Error('Richiesta troppo grande');const raw=await request.text();if(raw.length>max)throw Error('Richiesta troppo grande');return JSON.parse(raw) as Record<string,unknown>;}
