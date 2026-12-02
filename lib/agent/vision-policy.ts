/** Text-first on readable pages; keep visual recovery and periodic checkpoints. */
export function shouldUseScreenshot(input:{step:number;text:string;elementCount:number;lastError:string;previousExpectation:string}){
 if(process.env.LELLA_BROWSER_VISION==='always')return true;
 return input.step===0||input.step%4===0||Boolean(input.lastError)||input.text.trim().length<160||input.elementCount===0||/scroll|visual|image|immagin|scorr/i.test(input.previousExpectation);
}
