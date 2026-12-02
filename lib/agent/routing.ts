/** An explicit live-browser request cannot be fulfilled by context-only chat or hosted research. */
export function explicitBrowserInteraction(text:string){return /browser controllato|controlled browser|browser integrato|embedded browser|browser preview|anteprima del browser/i.test(text);}
export type Intent='artifact'|'context'|'public_text'|'image'|'login'|'action'|'interactive_state'|'deep_research';
export type TaskPlan={intent:Intent;capability:string;maxResults:number;fields:string[];account:string};
export type Adapter={id:string;kind:'native'|'mcp';effect?:'read'|'consequential';capabilities:string[];execute:(input:unknown,signal:AbortSignal)=>Promise<unknown>};
export function boundedPlan(input:Record<string,unknown>):TaskPlan{
 const intents=['artifact','context','public_text','image','login','action','interactive_state','deep_research'];
 if(!intents.includes(String(input.intent)))throw new Error('Invalid task intent');
 if(!Number.isInteger(input.maxResults)||Number(input.maxResults)<1||Number(input.maxResults)>10)throw new Error('Task requires 1–10 results');
 if(!Array.isArray(input.fields)||!input.fields.length||input.fields.length>8||input.fields.some(x=>typeof x!=='string'||x.length>80))throw new Error('Specify 1–8 list-view fields');
 return {intent:input.intent as Intent,capability:String(input.capability||'').slice(0,80),maxResults:Number(input.maxResults),fields:input.fields,account:'default'};
}
export function cheapestRoute(plan:TaskPlan,adapters:Adapter[]){
 if(plan.intent==='context'||plan.intent==='artifact')return {lane:'context' as const};
 for(const kind of ['native','mcp'] as const){const adapter=adapters.find(a=>a.kind===kind&&a.capabilities.includes(plan.capability));if(adapter)return {lane:kind,adapter};}
 if(plan.intent==='image')return {lane:'image_search' as const};
 return {lane:'web' as const};
}
export function canonicalUrl(value:string){const u=new URL(value);if(!['http:','https:'].includes(u.protocol)||u.username||u.password)throw new Error('Invalid public URL');u.hash='';return u.href;}
export class RoutingState{
 threadId?:string;
 readonly browserDownloads=new Set<string>();
 readonly knownUrls=new Set<string>();readonly failures=new Map<string,number>();private repeats=new Map<string,number>();private outcomes=new Map<string,number>();
 workerPaused=false;workerCompleted=false;browserSessionKey?:string;browserPages=new Set<string>();navigationClicks=0;authRequired=false;
 browserSucceeded(name:string,url:string){this.browserPages.add(url);if(name==='browser_click_navigation')this.navigationClicks++;if(name==='browser_request_login')this.authRequired=true;}
 needsServiceNavigation(){return !this.workerCompleted&&!this.workerPaused&&this.plan?.intent==='action'&&this.operations>0&&!this.stopped&&!this.authRequired&&this.navigationClicks===0&&this.browserPages.size<2;}
 plan?:TaskPlan; stopped=false;operations=0;searches=0;fetches=0;
 observe(url:string){try{this.knownUrls.add(canonicalUrl(url));}catch{}}
 fetchResult(url:string,failed:boolean){const key=canonicalUrl(url);const n=failed?(this.failures.get(key)||0)+1:0;this.failures.set(key,n);if(n>2)this.stopped=true;}
 allowBrowser(url:string,reason:string){
 if(!this.plan||this.stopped)return false;
 let key:string;try{key=canonicalUrl(url);}catch{return false;}
 if(!this.knownUrls.has(key)||this.plan.intent==='image'||['context','artifact'].includes(this.plan.intent))return false;
 if(['login','action','interactive_state'].includes(this.plan.intent))return ['login','action','interactive_state'].includes(reason);
 if((this.failures.get(key)||0)>=2)return reason==='fetch_failed_twice'||(this.plan.intent==='deep_research'&&reason==='deep_research');
 return false;
 }
 attempt(key:string){const n=(this.repeats.get(key)||0)+1;this.repeats.set(key,n);if(n>2||++this.operations>20){this.stopped=true;throw new Error('Task stopped: repeated operation or budget exhausted. Report findings already obtained.');}}
 outcome(target:string,signature:string){const key=target+'|'+signature;const n=(this.outcomes.get(key)||0)+1;this.outcomes.set(key,n);if(n>2){this.stopped=true;throw new Error('Task stopped: same page state repeated more than twice. Report findings.');}}
}
/** Serializes a target even across separate chat requests; independent targets share a six-slot pool. */
export class TargetScheduler{
 private active=0;private waiters:(()=>void)[]=[];private tails=new Map<string,Promise<unknown>>();
 constructor(private cap=6){}
 async run<T>(target:string,work:()=>Promise<T>):Promise<T>{
 const previous=this.tails.get(target)||Promise.resolve();
 const job=previous.catch(()=>{}).then(async()=>{if(this.active>=this.cap)await new Promise<void>(resolve=>this.waiters.push(resolve));else this.active++;
 try{return await work();}finally{const next=this.waiters.shift();if(next)next();else this.active--;}});
 this.tails.set(target,job);try{return await job;}finally{if(this.tails.get(target)===job)this.tails.delete(target);}
 }
}
export type Order={id:string;items:{name:string;quantity:number}[];totalMinor:number;currency:string;paymentMethod:string;kind:'purchase'|'trade';revision:string};
export type Approval={orderId:string;revision:string;totalMinor:number;currency:string;expiresAt:number;fresh:boolean};
export function paymentAllowed(order:Order,approval?:Approval,prior?:{currency:string;maxTotalMinor:number;orderId:string}){
 if(!Number.isSafeInteger(order.totalMinor)||order.totalMinor<0||!order.items.length||!order.paymentMethod)return false;
 if(order.kind==='trade')return !!approval&&approval.fresh&&approval.orderId===order.id&&approval.revision===order.revision&&approval.totalMinor===order.totalMinor&&approval.currency===order.currency&&approval.expiresAt>Date.now();
 if(approval)return approval.orderId===order.id&&approval.revision===order.revision&&approval.totalMinor===order.totalMinor&&approval.currency===order.currency&&approval.expiresAt>Date.now();
 return !!prior&&prior.orderId===order.id&&prior.currency===order.currency&&order.totalMinor<=prior.maxTotalMinor;
}
