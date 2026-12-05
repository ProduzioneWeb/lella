import {cookies} from 'next/headers';
import {redirect} from 'next/navigation';
import {authRequired,readAppSession} from '../../../lib/runtime/auth';
export const dynamic='force-dynamic';
/** Sign-in entry point. The /app layout renders the form; signed-in users go to the app. */
export default async function SignInPage(){if(!authRequired()||readAppSession((await cookies()).get('lella-browser')?.value))redirect('/app');return null;}
