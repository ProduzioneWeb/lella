import {withStore,rateLimit} from '../../../lib/runtime/request-store';
import {NextRequest,NextResponse} from 'next/server';
import {createClient} from '@supabase/supabase-js';
import {allowedOrigin,authRequired,createAppSession,readAppSession,revokeAppSession} from '../../../lib/runtime/auth';
import {limitedBody} from '../../../lib/runtime/access';
const json=(value:unknown,status=200)=>NextResponse.json(value,{status,headers:{'Cache-Control':'no-store'}});
const EMAIL=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const supabaseAuth=()=>createClient(process.env.SUPABASE_URL!,process.env.SUPABASE_ANON_KEY!,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,flowType:'implicit'}}).auth;
/** Client IP from the hosting proxy (Vercel overwrites x-vercel-forwarded-for / x-real-ip). */
const clientIp=(request:NextRequest)=>(request.headers.get('x-vercel-forwarded-for')||request.headers.get('x-real-ip')||'local').split(',')[0].trim().slice(0,64);
const redirectTo=()=>(process.env.LELLA_PUBLIC_ORIGIN||'http://127.0.0.1:3000')+'/app/accedi';
function signedIn(userId:string,email:string){const {token}=createAppSession(userId,email);const response=json({ok:true});response.cookies.set('lella-browser',token,{httpOnly:true,secure:authRequired(),sameSite:'strict',path:'/',maxAge:7*86400});return response;}
async function GET_handler(request:NextRequest){const session=readAppSession(request.cookies.get('lella-browser')?.value);return json({required:authRequired(),authenticated:!!session,email:session?.email,configured:!!(process.env.SUPABASE_URL&&process.env.SUPABASE_ANON_KEY)});}
async function POST_handler(request:NextRequest){if(!allowedOrigin(request.headers.get('origin'),request.headers.get('host')))return json({error:'Origine non valida.'},403);try{
 const data=await limitedBody(request,8192);const action=String(data.action);
 if(action==='logout'){revokeAppSession(request.cookies.get('lella-browser')?.value||'');const response=json({ok:true});response.cookies.set('lella-browser','',{httpOnly:true,secure:authRequired(),sameSite:'strict',path:'/',maxAge:0});return response;}
 if(!['login','signup','magic','otp','token'].includes(action))return json({error:'Azione non valida.'},400);
 if(!process.env.SUPABASE_URL||!process.env.SUPABASE_ANON_KEY)return json({error:'Accesso account non ancora configurato sul server.'},503);
 if(!(await rateLimit('auth-ip:'+clientIp(request),30,600)))return json({error:'Troppi tentativi. Riprova tra dieci minuti.'},429);
 const auth=supabaseAuth();
 if(action==='token'){
  // Magic-link / confirmation redirect: verify the provider token, never trust client-supplied IDs.
  const accessToken=String(data.accessToken||'');if(!accessToken||accessToken.length>4096)return json({error:'Link non valido o scaduto.'},400);
  const verified=await auth.getUser(accessToken);if(verified.error||!verified.data.user?.email)return json({error:'Link non valido o scaduto. Richiedine uno nuovo.'},401);
  return signedIn(verified.data.user.id,verified.data.user.email);
 }
 const email=String(data.email||'').trim().toLowerCase();if(!EMAIL.test(email)||email.length>254)return json({error:'Inserisci una email valida.'},400);
 if(!(await rateLimit('auth-email:'+email,10,600)))return json({error:'Troppi tentativi. Riprova tra dieci minuti.'},429);
 if(action==='magic'){
  const result=await auth.signInWithOtp({email,options:{shouldCreateUser:true,emailRedirectTo:redirectTo()}});
  if(result.error)return json({error:result.error.status===429?'Troppe email inviate. Riprova più tardi.':'Invio del link non riuscito. Riprova più tardi.'},result.error.status===429?429:502);
  return json({sent:true});
 }
 if(action==='otp'){
  const code=String(data.code||'').replace(/\s/g,'');if(!/^\d{6,10}$/.test(code))return json({error:'Inserisci il codice ricevuto via email.'},400);
  const result=await auth.verifyOtp({email,token:code,type:'email'});
  if(result.error||!result.data.session)return json({error:'Codice non valido o scaduto.'},401);
  const verified=await auth.getUser(result.data.session.access_token);if(verified.error||!verified.data.user)return json({error:'Identità non verificata.'},401);
  return signedIn(verified.data.user.id,verified.data.user.email||email);
 }
 const password=String(data.password||'');if(password.length<8||password.length>256)return json({error:'Inserisci una email valida e una password di almeno 8 caratteri.'},400);
 const result=action==='signup'?await auth.signUp({email,password,options:{emailRedirectTo:redirectTo()}}):await auth.signInWithPassword({email,password});
 if(result.error)return json({error:action==='signup'?'Registrazione non riuscita. Verifica i dati o prova ad accedere.':'Accesso non riuscito. Verifica email, password e conferma email.'},401);
 if(!result.data.session)return json({confirmationRequired:true});
 // Verify the identity with the provider, never trust a client-supplied user ID.
 const verified=await auth.getUser(result.data.session.access_token);if(verified.error||!verified.data.user)return json({error:'Identità non verificata.'},401);
 return signedIn(verified.data.user.id,verified.data.user.email||email);
 }catch{return json({error:'Richiesta non valida.'},400);}}
export const GET=withStore(GET_handler);
export const POST=withStore(POST_handler);
