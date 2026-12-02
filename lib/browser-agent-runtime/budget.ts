import {createHash} from 'node:crypto';
export type BrowserLimits={calls:number;tokens:number;actions:number;elapsedMs:number;retries:number};
export type BrowserUsage={calls:number;inputTokens:number;outputTokens:number;reservedTokens:number;actions:number;elapsedMs:number;retries:number;unreportedCalls:number};
export const emptyUsage=():BrowserUsage=>({calls:0,inputTokens:0,outputTokens:0,reservedTokens:0,actions:0,elapsedMs:0,retries:0,unreportedCalls:0});
export function browserLimits():BrowserLimits{const n=(key:string,fallback:number,max:number)=>{const v=Number(process.env[key]||fallback);return Number.isFinite(v)&&v>0?Math.min(Math.floor(v),max):fallback;};return {calls:n('LELLA_BROWSER_MAX_CALLS',14,100),tokens:n('LELLA_BROWSER_MAX_TOKENS',100000,1000000),actions:n('LELLA_BROWSER_MAX_ACTIONS',35,200),elapsedMs:n('LELLA_BROWSER_MAX_MS',150000,600000),retries:n('LELLA_BROWSER_MAX_RETRIES',2,5)};}
export class BudgetExceeded extends Error{constructor(public reason:string){super('Browser budget limit: '+reason);}}
export class BrowserBudget{
 private since:number;
 constructor(public usage:BrowserUsage,public limits:BrowserLimits,private now=()=>Date.now()){this.since=now();}
 tick(){const at=this.now();this.usage.elapsedMs+=Math.max(0,at-this.since);this.since=at;}
 check(){this.tick();if(this.usage.elapsedMs>=this.limits.elapsedMs)throw new BudgetExceeded('elapsed');if(this.usage.inputTokens+this.usage.outputTokens+this.usage.reservedTokens>=this.limits.tokens)throw new BudgetExceeded('tokens');}
 reserveCall(estimatedInput:number,output:number,calls=1){this.check();if(this.usage.calls+calls>this.limits.calls)throw new BudgetExceeded('model calls');if(this.usage.inputTokens+this.usage.outputTokens+this.usage.reservedTokens+estimatedInput+output>this.limits.tokens)throw new BudgetExceeded('token reservation');this.usage.calls+=calls;this.usage.reservedTokens+=estimatedInput+output;return estimatedInput+output;}
 settle(reservation:number,input:number,output:number){this.usage.reservedTokens=Math.max(0,this.usage.reservedTokens-reservation);if(input+output===0){this.usage.reservedTokens+=reservation;this.usage.unreportedCalls++;}else{this.usage.inputTokens+=input;this.usage.outputTokens+=output;}}
 action(){this.check();if(this.usage.actions>=this.limits.actions)throw new BudgetExceeded('browser actions');this.usage.actions++;}
 retry(){this.check();if(this.usage.retries>=this.limits.retries)throw new BudgetExceeded('retries');this.usage.retries++;}
}
export function actionFingerprint(action:any,observation:unknown){const {action:kind,element,value,url,key,direction}=action;return createHash('sha256').update(JSON.stringify({action:{kind,element,value,url,key,direction},observation})).digest('hex');}
