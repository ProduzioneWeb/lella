import {createHash} from 'node:crypto';
import {getSecure,putSecure} from './secure-store';
import type {BrowserJob} from './task-journal';

const advice={
 'native-select':'Native select controls were used in a verified task here. Match a currently observed enabled option, select it, then verify the selected value.',
 'popup-options':'Popup controls were used in a verified task here. Open the currently observed control and reobserve its options before choosing.',
 'navigation-links':'Visible links were used in a verified task here. Inspect current links and prefer them to guessing a deep URL.',
 'scroll-inspect':'Scrolling was used in a verified task here. Inspect below the fold if the current view has no relevant controls.',
} as const;
type Technique=keyof typeof advice;
export type BrowserLessonTrace={origin:string;technique:Technique}[];
type Lesson={id:string;threadId:string;origin:string;technique:Technique;verifiedAt:number;taskIds:string[]};
type State={lessons:Lesson[];pausedThreads:string[]};
const key='browser-lessons-v1',ttl=90*86400000;
const read=(owner:string):State=>getSecure<State>(owner,key)||{lessons:[],pausedThreads:[]};
const canonicalOrigin=(url:string)=>{try{const u=new URL(url);return u.protocol==='https:'&&!u.username&&!u.password?u.origin:null;}catch{return null;}};
export function browserLearningEnabled(owner:string,threadId:string){return !!threadId&&!read(owner).pausedThreads.includes(threadId);}
export function noteBrowserTechnique(trace:BrowserLessonTrace,url:string,action:string,control?:{id?:string;tag?:string;role?:string;hasPopup?:boolean}):BrowserLessonTrace{
 const origin=canonicalOrigin(url);if(!origin)return trace;
 const technique:Technique|undefined=action==='select'&&control?.tag==='SELECT'?'native-select':action==='scroll'?'scroll-inspect':action==='click'&&control?.tag==='A'?'navigation-links':action==='click'&&(control?.hasPopup||control?.role==='combobox')?'popup-options':undefined;
 if(!technique||trace.some(t=>t.origin===origin&&t.technique===technique))return trace;
 return [...trace,{origin,technique}].slice(-24);
}
export function learnFromVerifiedBrowserTask(owner:string,job:BrowserJob){
 if(job.status!=='completed'||job.state!=='completed'||job.outcome!=='verified'||job.pendingAction||job.verificationOnly||!job.threadId||!job.verification||!/^[a-f0-9]{64}$/.test(job.verification.evidenceHash))return 0;
 const state=read(owner);if(state.pausedThreads.includes(job.threadId))return 0;
 const timestamp=job.verification.at;if(timestamp>Date.now()||timestamp<Date.now()-ttl)return 0;
 state.lessons=state.lessons.filter(l=>l.verifiedAt>Date.now()-ttl);
 let added=0;
 for(const item of job.learningTrace||[]){
  const origin=canonicalOrigin(item.origin);if(!origin||origin!==item.origin||!Object.hasOwn(advice,item.technique))continue;
  const existing=state.lessons.find(l=>l.threadId===job.threadId&&l.origin===origin&&l.technique===item.technique);
  if(existing){if(existing.taskIds.includes(job.id))continue;existing.verifiedAt=timestamp;existing.taskIds=[...existing.taskIds,job.id].slice(-20);}
  else state.lessons.push({id:createHash('sha256').update(job.threadId+'\0'+origin+'\0'+item.technique).digest('hex').slice(0,32),threadId:job.threadId,origin,technique:item.technique,verifiedAt:timestamp,taskIds:[job.id]});
  added++;
 }
 state.lessons=state.lessons.slice(-100);putSecure(owner,key,state);return added;
}
export function browserLessons(owner:string,threadId:string,url?:string){
 const state=read(owner);if(state.pausedThreads.includes(threadId))return [];
 const origin=url?canonicalOrigin(url):undefined;if(url&&!origin)return [];
 return state.lessons.filter(l=>l.threadId===threadId&&l.verifiedAt>Date.now()-ttl&&(!origin||l.origin===origin)).map(l=>({id:l.id,origin:l.origin,technique:l.technique,verifiedAt:l.verifiedAt,hint:advice[l.technique]}));
}
export function manageBrowserLessons(owner:string,threadId:string,action:unknown,request:string){
 const state=read(owner);
 if(action==='list')return {paused:state.pausedThreads.includes(threadId),lessons:browserLessons(owner,threadId),scope:'Interface strategies only. No saved inputs, selectors, credentials or approvals.'};
 const verbs=action==='forget'?'forget|delete|remove|dimentica|elimina|cancella':action==='resume'?'resume|enable|riprendi|riattiva|attiva':action==='pause'?'pause|disable|stop|pausa|disattiva|sospendi':null;
 if(!verbs||!new RegExp('\\b('+verbs+')\\b','i').test(request)||new RegExp('\\b(non|not|never|don.t|do not)\\s+(?:\\w+\\s+){0,2}('+verbs+')\\b','i').test(request))throw Error('An explicit current request is required');
 if(action==='forget')state.lessons=state.lessons.filter(l=>l.threadId!==threadId);
 // Forget also pauses collection so an in-flight task cannot recreate the data.
 state.pausedThreads=action==='resume'?state.pausedThreads.filter(t=>t!==threadId):[...new Set([...state.pausedThreads,threadId])];
 putSecure(owner,key,state);return {action,paused:action!=='resume',scope:'Current chat only'};
}
export const browserLessonsTool={name:'browser_lessons',description:'List, pause, resume or forget learned browser interface strategies in this chat. These are bounded hints from verified tasks, not executable scripts or full workflows. Forget also pauses learning until explicitly resumed. Mutations require an explicit current user request. Never grants approval or runs a browser action.',input_schema:{type:'object',properties:{action:{enum:['list','pause','resume','forget']}},required:['action'],additionalProperties:false}};
