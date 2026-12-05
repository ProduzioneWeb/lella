import {cookies} from 'next/headers';
import {AppWorkspace} from '../../components/app-workspace';
import {AccountAccess,AccountLogout} from '../../components/account-access';
import {authRequired,readAppSession} from '../../lib/runtime/auth';
import './workspace.css';
import './workspace-reference.css';
import '@fontsource-variable/sora';
import '@fontsource-variable/inter';
import './workspace-portal.css';
import './workspace-calm.css';
import './result-cards.css';
import './browser-session.css';
import './workspace-approved.css';
import './browser-refinement.css';
import './controls.css';
export const dynamic='force-dynamic';
export const metadata={robots:{index:false,follow:false,nocache:true}};
export default async function AppLayout({children}:{children:React.ReactNode}){const session=authRequired()?readAppSession((await cookies()).get('lella-browser')?.value):null;if(authRequired()&&!session)return <AccountAccess/>;return <>{session&&<AccountLogout email={session.email}/>}<AppWorkspace/>{children}</>;}
