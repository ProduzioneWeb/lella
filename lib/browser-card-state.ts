export type BrowserCard = {
 ownerId:string; requestId:string; taskId?:string; live:string; running:boolean;
 actionRequired?:boolean; paymentRequired?:boolean; manualRequired?:boolean;
};
export function upsertBrowserCard(cards:BrowserCard[], requestId:string, event:{liveUrl?:string;taskId?:string;actionRequired?:boolean;paymentRequired?:boolean;manualRequired?:boolean}) {
 if(!event.liveUrl)return cards;
 const index=cards.findIndex(card=>event.taskId&&card.taskId===event.taskId||card.live===event.liveUrl);
 const previous=cards[index];
 const card:BrowserCard={ownerId:previous?.ownerId||requestId,requestId,taskId:event.taskId||previous?.taskId,live:event.liveUrl,running:true,actionRequired:event.actionRequired,paymentRequired:event.paymentRequired,manualRequired:event.manualRequired};
 return index<0?[...cards,card]:cards.map((old,i)=>i===index?card:old);
}
