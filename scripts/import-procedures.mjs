// Accept normalized, licensed Crawl4PA exports (or other reviewed public-source exports).
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {moduleLoader} from '../tests/server-module-loader.mjs';
const source=process.argv[2];if(!source)throw Error('Usage: node scripts/import-procedures.mjs normalized-export.json');
const {validateProcedureRecords}=moduleLoader()('lib/integrations/procedure-knowledge.ts');
const records=validateProcedureRecords(JSON.parse(await readFile(source,'utf8')));
await mkdir('.local/knowledge',{recursive:true});await writeFile('.local/knowledge/procedures.json',JSON.stringify(records),{mode:0o600});console.log(`Imported ${records.length} sourced procedure records`);
