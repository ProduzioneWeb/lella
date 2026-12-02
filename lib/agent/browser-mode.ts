/** Some portals fail in headless Chrome. Use standard visible Chrome, not fingerprint spoofing. */
export function localBrowserHeadless(site:string|undefined,mode=process.env.LELLA_LOCAL_BROWSER_MODE||'auto'){
 if(!['auto','headed','headless'].includes(mode))throw Error('LELLA_LOCAL_BROWSER_MODE must be auto, headed or headless');
 if(mode==='headed')return false;if(mode==='headless')return true;
 const host=(site||'').toLowerCase();return !['inps.it','justeat.it'].some(domain=>host===domain||host.endsWith('.'+domain));
}
