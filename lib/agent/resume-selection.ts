import type {Page} from 'playwright-core';
import {observeControls} from '../browser-controls';
import {suppliedSelection} from './supplied-selection';
/** A failed navigation handoff may resume when the user supplied a choice.
 * Never interrupt active manual control, payment, credentials or a challenge. */
export async function canResumeSelection(page:Page,session:{manual?:boolean;manualRequired?:boolean;awaitingPayment?:boolean},known:unknown){
 if(!Array.isArray(known)||!known.length||session.manual||!session.manualRequired||session.awaitingPayment)return false;
 for(const frame of page.frames()){
  if(await frame.locator('input[type=password],input[autocomplete="one-time-code"],input[autocomplete^="cc-"],iframe[src*="captcha"],iframe[src*="challenge"],[id*="captcha"],[class*="captcha"]').filter({visible:true}).count())return false;
 }
 return !!suppliedSelection(await observeControls(page),known);
}
