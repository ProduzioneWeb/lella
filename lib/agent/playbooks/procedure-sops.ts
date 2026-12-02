/** Application-owned guidance; sources must be checked against the live procedure. */
export const procedureSops = [
 {id:'cie',match:/carta.{0,5}identit|identity card|\bnew ID\b|\bCIE\b/i,jurisdiction:'Italy; Milan local branch only after confirming municipality',sources:['https://www.comune.milano.it/servizi/anagrafe/carta-d-identita'],review:'Discovery only: municipality source returned HTTP 403; verify full instructions in browser.',steps:[
  'Resolve holder, municipality, first issue/renewal/loss and adult/minor from saved user facts; ask only for missing facts. For Milan, verify the municipal booking route rather than assuming the national appointment portal serves it.',
  'Read the current official checklist for this branch before requesting photos, previous document, loss report or parental documents. These are candidate requirements, not universally mandatory attachments. Separate documents to bring from uploads.',
  'Present exact slot and any fee for approval through the existing executor. Verify booking reference, office, date and holder; report physical attendance and issuance as outstanding.'
 ]},
 {id:'passport',match:/passaport|passport/i,jurisdiction:'Italy; competent Questura or consulate',sources:['https://poliziadistato.it/articolo/10301/','https://questure.poliziadistato.it/it/Milano/articolo/11946452397f20dbd525629085'],review:'Official search discovery; Milan detail denied direct access. Reopen official instructions before applying requirements.',steps:[
  'Resolve competent authority, adult/minor and first issue/renewal/loss. Find current official appointment route and document checklist; check any alternative application channel for actual local eligibility.',
  'Collect only missing applicant facts. Verify current photo, identity, previous passport/loss, payment and minor-consent requirements for this applicant. Do not invent fees or assume all documents can be uploaded.',
  'Use user-controlled authentication, prepare exact appointment for executor approval, and verify receipt/reference. Appointment completion is not passport issuance; explain remaining attendance and collection.'
 ]},
 {id:'residence',match:/residenz|residency|change.{0,15}residence|moving address/i,jurisdiction:'Italy; destination municipality',sources:['https://www.anagrafenazionale.interno.it/area-cittadino/cambio-di-residenza/','https://sc.anpr.interno.it/serviziCittadino/dist/docs/guida_compilazione_cambio_residenza.pdf'],review:'Official guide discovered; PDF fetch denied. Verify current guide and live declaration.',steps:[
  'Determine domestic move, same-municipality move or return from abroad and household membership. Read the applicable ANPR/local instructions before collecting occupancy evidence or other attachments.',
  'Reuse authorized saved facts without guessing legal occupancy, household consent or declarations. Ask for missing facts and request documents with their observed official labels, formats and required/optional status.',
  'Show declaration summary for executor approval. Record submission receipt/protocol separately from municipality acceptance; if the session expires after submission, inspect status before attempting another submission.'
 ]},
 {id:'doctor',match:/medico di (?:base|famiglia)|medico curante|family doctor|general practitioner|\bGP\b|pediatra|scelta.{0,15}medico/i,jurisdiction:'Lombardy ONLY after confirming region; otherwise discover local rules',sources:['https://www.regione.lombardia.it/sanita/prenotazioni-e-tempi-d-attesa/cambio-medico'],review:'Official regional instructions read 2026-11-04.',steps:[
  'Distinguish first SSR registration/first choice from changing an assigned doctor. Lombardia FSE supports subsequent changes; first choice is directed to local ASST. Check whether the competent ASST offers its own online intake, without treating that as FSE eligibility.',
  'For an existing Lombardy enrollee, inspect FSE available doctors for the residence municipality. A public directory entry is not evidence of available capacity. Exceptions require the competent service.',
  'Use verified options and the user’s stated preferences to propose or preselect a doctor when delegated. Show names, addresses and availability evidence; do not ask the user to recall names already found or invent clinical rankings.',
  'For local intake inspect actual document fields and explain each required upload. Request OTP only after observing the challenge/send result; handle notices then reobserve. Never resend merely because a code field exists.',
  'Obtain executor approval for the exact assignment/request and distinguish submitted intake from confirmed assignment. Verify the portal receipt or updated assigned doctor.'
 ]},
 {id:'naspi',match:/\bnaspi\b/i,jurisdiction:'Italy',sources:['https://www.inps.it/it/it/inps-comunica/dossier/la-naspi/come-fare-domanda.html'],review:'Official INPS application instructions read 2026-11-04.',steps:[
  'Distinguish initial NASpI application, advance, NASpI-Com and status lookup. Read current eligibility/deadline instructions for the actual employment history; do not infer entitlement.',
  'Review termination, other work/income, notice indemnity and illness/maternity questions with the applicant when applicable. Never invent zero income or affirmative declarations. If payment by IBAN is selected, verify the applicant owns or jointly owns the account using secure input.',
  'Explain the declarations included in the final application, obtain exact executor approval, then verify protocol/status. Submission is not approval or payment; retrieve current follow-up obligations from official instructions.'
 ]},
 {id:'posteid',match:/poste.?id|rinnovo.{0,20}spid|spid.{0,20}rinnov/i,jurisdiction:'Italy; PosteID only',sources:['https://posteid.poste.it/rinnovo_prelogin.shtml'],review:'Official renewal page read 2026-11-04.',steps:[
  'Inspect the visible identity/renewal state: the public HTML contains alternative exempt, not-due and processing messages. Hidden text is not evidence of the current applicant state.',
  'Use secure entry for identity details and the email challenge. Preserve the session across verification and checkout; inspect current renewal eligibility and price before payment approval.',
  'Verify merchant outcome and renewal confirmation separately. Processing is pending, not renewed; never repeat payment solely because confirmation is delayed.'
 ]},
] as const;
export function loadProcedureSops(task:string){
 return procedureSops.filter(s=>s.match.test(task)).map(s=>({id:`sop-${s.id}`,steps:[
  `Scope: ${s.jurisdiction}. Research status: ${s.review}`,
  `Official sources to verify now: ${s.sources.join(' ; ')}`,
  'This SOP is guidance, not a click script or authorization. Inspect live visible controls after each transition. Use existing secure forms, session recovery and execution-layer approval gates. Do not reset a task or repeat a consequential action without checking its outcome.',
  ...s.steps,
 ]}));
}
