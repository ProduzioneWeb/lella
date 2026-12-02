// Public catalog snapshot only: never fetch authenticated endpoints or execute services.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
const input=process.argv[2];
if(!input)throw Error('Usage: node scripts/index-inps-catalog.mjs public-catalog-response.json');
const payload=JSON.parse(await readFile(input,'utf8'));
const rows=Object.values(payload.mappaServiziXLettera||{}).flat();
const expected=Number(payload.totServizi);
if(!rows.length||rows.length!==expected)throw Error(`Incomplete catalog: ${rows.length}/${expected}`);
const base='https://www.inps.it';
const records=rows.map(row=>{
 const sourceUrl=new URL(String(row.approfondisciLink||'').replace('/content/inps-site',''),base);
 if(!row.titolo||sourceUrl.origin!==base||!sourceUrl.pathname.includes('dettaglio-scheda'))throw Error('Invalid service source');
 return {title:row.titolo,description:`INPS catalog entry. Requirements and execution not yet reviewed. ${String(row.jcrDescription||'').replace(/<[^>]*>/g,' ').slice(0,9000)}`,sourceUrl:sourceUrl.href,retrievedAt:new Date().toISOString()};
});
const unique=new Map(records.map(r=>[r.sourceUrl,r]));
if(unique.size!==expected)throw Error(`Duplicate sources: ${unique.size}/${expected}; manual reconciliation required`);
await mkdir('data/procedures',{recursive:true});
await writeFile('data/procedures/inps.json',JSON.stringify(records,null,2)+'\n');
await writeFile('data/procedures/coverage.json',JSON.stringify({scope:'Italian national services, Lombardy and Milan',exhaustive:false,catalogs:[{authority:'INPS',source:'https://www.inps.it/it/it/tutti-i-servizi.html',expected,indexed:unique.size,enumeration:'count-reconciled',requirementsReviewed:0,executionVerified:0},{authority:'Other national authorities',enumeration:'pending'},{authority:'Regione Lombardia and competent health authorities',enumeration:'pending'},{authority:'Comune di Milano',enumeration:'pending; direct catalog fetch returned HTTP 403'}]},null,2)+'\n');
console.log(`Indexed ${unique.size}/${expected} INPS service entries. No SOP or execution claims.`);
