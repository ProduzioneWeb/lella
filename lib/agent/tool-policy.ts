export type RiskLevel='read'|'write'|'external_send'|'spend';
export type ToolPolicy={name:string;riskLevel:RiskLevel;background:boolean};
const policies:ToolPolicy[]=[
 ...['prepare_turn','resolve_context','finish_turn','deliver_response','date_time','plan_task','web_search','web_fetch','fetch_page','recall_memory'].map(name=>({name,riskLevel:'read' as const,background:true})),
 ...['create_artifact','remember_fact','draft_email'].map(name=>({name,riskLevel:'write' as const,background:name!=='remember_fact'})),
 {name:'browser_lessons',riskLevel:'write',background:false},
 {name:'saved_workflow',riskLevel:'write',background:false},
 {name:'list_memories',riskLevel:'read',background:false},
 {name:'forget_memory',riskLevel:'write',background:false},
 {name:'delegate_research',riskLevel:'read',background:false},
 {name:'run_code',riskLevel:'write',background:true},
 {name:'open_phone_session',riskLevel:'write',background:false},
 {name:'run_browser_task',riskLevel:'write',background:false},
 {name:'inspect_browser_handoff',riskLevel:'read',background:false},
 {name:'run_in_background',riskLevel:'write',background:false},
 {name:'schedule_routine',riskLevel:'write',background:false},
 {name:'connected_account',riskLevel:'external_send',background:false},
 {name:'integration_call',riskLevel:'external_send',background:false},
];
export function toolPolicy(name:string){const p=policies.find(p=>p.name===name);if(!p)throw Error('Tool not registered');return p;}
export function assertToolPolicy(name:string,background:boolean){const policy=toolPolicy(name);if(background&&!policy.background)throw Error('Background work is read-only and cannot delegate, schedule, sign in or take external actions. Continue this action in chat.');return policy;}
export const backgroundTool={name:'run_in_background',description:'Queue an explicitly requested background research or writing task. Runs read-only, survives closing the page; never use for booking, login, payment or sending. Results appear in the same thread. Do not queue unless the user requested background work.',input_schema:{type:'object',properties:{prompt:{type:'string',maxLength:4000}},required:['prompt'],additionalProperties:false}};
export const routineTool={name:'schedule_routine',description:'Create an explicitly requested recurring read-only routine. Resolve cadence and timezone before calling. Five-field cron supports hourly, daily or weekly only, minimum hourly. No payments, booking, login or external messages. Results appear in the chat where the routine was created; identical results are suppressed.',input_schema:{type:'object',properties:{title:{type:'string'},prompt:{type:'string'},cron:{type:'string'},timezone:{type:'string'}},required:['title','prompt','cron','timezone'],additionalProperties:false}};
export const draftEmailTool={name:'draft_email',description:'Prepare a copyable email draft. Does not send anything. Return as a text template card.',input_schema:{type:'object',properties:{subject:{type:'string'},body:{type:'string'}},required:['subject','body'],additionalProperties:false}};
