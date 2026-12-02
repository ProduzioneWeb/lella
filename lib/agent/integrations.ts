import {milanDoctorsAdapter} from '../integrations/milan-doctors';
import {officialReferenceAdapter} from '../integrations/official-reference';
import {procedureKnowledgeAdapter} from '../integrations/procedure-knowledge';
import {anprDataAdapter,concorsiAdapter} from '../integrations/public-data';
import type {Adapter} from './routing';
// Server-owned registrations only. Never accept connector URLs, keys or scopes from a model tool call.
// OAuth, user-owned MCP registration and API integrations are not yet configured in this local app.
const adapters:Adapter[]=[milanDoctorsAdapter,anprDataAdapter,concorsiAdapter,procedureKnowledgeAdapter,officialReferenceAdapter];
export function registeredAdapters(){return adapters.slice();}
export function registerAdapter(adapter:Adapter){if(adapters.some(a=>a.id===adapter.id))throw new Error('Duplicate adapter');adapters.push(adapter);}
export const secureCapabilities={vault:true,secureChallengeForm:true,checkout:true,imageSearch:false} as const;
