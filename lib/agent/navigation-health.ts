/** Only explicit document errors qualify; ordinary pages can mention errors in help text. */
export function navigationFailure(page:{url:string;title?:string;heading?:string|null;httpStatus?:number}){
 const unavailable=page.httpStatus!==undefined&&page.httpStatus>=400;
 const heading=/^(?:pagina (?:non disponibile|non trovata)|page not found|service unavailable|access denied|errore(?:\s+\d+)?|404(?:\s|$)|50[0234](?:\s|$)|(?:502\s+)?bad gateway|(?:504\s+)?gateway time[ -]?out)/i.test((page.heading||page.title||'').trim());
 if(!unavailable&&!heading)return null;
 return {kind:'service_unavailable' as const,httpStatus:page.httpStatus,url:page.url,recovery:'search_alternative' as const,instruction:'The service returned an error document, not an authentication challenge. If this began at a deep link, use a verified official homepage once and navigate its visible menus/search in the same session. Otherwise search for a different official service entry point; do not retry the same URL or ask the user to log in to this error page. Preserve the original goal and resume with the returned task_id plus the newly verified start_url. If no working entry exists, report this concrete service failure without claiming completion.'};
}
