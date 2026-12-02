import {NextRequest,NextResponse} from 'next/server';
import {createClient} from '@supabase/supabase-js';
import {allowedOrigin,authRequired,createAppSession,readAppSession,revokeAppSession} from '../../../lib/runtime/auth';
import {limitedBody} from '../../../lib/runtime/access';
const json=(value:unknown,status=200)=>NextResponse.json(value,{status,headers:{'Cache-Control':'no-store'}});
const attempts=new Map<string,{count:number;until:number}>();
export async function GET(request:NextRequest){const session=readAppSession(request.cookies.get('lella-browser')?.value);return json({required:authRequired(),authenticated:!!session,email:session?.email,configured:!!(process.env.SUPABASE_URL&&process.env.SUPABASE_ANON_KEY)});}
export async function POST(request:NextRequest){if(!allowedOrigin(request.headers.get('origin'),request.headers.get('host')))return json({error:'Origine non valida.'},403);try{
 const data=await limitedBody(request,4096);if(data.action==='logout'){revokeAppSession(request.cookies.get('lella-browser')?.value||'');const response=json({ok:true});response.cookies.set('lella-browser','',{httpOnly:true,secure:authRequired(),sameSite:'strict',path:'/',maxAge:0});return response;}
 if(!['login','signup'].includes(String(data.action)))return json({error:'Azione non valida.'},400);
 if(!process.env.SUPABASE_URL||!process.env.SUPABASE_ANON_KEY)return json({error:'Accesso account non ancora configurato sul server.'},503);
 const email=String(data.email||'').trim().toLowerCase(),password=String(data.password||'');if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254||password.length<8||password.length>256)return json({error:'Inserisci una email valida e una password di almeno 8 caratteri.'},400);
 for(const [key,value]of attempts)if(value.until<Date.now())attempts.delete(key);const bucket=attempts.get(email)||{count:0,until:Date.now()+600000};if(bucket.count++>=10||attempts.size>1000)return json({error:'Troppi tentativi. Riprova tra dieci minuti.'},429);attempts.set(email,bucket);
 const auth=createClient(process.env.SUPABASE_URL,process.env.SUPABASE_ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false}}).auth;
 const result=data.action==='signup'?await auth.signUp({email,password}):await auth.signInWithPassword({email,password});
 if(result.error)return json({error:data.action==='signup'?'Registrazione non riuscita. Verifica i dati o prova ad accedere.':'Accesso non riuscito. Verifica email, password e conferma email.'},401);
 if(!result.data.session)return json({confirmationRequired:true});
 // Verify the identity with the provider, never trust a client-supplied user ID.
 const verified=await auth.getUser(result.data.session.access_token);if(verified.error||!verified.data.user)return json({error:'Identità non verificata.'},401);
 const {token}=createAppSession(verified.data.user.id,verified.data.user.email||email);attempts.delete(email);const response=json({ok:true});response.cookies.set('lella-browser',token,{httpOnly:true,secure:authRequired(),sameSite:'strict',path:'/',maxAge:7*86400});return response;
 }catch{return json({error:'Richiesta non valida.'},400);}}
