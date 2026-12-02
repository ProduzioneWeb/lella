import {getSecure,putSecure} from './secure-store';
// Stable identity/contact fields only. Never persist OTPs, credentials, payment,
// provider choices or arbitrary page labels. Origin isolation avoids disclosure to new sites.
export function personalKey(label:string){
 const l=label.toLowerCase().trim().replace(/\s+/g,' ');
 if(/^(nome|first name|given name)$/.test(l))return 'given-name';
 if(/^(cognome|last name|surname)$/.test(l))return 'family-name';
 if(/^(nome e cognome|full name)$/.test(l))return 'name';
 if(/^(codice fiscale|tax code)$/.test(l))return 'tax-code';
 if(/^(data di nascita|date of birth|birth date)$/.test(l))return 'birth-date';
 if(/^(conferma )?e-?mail$/.test(l)||l==='confirm email')return 'email';
 if(/^(cellulare(?:\s*\+?\s*39)?|telefono|phone|mobile)$/.test(l))return 'phone';
 if(/^(via|indirizzo|street|address)$/.test(l))return 'street';
 if(/^(civico|house number)$/.test(l))return 'house-number';
 if(/^(cap|postal code|postcode)$/.test(l))return 'postal-code';
 return null;
}
export function rememberedPersonal(owner:string,origin:string){return getSecure<Record<string,string>>(owner,'personal:'+new URL(origin).origin)||{};}
export function rememberPersonal(owner:string,origin:string,entries:{label:string;value:string}[]){
 const values=rememberedPersonal(owner,origin);
 for(const {label,value} of entries){const key=personalKey(label);if(key&&value&&value.length<=512)values[key]=value;}
 putSecure(owner,'personal:'+new URL(origin).origin,values);
}
