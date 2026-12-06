/** Main and fast model ids for chat. The fast model handles greetings and the planning step; it falls back to the main model if the API refuses it. */
export const mainModel=()=>process.env.ANTHROPIC_MODEL||'claude-sonnet-5-5';
export const fastModel=()=>process.env.LELLA_FAST_MODEL||'claude-haiku-5-5';
let fastRefused=false;
export const markFastRefused=()=>{fastRefused=true;};
export const fastRefusedNow=()=>fastRefused;
export const fastModelAvailable=()=>!fastRefused&&process.env.LELLA_FAST_MODEL!=='off';
