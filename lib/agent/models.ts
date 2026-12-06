/** Main and fast model ids for chat. The fast model handles greetings and the planning step; it falls back to the main model if the API refuses it. */

export const anthropicMainModel=()=>process.env.ANTHROPIC_MODEL||'claude-sonnet-5-5';
export const anthropicFastModel=()=>{
 const custom=process.env.ANTHROPIC_FAST_MODEL||process.env.LELLA_FAST_MODEL;
 if(custom&&custom!=='off'&&!custom.startsWith('gpt-')&&!custom.startsWith('o1')&&!custom.startsWith('o3'))return custom;
 return 'claude-haiku-5-5';
};

/** Stronger default for tool and research turns: gpt-6-luna was fastest in A/B but failed reminders and research; gpt-6.2-sol completed the reminder. */
export const openaiMainModel=()=>process.env.OPENAI_CHAT_MODEL||process.env.OPENAI_BROWSER_MODEL||'gpt-6.2-sol';
/** Fast default for greetings and the planning step. */
export const openaiFastModel=()=>process.env.OPENAI_FAST_MODEL||'gpt-6-luna';

export type ChatProvider='auto'|'anthropic'|'openai';
export const chatProvider=():ChatProvider=>{
 const policy=process.env.LELLA_CHAT_PROVIDER||'auto';
 if(policy!=='auto'&&policy!=='anthropic'&&policy!=='openai')throw Error('Invalid LELLA_CHAT_PROVIDER');
 return policy;
};

/** Orchestration-facing ids for the configured primary chat provider. RoutedClient remaps these when it falls back. */
export const mainModel=()=>chatProvider()==='openai'?openaiMainModel():anthropicMainModel();
export const fastModel=()=>chatProvider()==='openai'?openaiFastModel():anthropicFastModel();

let fastRefused=false;
export const markFastRefused=()=>{fastRefused=true;};
export const fastRefusedNow=()=>fastRefused;
export const resetFastRefusedForTests=()=>{fastRefused=false;};
export const fastModelAvailable=()=>!fastRefused&&process.env.LELLA_FAST_MODEL!=='off'&&process.env.OPENAI_FAST_MODEL!=='off';

export const openaiConfigured=()=>Boolean(process.env.OPENAI_API_KEY);
export const anthropicConfigured=()=>Boolean(process.env.ANTHROPIC_API_KEY);

export const isOpenAIModelId=(model?:string)=>!!model&&(model===openaiMainModel()||model===openaiFastModel()||model.startsWith('gpt-')||model.startsWith('o1')||model.startsWith('o3')||model.startsWith('o4'));

/** Map a requested (possibly OpenAI) model to the Anthropic id a fallback call should use. */
export const remapToAnthropic=(model?:string)=>model&&(model===openaiFastModel()||/luna|mini|nano|haiku/i.test(model))?anthropicFastModel():anthropicMainModel();
/** Map a requested (possibly Anthropic) model to the OpenAI id a fallback call should use. */
export const remapToOpenAI=(model?:string)=>model&&(model===anthropicFastModel()||/luna|mini|nano|haiku/i.test(model))?openaiFastModel():openaiMainModel();
