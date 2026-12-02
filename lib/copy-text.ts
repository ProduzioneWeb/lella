/** Keep the legacy fallback synchronous inside the user's click for HTTP iOS previews. */
export async function copyText(text:string):Promise<void>{
 if(window.isSecureContext&&navigator.clipboard?.writeText){try{await navigator.clipboard.writeText(text);return;}catch{/* Fall through for permission-restricted browsers. */}}
 const previous=document.activeElement as HTMLElement|null;
 const field=document.createElement('textarea');field.value=text;field.readOnly=true;
 field.style.cssText='position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;font-size:16px;';
 // A modal makes nodes outside it inert, so copy from inside the active dialog.
 (document.querySelector('dialog[open]')||document.body).appendChild(field);
 try{field.focus();field.select();field.setSelectionRange(0,text.length);if(!document.execCommand('copy'))throw Error('Copy unavailable');}
 finally{field.remove();previous?.focus({preventScroll:true});}
}
