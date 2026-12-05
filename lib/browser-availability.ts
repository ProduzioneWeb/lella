/** True when this deployment cannot run any browser task (hosted without Browserbase). Mirrors createBrowser's guard. */
export function hostedBrowserUnavailable(){
 return Boolean(process.env.VERCEL&&(process.env.LELLA_BROWSER_PROVIDER!=='browserbase'||!process.env.BROWSERBASE_API_KEY||!process.env.BROWSERBASE_PROJECT_ID));
}
export const noBrowserNote=`The interactive browser is NOT available in this deployment. Never call run_browser_task, never promise to navigate, log in, fill forms, book or pay for the user, and ignore any rule that says a browser must be used first. For requests that need an official service (bookings, documents, procedures), use public search and page reading to give the verified official procedure, the right channel or link and what the user must prepare, then state plainly that the user completes the booking themselves. Ask only for details that change the answer.`;
