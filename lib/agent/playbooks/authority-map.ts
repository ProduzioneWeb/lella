/** Discovery coverage, not an assertion that every service or SOP has been indexed. */
export const authorityMap = [
 ['spid','SPID identity provider selection and lifecycle','https://www.spid.gov.it/cos-e-spid/come-scegliere-tra-gli-idp/','Italy; provider-specific recognition and recovery',/SPID|identit.{0,8}digital/i],
 ['poste','Poste accounts and digital services','https://www.poste.it/servizi-online-area-personale','Poste products; verify user eligibility',/poste|bancoposta|postepay/i],
 ['identity','Identity and travel documents','https://www.interno.gov.it/it/servizi/servizi-line','Italy',/passaport|passport|carta.{0,5}identit|\bCIE\b/i],
 ['registry','Civil registry, residence and certificates','https://www.anagrafenazionale.interno.it/','Italy',/anagraf|ANPR|residenz|residenc|certificat|stato civile|matrimonio|nascita|decesso/i],
 ['benefits','Pensions, benefits, contributions and employment insurance','https://www.inps.it/it/it/tutti-i-servizi.html','Italy',/INPS|ISEE|DSU|NASPI|pension|assegno|disoccup|contribut|conged|invalidit|bonus|benefit/i],
 ['municipality','Municipal services catalog','https://www.comune.milano.it/servizi','Milan only; verify competent municipality',/Milano|Milan\b|comun|TARI|IMU|scuol|nido|mensa|parchegg|sosta|edilizi|cimiter|matrimonio/i],
 ['region','Regional services catalog','https://www.regione.lombardia.it/','Lombardy only; verify competent region',/Lombard|sanitari|medico|doctor|pediatr|CUP|esenzion|disabil|alloggi|bollo|formazione/i],
 ['national-catalog','Italian Single Digital Gateway service catalog','https://servizisdg.gov.it/frontoffice/servizi?lang=ITA','Italy; catalog is not an exhaustive list of all administrations',/burocra|procedur|pubblic|amministrativ|govern|permesso|autorizz|patente|tax|tass|tribut|immigra|cittadin|concor|impresa|SUAP|SCIA|giustizia|ricorso|universit/i],
] as const;
export function loadAuthorityMap(task:string){
 const matches=authorityMap.filter(row=>row[4].test(task));
 if(!matches.length)return [];
 return [{id:'official-procedure-discovery',steps:[
  'Coverage is catalog-level discovery, not a fully researched SOP or tested execution. If no exact SOP exists, discover the exact procedure from the competent official catalog before acting; do not silently treat it as unsupported or claim it is mapped.',
  ...matches.map(([id,title,url,scope])=>`${id}: ${title}; scope: ${scope}; catalog: ${url}`),
  'For each exact procedure resolve and record: official title and service URL, competent authority and jurisdiction, applicant branch, eligibility, required inputs/documents, authentication, fees/deadlines, online versus physical steps, approval checkpoint, submission evidence and final-result evidence. Mark unavailable facts unknown; never infer them from this catalog.',
  'Reuse the current task and user facts. Read the current official service page and discover its actual application link. A catalog search or source link is not task completion. Recheck requirements and do not assume local services apply outside their jurisdiction.',
 ]}];
}
