'use client';

// Optional adapter for an explicitly opened wallet form. Not mounted by default.
// No raw input handler, local storage, chat call or model tool is involved.
export type CaptureIntent={intent:string;expires:number;vaultId:string;environment:'sandbox'|'live';routeId:string;path:string};
type Field={promise:Promise<unknown>};
type CollectForm={field:(selector:string,options:Record<string,unknown>)=>Field;setRouteId:(id:string)=>unknown;submit:(path:string,options:Record<string,unknown>,done:(status:number,body:unknown)=>void,invalid:()=>void)=>void;unmount:()=>void};
type CollectAPI={create:(id:string,environment:string,state:(state:Record<string,{isValid?:boolean}>)=>void)=>CollectForm};
const source='https://js.verygoodvault.com/vgs-collect/4.0.1/vgs-collect.js';
// Pinned to the version and integrity hash published in VGS's release checksum table.
const integrity='sha384-Sr5xwyR0H5rcDXa7/iDJDM3qBBvtHuR97A8ELbd+DFBDi32Caf72to9UVqvI8R95';
let loading:Promise<CollectAPI>|undefined;
function sdk(){
 if(loading)return loading;
 loading=new Promise<CollectAPI>((resolve,reject)=>{
  const script=document.createElement('script');script.src=source;script.integrity=integrity;script.crossOrigin='anonymous';script.async=true;
  script.onload=()=>{const api=(window as typeof window&{VGSCollect?:CollectAPI}).VGSCollect;if(api)resolve(api);else reject(Error('Hosted card fields unavailable'));};
  script.onerror=()=>{script.remove();loading=undefined;reject(Error('Hosted card fields failed to load'));};document.head.appendChild(script);
 });return loading;
}
export async function createVaultCapture(consent:boolean):Promise<CaptureIntent>{
 const r=await fetch('/api/payments/vault',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'capture',consent})});
 if(!r.ok)throw Error(r.status===503?'Il vault non è ancora configurato.':'Impossibile aprire il modulo della carta.');return r.json();
}
export async function mountVaultFields(capture:CaptureIntent,selectors:{holder:string;number:string;expiry:string},onValidity:(valid:boolean)=>void){
 if(capture.path!=='/api/payments/vault/callback'||capture.expires<=Date.now())throw Error('Capture expired');
 const api=await sdk();let valid=false,disposed=false,submitting=false;
 const form=api.create(capture.vaultId,capture.environment,state=>{
  valid=['card_holder','card_number','card_expiry'].every(key=>state[key]?.isValid===true);onValidity(valid);
 });
 form.setRouteId(capture.routeId);
 try{
  const fields=[
   form.field(selectors.holder,{name:'card_holder',type:'text',validations:['required'],autoComplete:'cc-name',placeholder:'Nome sulla carta'}),
   form.field(selectors.number,{name:'card_number',type:'card-number',validations:['required','validCardNumber'],autoComplete:'cc-number',placeholder:'Numero della carta'}),
   form.field(selectors.expiry,{name:'card_expiry',type:'card-expiration-date',validations:['required','validCardExpirationDate'],autoComplete:'cc-exp',placeholder:'MM/AA'}),
  ];
  await Promise.all(fields.map(field=>field.promise));
 }catch{form.unmount();throw Error('Hosted card fields failed to load');}
 return {
  dispose(){disposed=true;form.unmount();},
  save():Promise<{id:string}>{
   if(disposed||submitting||!valid||capture.expires<=Date.now())return Promise.reject(Error('Complete the fields or reopen the expired form'));
   submitting=true;
   return new Promise((resolve,reject)=>{
    form.submit(capture.path,{data:{intent:capture.intent}},(status,body)=>{
     submitting=false;
     // Never forward provider payloads or validation states into telemetry/chat.
     if(status>=200&&status<300&&body&&typeof body==='object'&&'saved' in body&&body.saved===true&&'id' in body&&typeof body.id==='string')resolve({id:body.id});
     else reject(Error('Card not saved; check the wallet before retrying'));
    },()=>{submitting=false;reject(Error('Check the hosted card fields'));});
   });
  },
 };
}
