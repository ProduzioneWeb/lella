/** A visible code field alone is not evidence that a delivery request succeeded. */
export function codeDeliveryConfirmed(text:string){
 return text.split(/[.!?\n]+/).some(part=>{
  const line=part.replace(/\s+/g,' ').trim();
  if(/\b(?:non|not|failed|impossibile|errore)\b.{0,45}(?:invi|send|sent|sms|codice)|(?:sms|codice|code).{0,45}(?:non.{0,20}invi|not sent|failed|errore)/i.test(line))return false;
  return /(?:sms|codice|code).{0,70}(?:inviat|spedito|sent)|(?:inviat|spedito|sent).{0,70}(?:sms|codice|code)/i.test(line);
 });
}
/** Only the confirmation of the code request already initiated by the user. */
export function isCodeDeliveryConfirmation(text:string){
 if(codeDeliveryConfirmed(text))return false;
 if(/pagament|purchase|payment|acquist|elimin|delete|iscrizion|consens|contratt|submit application/i.test(text))return false;
 return text.length<600&&/(?:vuoi|conferm|invia|send|would you|do you)/i.test(text)&&(/\bsms\b|codice|verification code/i.test(text)||/messaggio|message/i.test(text)&&/numero|number|cellulare|phone/i.test(text));
}
