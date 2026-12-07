/** Fast path for greetings and small talk, plus plain-text helpers for fallbacks. Standalone (no relative imports) so tests can load it. */
const VOCATIVE=/\b(?:bella|bello|lella|amica|amico|ragazza|tesoro|cara|caro|belle)\b/g;
const GREETING='(?:ciao(?: ciao)?|ehi|ehila|hey|hei|hello|hi|salve|buongiorno|buonasera|buonanotte|buon pomeriggio|buondi|buon giorno|good morning|good evening|good afternoon)';
const HOW='(?:come stai(?: oggi)?|come va|come andiamo|come te la passi|tutto bene|che si dice|how are you|how is it going|hows it going|how are you doing)';
const ABOUT='(?:chi sei|come ti chiami|cosa sai fare|che cosa sai fare|cosa puoi fare|che cosa puoi fare|who are you|what can you do)';
const THANKS='(?:grazie(?: mille)?|ti ringrazio|thanks|thank you|grazie a te)';
const ACK='(?:ok|okay|va bene|perfetto|benissimo|ottimo|top|capito|chiaro|ricevuto)';
const SMALL=`(?:${GREETING}|${HOW}|${ABOUT})`;
const ACKS=`(?:${THANKS}|${ACK})`;
const normalize=(text:string)=>text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9\s']/g,' ').replace(/'/g,'').replace(VOCATIVE,' ').replace(/\s+/g,' ').trim();
/**
 * True only for a whole message made of greetings, "how are you", "who are you" or (when no question is pending)
 * thanks/acknowledgements. Anything else, including any digit, URL or task verb, goes through the normal agent.
 */
export function isConversational(text:string,context:{pendingQuestion?:boolean}={}){
 if(typeof text!=='string'||text.length>80||/[0-9@]|https?:|www\./i.test(text))return false;
 const n=normalize(text);if(!n||n.length>60)return false;
 const small=new RegExp(`^(?:${SMALL}(?: a te| anche tu| e tu| e te)?(?: |$)){1,3}$`);
 if(small.test(n+' ')||small.test(n))return true;
 if(context.pendingQuestion)return false;
 const acks=new RegExp(`^(?:${ACKS}(?: a te| lella)?(?: |$)){1,3}$`);
 return acks.test(n+' ')||acks.test(n);
}
export const conversationalSystem=`You are Lella, a warm, action-oriented personal assistant. The user is greeting you or making small talk. Reply in the user's language, and never write curt lines such as "prenotare spetta a te", "resta a te" or "devi farlo tu"; say what you can do next instead with ONE short plain-text sentence of at most 25 words. No lists, markdown, links or emoji walls. Do not claim abilities you were not given and do not ask more than one question.`;
const english=(text:string)=>/\b(the|please|can|could|you|your|hello|hi|hey|thanks|thank|what|how|who|are|is|call|remind|me|my|tomorrow|good|welcome)\b/i.test(text);
const italian=(text:string)=>!english(text);
/** Plain, one-paragraph bubble that satisfies the delivery rules; empty when nothing usable remains. */
export function sanitizeBubble(text:unknown,maxWords=45){
 if(typeof text!=='string')return '';
 const cleaned=text.replace(/https?:\/\/\S+|www\.\S+/g,'').replace(/[*_`#>]+/g,'').replace(/^\s*(?:[-•]|\d+[.)])\s+/gm,'').replace(/\s+/g,' ').trim();
 const words=cleaned.split(' ').filter(Boolean);
 if(!words.length)return '';
 let out=words.slice(0,maxWords).join(' ');
 if(words.length>maxWords)out=out.replace(/[,;:\s]+$/,'')+'…';
 return out.slice(0,1900);
}
export function cannedConversationalReply(text:string){
 const n=normalize(text);
 if(new RegExp(ABOUT).test(n))return italian(text)?'Sono Lella, la tua assistente personale: dimmi pure cosa ti serve.':'I am Lella, your personal assistant: tell me what you need.';
 if(new RegExp(HOW).test(n))return italian(text)?'Sto bene, grazie! E tu come stai? Dimmi pure cosa ti serve.':'I am doing well, thanks! How can I help?';
 if(new RegExp(THANKS).test(n))return italian(text)?'Di nulla! Se ti serve altro sono qui.':'You are welcome! I am here if you need more.';
 if(new RegExp(ACK).test(n))return italian(text)?'Perfetto! Dimmi pure se ti serve altro.':'Great! Let me know if you need anything else.';
 return italian(text)?'Ciao! Come posso aiutarti oggi?':'Hello! How can I help you today?';
}
/** Honest last-resort answer when the model could not produce a valid delivery and no external work was done. */
export function cannedFallbackReply(text:string){
 return italian(text)?'Scusami, non sono riuscita a completare la risposta questa volta. Puoi riprovare o riscrivere la richiesta in modo più semplice?':'Sorry, I could not complete my reply this time. Please try again or rephrase your request more simply.';
}

export const partialSystem=`You are Lella, a personal assistant. The work on this message stopped before the task was fully verified. In ONE plain-text paragraph of at most 45 words, in the user's language, give the most useful concrete information you have (from the notes or the unverified draft, flagged as not yet checked on the official page) and say what is still missing, then invite the user to write "continua" to carry on. No lists, links or markdown. Never claim that anything was booked, sent, paid or completed unless the notes say so explicitly.`;
export function clipText(text:unknown,max:number){const s=typeof text==='string'?text:'';return s.length>max?s.slice(0,max)+'…':s;}
export function cannedBudgetReply(text:string){
 return italian(text)?'Ho lavorato a lungo su questa richiesta e ho raggiunto il limite per un singolo messaggio senza finire. Scrivi "continua" e riprendo da dove ero arrivata.':'I worked on this for a long time and reached the limit for a single message before finishing. Write "continue" and I will pick up where I left off.';
}
