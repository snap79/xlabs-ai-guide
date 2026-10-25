// Offline only: never probes a URL, prints environment values, or enables AI.
import { pathToFileURL } from 'node:url';

export function stagingPreflight(env = process.env, nodeVersion = process.versions.node) {
  const checks = [
    { name: 'node-24', pass: nodeVersion.split('.')[0] === '24' },
    { name: 'ai-disabled', pass: env.XLABS_DISABLE_AI === '1' },
    { name: 'no-provider-credentials', pass: !env.AI_GATEWAY_API_KEY && !env.VERCEL_OIDC_TOKEN },
    { name: 'no-custom-gateway', pass: !env.AI_GATEWAY_BASE_URL },
  ];
  return { mode: 'offline-staging', checks, pass: checks.every(check => check.pass) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = stagingPreflight();
  console.log(JSON.stringify(result));
  process.exitCode = result.pass ? 0 : 1;
}
