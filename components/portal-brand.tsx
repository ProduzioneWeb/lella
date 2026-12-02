/** Scalable portal mark; original reference artwork is retained for illustrations. */
export function PortalMark({className=''}:{className?:string}){return <span className={`portal-mark ${className}`} aria-hidden="true"><img src="/images/portal/mark-dimensional-v2.svg" alt=""/></span>;}
export function PortalArtwork({large=false}:{large?:boolean}){return <div className={large?'portal-art portal-art-large':'portal-art'} aria-hidden="true"><img src={large?'/images/portal/home-reference.png':'/images/portal/workspace-reference.png'} alt=""/></div>;}
