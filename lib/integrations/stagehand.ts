import {recordUsage} from '../agent/usage';
import type {Page} from 'playwright-core';
import type {Session} from '../browser-session';
import {boundControl,observeControls} from '../browser-controls';
/** Stagehand proposes a target; Lella's existing executor retains all approval and secret-entry gates. */
export async function stagehandNavigationHint(session:Session,page:Page,goal:string){
 if(process.env.LELLA_STAGEHAND==='off'||!session.cdpUrl||session.manual||session.awaitingLogin||session.paymentEntryUrl)return null;
 if(!await mayInspectWithExternalObserver(page))return null;
 const apiKey=process.env.ANTHROPIC_API_KEY;if(!apiKey)return null;
 const {Stagehand}=await import('@browserbasehq/stagehand');
 const stagehand=new Stagehand({env:'LOCAL',selfHeal:true,localBrowserLaunchOptions:{cdpUrl:session.cdpUrl},keepAlive:true,disableAPI:true,disablePino:true,verbose:0,logger:()=>{},logInferenceToFile:false,model:{modelName:`anthropic/${process.env.ANTHROPIC_MODEL||'claude-sonnet-5-5'}`,apiKey,headers:process.env.ANTHROPIC_WORKSPACE_ID?{'anthropic-workspace-id':process.env.ANTHROPIC_WORKSPACE_ID}:undefined,middleware:{transformParams:async({params})=>({...params,maxOutputTokens:1800})}}});
 try{
  await stagehand.init();
  const candidates=await stagehand.observe(`Find the next ordinary navigation control for this goal: ${goal.slice(0,1000)}. Do not submit, pay, authenticate, fill secrets or invent personal facts.`,{page,timeout:20000});
  const controls=await observeControls(page);
  for(const candidate of candidates.slice(0,5)){
   if(!['click','selectOption'].includes(candidate.method||''))continue;
   // Accept only a unique, visible target already recognized by our guarded executor.
   const target=page.locator(candidate.selector);if(await target.count()!==1||!await target.isVisible())continue;
   const handle=await target.elementHandle();if(!handle)continue;
   try{for(const control of controls){const bound=boundControl(page,control.id);if(await bound.locator.evaluate((node,other)=>node===other,handle).catch(()=>false))return {element:control.id,action:candidate.method==='click'?'click':'select',description:candidate.description,options:control.options,controls};}}
   finally{await handle.dispose();}
  }
  return null;
 }finally{const metrics=await stagehand.metrics.catch(()=>null);if(metrics&&metrics.totalPromptTokens>0)recordUsage('stagehand/'+(process.env.ANTHROPIC_MODEL||'claude-sonnet-5-5'),{input_tokens:metrics.totalPromptTokens,output_tokens:metrics.totalCompletionTokens,cache_read_input_tokens:metrics.totalCachedInputTokens},{kind:'browser',taskId:session.taskId||session.id});await stagehand.close().catch(()=>{});}
}

export async function mayInspectWithExternalObserver(page:Page){
 // Never send entered form values or credential/payment forms to a second model.
 for(const frame of page.frames())if(await frame.locator('input,textarea,[contenteditable=true]').evaluateAll(nodes=>nodes.some(n=>{
  const e=n as HTMLInputElement;return e.type!=='hidden'&&e.getClientRects().length>0&&(!!e.value||e.type==='password'||/cc-|one-time-code/.test(e.autocomplete||''));
 })))return false;
 return true;
}
