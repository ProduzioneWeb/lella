export const manualBrowserPrompt = 'Continua nel browser. Quando hai finito, riprendo io.';

const legacyManualBrowserPrompt = 'Il sito richiede un passaggio nel browser. Il modulo sicuro non è disponibile su questa pagina. Apri Intervieni nel browser; quando hai finito posso riprendere.';

/** Presentation-only update for the fixed prompt already saved in chat history. */
export function browserHandoffText(text:string){
 return text===legacyManualBrowserPrompt?manualBrowserPrompt:text;
}
