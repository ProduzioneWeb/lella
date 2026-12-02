const weekdays:Record<string,number>={sunday:0,monday:1,tuesday:2,wednesday:3,thursday:4,friday:5,saturday:6,domenica:0,lunedi:1,martedi:2,mercoledi:3,giovedi:4,venerdi:5,sabato:6};
function localDate(instant:Date,zone:string){const p=new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(instant);return ['year','month','day'].map(k=>p.find(x=>x.type===k)!.value).join('-');}
export function dateTime(input:Record<string,unknown>,now=new Date()){
 const zone=typeof input.timeZone==='string'?input.timeZone:'Europe/Rome';new Intl.DateTimeFormat('en',{timeZone:zone});
 if(input.operation==='from_local'){
 if(typeof input.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(input.date)||typeof input.time!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(input.time))throw Error('Provide an exact YYYY-MM-DD date and HH:mm time');
 const base=Date.parse(input.date+'T'+input.time+':00Z');if(!Number.isFinite(base)||new Date(base).toISOString().slice(0,10)!==input.date)throw Error('Invalid calendar date');
 const format=new Intl.DateTimeFormat('sv-SE',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
 const candidates:string[]=[];for(let offset=-14*60;offset<=14*60;offset+=15){const instant=new Date(base-offset*60000);const p=format.formatToParts(instant),part=(k:string)=>p.find(v=>v.type===k)!.value;const wall=part('year')+'-'+part('month')+'-'+part('day')+' '+part('hour')+':'+part('minute');if(wall===input.date+' '+input.time)candidates.push(instant.toISOString());}
 candidates.sort();return candidates.length===1?{instant:candidates[0],timeZone:zone}: {requiresClarification:true,timeZone:zone,candidates,reason:candidates.length?'This local time occurs twice during the clock change. Ask which occurrence.':'This local time does not exist during the clock change. Ask for another time.'};
 }
 if(input.operation==='convert'){
 if(typeof input.instant!=='string'||!/(Z|[+-]\d{2}:\d{2})$/.test(input.instant))throw Error('Conversion needs an ISO instant with an explicit UTC offset');
 const instant=new Date(input.instant);if(!Number.isFinite(+instant))throw Error('Invalid date');
 return {instant:instant.toISOString(),timeZone:zone,local:new Intl.DateTimeFormat('sv-SE',{timeZone:zone,dateStyle:'short',timeStyle:'long'}).format(instant)};
 }
 if(input.operation!=='resolve_relative'||typeof input.expression!=='string')throw Error('Invalid date operation');
 const expression=input.expression.replace(/^(il|la) /i,'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 const today=localDate(now,zone),date=new Date(today+'T12:00:00Z');let days=0;
 if(['today','oggi'].includes(expression))days=0;
 else if(['tomorrow','domani'].includes(expression))days=1;
 else{const match=expression.match(/^(?:next\s+|prossim[oa]\s+)?([a-z]+)(?:\s+prossim[oa])?$/);const weekday=match&&weekdays[match[1]];
 if(weekday==null||(!expression.startsWith('next ')&&!/prossim[oa]/.test(expression)))throw Error('Ambiguous relative date. Ask for an exact date or use next weekday.');
 days=(weekday-date.getUTCDay()+7)%7||7;
 }
 date.setUTCDate(date.getUTCDate()+days);return {date:date.toISOString().slice(0,10),timeZone:zone,referenceDate:today,rule:'next weekday means strictly after the reference date; date only, no implied time'};
}
export const dateTool={name:'date_time',description:'Resolve today/tomorrow/next weekday (English or Italian) using the server clock, or convert an ISO instant with explicit UTC offset into an IANA time zone. Use from_local for a local date/time plus IANA zone to obtain an instant; it detects DST gaps/overlaps. Never invent UTC offsets or do timezone/relative-date arithmetic mentally. Ask for clarification for ambiguous local wall times.',input_schema:{type:'object',properties:{operation:{enum:['resolve_relative','convert','from_local']},expression:{type:'string'},instant:{type:'string'},date:{type:'string'},time:{type:'string'},timeZone:{type:'string'}},required:['operation','timeZone'],additionalProperties:false}};
