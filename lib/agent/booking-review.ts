/** Material booking details must come from the current review page, never inference. */
export function bookingReviewProblem(text:string,details?:{itinerary?:string;travellers?:string;conditions?:string}){
 const booking=/\b(?:passenger|traveller|passegger[oi]|viaggiator[ei]|check.in|check.out|seat|posto|ticket|bigliett[oi])\b/i.test(text)&&/\b(?:flight|volo|train|treno|hotel|concert|concerto|event|evento|departure|partenza)\b/i.test(text);
 if(!booking)return null;
 for(const key of ['itinerary','travellers','conditions'] as const){
  const value=details?.[key];
  if(!value?.trim())return `Read the booking ${key} from the current review page before requesting approval. If unavailable, ask the user rather than infer it.`;
  if(value.length>1500||!text.replace(/\s+/g,' ').includes(value.trim().replace(/\s+/g,' ')))return `Booking ${key} must match the current review page.`;
 }
 return null;
}
