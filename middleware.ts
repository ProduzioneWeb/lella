import {NextResponse,type NextRequest} from 'next/server';
/**
 * Public deployments: unauthenticated visits to the app go to the sign-in page.
 * This is only a routing convenience; every page and API route verifies the
 * sealed session server-side.
 */
export function middleware(request:NextRequest){
 const response=(()=>{
  if(!(process.env.LELLA_AUTH_REQUIRED==='true'||process.env.LELLA_PUBLIC_ORIGIN))return NextResponse.next();
  const path=request.nextUrl.pathname;if(path==='/app/accedi'||path.startsWith('/app/accedi/'))return NextResponse.next();
  const cookie=request.cookies.get('lella-browser')?.value||'';
  const looksSigned=process.env.LELLA_STORAGE==='supabase'?cookie.startsWith('v1.'):/^[a-f0-9]{64}$/.test(cookie);
  if(looksSigned)return NextResponse.next();
  const url=request.nextUrl.clone();url.pathname='/app/accedi';url.search='';return NextResponse.redirect(url);
 })();
 response.headers.set('X-Robots-Tag','noindex, nofollow');
 return response;
}
export const config={matcher:['/app','/app/:path*']};
