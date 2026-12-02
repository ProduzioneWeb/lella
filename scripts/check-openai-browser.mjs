import nextEnv from '@next/env';
nextEnv.loadEnvConfig(process.cwd());
if(!process.env.OPENAI_API_KEY){console.log(JSON.stringify({verified:false,blocker:'OPENAI_API_KEY is not configured; no request sent'}));process.exitCode=2;}
else if(!process.env.OPENAI_BROWSER_MODEL){console.log(JSON.stringify({verified:false,blocker:'OPENAI_BROWSER_MODEL is not configured; no request sent'}));process.exitCode=2;}
else{try{
 const r=await fetch('https://api.openai.com/v1/responses',{method:'POST',headers:{Authorization:`Bearer ${process.env.OPENAI_API_KEY}`,'Content-Type':'application/json'},body:JSON.stringify({model:process.env.OPENAI_BROWSER_MODEL,store:false,input:'Return the word ready.',max_output_tokens:32}),signal:AbortSignal.timeout(20000)});
 const d=await r.json();console.log(JSON.stringify({verified:r.ok&&d.status==='completed',httpStatus:r.status,status:d.status,errorCode:typeof d.error?.code==='string'&&/^[a-z_]+$/.test(d.error.code)?d.error.code:undefined,usage:d.usage}));if(!r.ok||d.status!=='completed')process.exitCode=2;
}catch{console.log(JSON.stringify({verified:false,blocker:'OpenAI request failed or timed out; no provider body logged'}));process.exitCode=2;}
}
