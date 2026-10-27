// LOCAL ONLY. Does not create a service, call a provider or print credentials.
import { randomBytes, createHash } from 'node:crypto';
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
const dir=resolve('.beta-secrets');
if(existsSync(dir))throw new Error('Local pilot files already exist. Preserve them; do not regenerate active credentials.');
mkdirSync(dir,{mode:0o700});
const codes=Array.from({length:6},(_,i)=>({id:'P'+(i+1),code:randomBytes(32).toString('base64url')}));
const participants=codes.map(p=>({id:p.id,codeHash:createHash('sha256').update(p.code).digest('hex')}));
writeFileSync(resolve(dir,'invitations.json'),JSON.stringify(codes,null,2),{mode:0o600,flag:'wx'});
writeFileSync(resolve(dir,'beta.env.local'),[
  'XLABS_BETA_ENABLED=1','XLABS_DISABLE_AI=1','XLABS_BETA_COST_BOUND_VERIFIED=0',
  'XLABS_BETA_CAMPAIGN=pilot-'+randomBytes(8).toString('hex'),
  'XLABS_BETA_SESSION_SECRET='+randomBytes(32).toString('base64url'),
  "XLABS_BETA_PARTICIPANTS='"+JSON.stringify(participants)+"'",
  'XLABS_BETA_REDIS_URL=','XLABS_BETA_REDIS_TOKEN=',
].join('\n')+'\n',{mode:0o600,flag:'wx'});
console.log('Local private pilot files prepared in ignored .beta-secrets/. No service created; AI remains disabled.');
