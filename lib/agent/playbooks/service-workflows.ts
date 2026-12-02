/** Shared, reviewed navigation knowledge. Never populated from user transcripts or secrets. */
export const serviceWorkflows = [
 {id:'poste-spid-renewal',match:/poste.?id|rinnovo.{0,20}spid|spid.{0,20}rinnov/i,steps:[
  'Shared Poste renewal flow, revision 2026-10-22: one successful real checkout was reported by the user; this is navigation guidance, not proof that a new transaction succeeded.',
  'Start from the official PosteID service, authenticate in the current session, open renewal and inspect the actual summary. Follow the visible card-payment option; do not guess deep checkout URLs or reuse session links.',
  'On acquistionline.poste.it, use Tutti i circuiti for a general card before requesting secure payment entry. The payment adapter selects this option, normalizes expiry and verifies fields. Do not switch payment methods after entry, which can erase the values.',
  'Collect card fields only through browser_request_login and its secure payment bubble. Never read, copy or remember PAN, CVV, passwords or OTP. Do not ask for those in chat.',
  'If a cookie error, rejected field or expired session appears, inspect the current page and report the actual blocker. Do not claim success or loop on a stale form. Preserve the task through secure login or manual takeover.',
  'Advance only after the merchant accepts the fields. Keep the exact-action payment approval gate, handle bank authentication securely, and verify the merchant receipt. A submitted card form is not a paid renewal.'
 ]},
 {id:'passport-application',match:/passaport|passport/i,steps:[
  'Determine the applicant jurisdiction, whether applying in Italy or abroad, and first issue versus renewal/loss only when missing. Discover the competent Questura or consulate.',
  'Official starting point: https://passaportonline.poliziadistato.it/ . Fetch current official guidance and follow the service actually available for this applicant; this seed is not evidence of requirements, fees or availability.',
  'Use the browser to authenticate securely, find applicable appointments, prepare the application and document checklist from official sources, and request approval for the exact appointment/submission. Never invent document uploads, signatures or identity data.',
  'Verify the booking or application reference and separate completed online steps from outstanding physical attendance, identity checks and issuance. Do not label an appointment as an issued passport.'
 ]},
 {id:'identity-card-application',match:/carta.{0,5}identit|identity card|\bnew ID\b|\bCIE\b/i,steps:[
  'Resolve the issuing municipality or consulate and first issue, renewal, loss or theft only as necessary. Start with https://www.cartaidentita.interno.gov.it/richiedi/ and verify the actual local procedure and booking destination.',
  'Navigate the official appointment/application flow, collect required non-secret facts, and prepare verified documents and fees. Use secure authentication and the exact-action approval gate for booking, submission or payment.',
  'Confirm the appointment/application reference and remaining attendance or collection steps. An online reservation does not mean the identity card has been issued.'
 ]},
 {id:'residency-change',match:/residenz|residency|change.{0,15}residence|moving address/i,steps:[
  'Resolve destination municipality and whether this is a domestic move, same-municipality change or return from abroad. Ask about household members only when the form needs them; never infer residency from geolocation.',
  'Start from https://www.anagrafenazionale.interno.it/area-cittadino/cambio-di-residenza/ and verify current eligibility and the competent municipality route. Navigate the official declaration using secure authentication.',
  'Prepare addresses, occupancy basis, household information and required attachments solely from user-provided information and official guidance. Show the completed declaration for exact-action approval before submitting.',
  'Capture the protocol/receipt and status. Distinguish submitted declaration from municipality acceptance or completed registration; explain remaining checks without inventing scheduled monitoring.'
 ]},
 {id:'family-doctor-choice',match:/medico di (?:base|famiglia)|medico curante|family doctor|general practitioner|\bGP\b|pediatra|scelta.{0,15}medico/i,steps:[
  'Ask for region and municipality/health authority only if unknown, and distinguish first registration from changing an existing doctor. Do not assume Lombardia rules apply to other regions.',
  'Discover the official regional health portal or local ASL/ASST choice-and-revocation service. Verify online eligibility, availability and any first-registration/offline exceptions before starting. Lombardia example seed only: https://www.regione.lombardia.it/sanita/prenotazioni-e-tempi-d-attesa/cambio-medico .',
  'Authenticate securely, inspect eligible available doctors and let the user choose among actual results. Do not invent availability or make a medical-quality recommendation from proximity alone.',
  'Prepare the selected doctor change and obtain exact-action approval. Verify the official assignment/receipt; if an office visit is required, help arrange that step and keep the assignment incomplete until confirmed.'
 ]},
] as const;
export function loadServiceWorkflows(task:string){return serviceWorkflows.filter(w=>w.match.test(task)).map(({id,steps})=>({id,steps:steps as readonly string[]}));}
