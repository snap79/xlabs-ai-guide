// Run only after owner authorization and with Node24 --env-file=.beta-secrets/beta.env.local.
// Never prints secrets, raw store responses, participant codes or conversation data.
import { betaConfig } from '../lib/beta-access.ts';
import { createBetaLedger } from '../lib/beta-policy.ts';
import { redisBetaStore, updateBeta } from '../lib/beta-store.ts';
import { betaParticipantReport } from '../lib/beta-report.ts';
const config=betaConfig();
const store=redisBetaStore(config.url,config.token,config.campaign); // Validates URL before sending credentials.
const [action,argument]=process.argv.slice(2);
try{
  if(action==='init'){
    const starts=Date.parse(argument??'');
    if(!argument || !Number.isSafeInteger(starts))throw new Error();
    const state=createBetaLedger(config.campaign,starts);
    const response=await fetch(new URL(config.url).origin,{method:'POST',redirect:'error',signal:AbortSignal.timeout(3000),
      headers:{Authorization:'Bearer '+config.token,'Content-Type':'application/json'},
      body:JSON.stringify(['SET','xlabs:beta:'+config.campaign,JSON.stringify(state),'NX'])});
    const data=await response.json();
    if(!response.ok || data.error || data.result!=='OK')throw new Error();
    console.log('Pilot ledger initialized once. Seven-day window recorded; AI settings unchanged.');
  }else if(action==='stop'){
    await updateBeta(store,config.campaign,state=>{state.enabled=false;});
    console.log('Pilot stopped. New requests are denied; already-admitted work may finish.');
  }else if(action==='revoke' && /^P(?:[1-9]|10)$/.test(argument??'')){
    await updateBeta(store,config.campaign,state=>{if(!state.revoked.includes(argument))state.revoked.push(argument);});
    console.log('Participant revoked. New requests are denied.');
  }else if(action==='report' && /^P(?:[1-9]|10)$/.test(argument??'')){
    const report=await updateBeta(store,config.campaign,state=>betaParticipantReport(state,argument));
    console.log(JSON.stringify(report,null,2));
  }else if(action==='summary'){
    const summary=await updateBeta(store,config.campaign,state=>({enabled:state.enabled,starts:state.starts,ends:state.ends,
      reservedUSD:state.reserved/1e9,assessments:Object.keys(state.assessments).length,revoked:state.revoked.length}));
    console.log(JSON.stringify(summary));
  }else throw new Error();
}catch{console.error('Pilot operation failed. Check approved configuration/action privately. No raw error recorded.');process.exitCode=1;}
