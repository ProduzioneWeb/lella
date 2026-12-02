import {existsSync,readdirSync,readFileSync} from 'node:fs';import path from 'node:path';
const directory=path.resolve('.local/llm-usage'),date=process.argv[2];
if(date&&!/^\d{4}-\d{2}-\d{2}$/.test(date))throw Error('Use YYYY-MM-DD');
const totals=new Map();
for(const file of existsSync(directory)?readdirSync(directory).filter(f=>/^\d{4}-\d{2}-\d{2}\.jsonl$/.test(f)&&(!date||f===date+'.jsonl')):[]){for(const line of readFileSync(path.join(directory,file),'utf8').trim().split('\n')){if(!line)continue;let r;try{r=JSON.parse(line);}catch{continue;}const key=[r.kind,r.taskId,r.model].join(' / ');const t=totals.get(key)||{task:key,calls:0,input:0,output:0,cacheWrite:0,cacheRead:0};t.calls++;t.input+=r.inputTokens||0;t.output+=r.outputTokens||0;t.cacheWrite+=r.cacheWriteTokens||0;t.cacheRead+=r.cacheReadTokens||0;totals.set(key,t);}}
if(totals.size)console.table([...totals.values()]);else console.log('No recorded usage yet. Usage is recorded after API calls; tests do not spend API credits.');
