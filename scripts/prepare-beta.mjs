// LOCAL ONLY. Does not create a service, call a provider or print credentials.
import { randomBytes, createHash } from 'node:crypto';
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
const dir=resolve('.beta-secrets');
if(existsSync(dir))throw new Error('Local pilot files already exist. Preserve them; rename the folder to .beta-secrets-archive-<date> before preparing a new cohort.');
mkdirSync(dir,{mode:0o700});
const count=Number(process.argv[2]??7);
if(!Number.isInteger(count)||count<1||count>10)throw new Error('Participant count must be 1-10.');
const codes=Array.from({length:count},(_,i)=>({id:'P'+(i+1),code:randomBytes(32).toString('base64url')}));
const participants=codes.map(p=>({id:p.id,codeHash:createHash('sha256').update(p.code).digest('hex')}));
writeFileSync(resolve(dir,'invitations.json'),JSON.stringify(codes,null,2),{mode:0o600,flag:'wx'});
writeFileSync(resolve(dir,'beta.env.local'),[
  'XLABS_BETA_ENABLED=1','XLABS_DISABLE_AI=0','XLABS_BETA_COST_BOUND_VERIFIED=1',
  'XLABS_BETA_CAMPAIGN=pilot-'+randomBytes(8).toString('hex'),
  'XLABS_BETA_SESSION_SECRET='+randomBytes(32).toString('base64url'),
  "XLABS_BETA_PARTICIPANTS='"+JSON.stringify(participants)+"'",
  'XLABS_BETA_REDIS_URL=','XLABS_BETA_REDIS_TOKEN=',
].join('\n')+'\n',{mode:0o600,flag:'wx'});
console.log('Prepared '+count+' private invitations in ignored .beta-secrets/. Set the Preview env from beta.env.local; AI runs only on Preview with a recorded provider hard cap.');
