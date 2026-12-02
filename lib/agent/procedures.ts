/** Discovery categories, not a source of legal requirements or verified service URLs. */
export const procedureRegistry = [
 {id:'identity',authority:'issuing authority',match:/carta.{0,5}identit|passaport|identity card|passport|\bnew ID\b|\bCIE\b/i},
 {id:'registry',authority:'municipality or national registry',match:/residenz|domicili|certificat|stato di famiglia|anagrafe|ANPR|residency|change.{0,15}residence/i},
 {id:'benefits',authority:'social security authority or delegated service',match:/INPS|ISEE|NASPI|pension|assegno|disoccupaz|benefit/i},
 {id:'tax',authority:'tax authority or competent local authority',match:/agenzia delle entrate|dichiarazione.{0,15}redditi|730|F24|IMU|TARI|codice fiscale|tax return/i},
 {id:'health',authority:'regional health service or health provider',match:/tessera sanitaria|medico di (?:base|famiglia)|medico curante|family doctor|general practitioner|\bGP\b|pediatra|scelta.{0,15}medico|visita medica|CUP|ASL|healthcare/i},
 {id:'vehicles',authority:'vehicle registry or transport authority',match:/patente|passaggio di propriet|bollo auto|immatricol|driving licen/i},
 {id:'immigration',authority:'competent immigration authority',match:/permesso di soggiorno|cittadinanza|ricongiungimento|citizenship|residence permit/i},
 {id:'permits',authority:'competent municipal or regional office',match:/permess|autorizzaz|SCIA|SUAP|edilizi|licenza|permit/i},
 {id:'competitions',authority:'issuing administration',match:/concor[ss]|inPA|public competition/i},
 {id:'payments',authority:'creditor administration',match:/pagoPA|multa|sanzione|tribut|avviso di pagamento/i},
 {id:'administration',authority:'competent public administration',match:/burocra|pratica amministrativa|servizio pubblico|bureaucracy|administrative procedure/i},
] as const;
export function matchProcedures(text:string){return procedureRegistry.filter(p=>p.match.test(text)).map(({id,authority})=>({id,authority}));}
export const bureaucracySteps = [
 'Identify the requested outcome and competent national, regional or municipal authority. The registry is a discovery aid, never evidence of eligibility, fees or service availability.',
 'Use known location and circumstances only when applicable. Ask only for missing facts that change the procedure; never infer residency from current location.',
 'Discover and fetch official procedure pages before acting. Record source URL, retrieval date, requirements, documents, deadlines, fees and the actual application destination; mark unknown fields unknown. Reverify actionable facts rather than trusting cached extracts.',
 'A request to carry out a procedure requires execution: use an authorized integration if available, otherwise discover the service URL and navigate its application flow. A homepage or instructions alone are not completion.',
 'Load authentication, verification, payment and submission safeguards before execution. Collect secrets only through secure forms or same-session manual takeover. Resume the original goal after authentication.',
 'Represent a prerequisite as a separate child task with parent_task_id. Preserve the original task and return to it once the prerequisite is verified complete.',
 'Prepare forms and documents only from user-provided or verified information. Do not invent eligibility, identity details, signatures or attachments. Final submissions, payments and commitments require the existing exact-action approval gate.',
 'Verify completion from the actual confirmation. Deliver the receipt, reference and remaining steps when available. If an appointment or physical presence is required, preserve the unfinished step; do not claim completion or promise monitoring unless a scheduler is actually configured.',
] as const;
