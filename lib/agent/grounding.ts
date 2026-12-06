import type {Notes,PublicReply,Card} from './responses';
import type {Preparation,TurnMessage} from './reasoning';
export function checkGrounding(reply:PublicReply,notes:Notes,retrieved:Set<string>,turn:TurnMessage[],dateUsed:boolean,preparation:Preparation){
 const asks=reply.sends.every(s=>s.type==='question');
 if(!asks&&turn.some(m=>/\b(tomorrow|today|next\s+(monday|tuesday|wednesday|thursday|friday|saturday|sunday)|domani|oggi|prossimo|prossima)\b/i.test(m.content))&&!dateUsed)throw Error('Use date_time to resolve the relative date before answering');
 const userText=turn.map(m=>m.content).join(' ');
 for(const card of reply.sends.flatMap(s=>s.cards)){if(card.type==='table'||card.type==='products')for(const row of card.rows){if(!retrieved.has(row.link.url)&&!row.cells.every(cell=>userText.includes(cell)))throw Error('Fetch each comparison item page before presenting actionable facts');}
 if(card.type==='discovery'||card.type==='schedule'){for(const item of card.items)if(!retrieved.has(item.link.url))throw Error('Retrieve each result source before presenting its details');}
 if(card.type==='facts'&&!retrieved.has(card.source.url))throw Error('Retrieve the facts source before presenting its values');
 if(card.type==='order'&&!notes.facts.some(f=>f.sources.some(url=>retrieved.has(url))))throw Error('An order summary requires retrieved merchant evidence');}
 for(const fact of notes.facts){for(const url of fact.sources)if(!retrieved.has(url))throw Error('Fetch the actual source page before using its claims; search snippets are leads only. Call fetch_page on '+[...new Set(notes.facts.flatMap(f=>f.sources).filter(u=>!retrieved.has(u)))].slice(0,3).join(' , ')+', or remove those facts and sources and say plainly that the detail is not verified.');}
 if(preparation.conflicts.length&&!asks){const text=reply.sends.map(s=>s.text).join(' ').toLowerCase();if(!/segu|ultim|invece|correz|follow|latest|instead|updated/.test(text))throw Error('Briefly state which later conflicting instruction you followed');}
 if(!asks&&preparation.missing.length)throw Error('Material missing preferences remain. Ask before producing a preference-dependent result');
}

export function numericCell(text:string){
 const match=text.match(/[-+]?\d[\d.,]*/);if(!match)throw Error('Numeric comparison field is missing');let value=match[0];
 if(value.includes(',')&&value.includes('.')){const decimal=value.lastIndexOf(',')>value.lastIndexOf('.')?',':'.';value=value.replace(decimal===','?/\./g:/,/g,'').replace(',','.');}
 else if(/[.,]\d{3}$/.test(value))value=value.replace(/[.,]/g,'');else value=value.replace(',','.');
 const number=Number(value);if(!Number.isFinite(number))throw Error('Ambiguous numeric comparison');return number;
}
export function checkFilters(reply:PublicReply,preparation:Preparation,notes:Notes){
 if(reply.sends.every(s=>s.type==='question'))return;
 const tables=reply.sends.flatMap(s=>s.cards).filter((c):c is Extract<Card,{type:'table'|'products'}>=>c.type==='table'||c.type==='products');
 for(const filter of preparation.filters||[]){
 if(filter.op==='count'){const collections=reply.sends.flatMap(s=>s.cards).filter(c=>c.type==='discovery'||c.type==='schedule');const count=tables.reduce((n,t)=>n+t.rows.length,0)+collections.reduce((n,c)=>n+('items' in c?c.items.length:0),0);if(!tables.length&&!collections.length)continue;if(count>Number(filter.value))throw Error('More results than the user requested');if(count<Number(filter.value)&&!notes.caveats.length)throw Error('Disclose unavailable results instead of silently changing the requested count');continue;}
 if(!tables.length&&reply.sends.some(s=>s.cards.some(c=>['discovery','schedule','facts'].includes(c.type))))throw Error('Use table/products to verify hard-filter comparisons');
 for(const table of tables){const column=table.columns.findIndex(c=>c.toLowerCase()===filter.field.toLowerCase());if(column<0)throw Error('Include the hard-filter field as a comparison column');for(const row of table.rows){const cell=row.cells[column];if(filter.op==='equals'?cell.toLowerCase()!==String(filter.value).toLowerCase():filter.op==='max'?numericCell(cell)>Number(filter.value):numericCell(cell)<Number(filter.value))throw Error('A result violates the user hard filter: '+filter.quote);}}
 }
}

/** Disclaimers must not launder unsourced fees or turnaround estimates after research failed. */
export function checkActionableEvidence(reply:PublicReply,notes:Notes,retrieved:Set<string>,researchAttempted:boolean){
 if(!researchAttempted)return;
 const text=reply.sends.filter(s=>s.type!=='question').map(s=>s.text+' '+s.cards.filter(c=>c.type==='summary').map(c=>c.markdown).join(' ')).join(' ');
 const claims=text.match(/(?:[€$£]\s*\d+(?:[.,]\d+)?|\d+(?:[.,]\d+)?\s*(?:euro|dollari|giorni? lavorativ[io]|business days?))/gi)||[];
 for(const claim of claims){const number=claim.match(/\d+(?:[.,]\d+)?/)?.[0];if(!notes.facts.some(f=>f.fact.includes(number||claim)&&f.sources.some(url=>retrieved.has(url))))throw Error('Do not provide an unverified fee or delivery estimate, even with a disclaimer. Fetch an authoritative source using another approach; after two failed fetches use the permitted browser fallback. If still blocked, omit the estimates and provide only a verified destination or a clear blocker.');}
}
