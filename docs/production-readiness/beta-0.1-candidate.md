# Beta 0.1: frozen private candidate

Date2026-10-27 (Asia/Riyadh). User direction: stop feature expansion and finish a usable Syed-first private pilot. One existing repository/project; no production merge or promotion. This is a candidate freeze, not a claim of hosted pilot readiness.

## Acceptance checklist

| Item | State / evidence |
| --- | --- |
| Preserve final tested source and reuse evidence | 227/227 tests, type/build/lint exit0;32/32 API/browser checks, exit0. See async-report-verify/lint/e2e-2026-10-27 logs. No reruns needed without source changes. |
| Freeze one local Git candidate with explicit allowlist | Local commit includes budget/access/report source, tests, owned status, documentation and named evidence only. Other owners' pending coordination, unrelated QA assessment, generated outputs/tmp, screenshot and ignored private codes excluded. Record resulting SHA in Engineering status. |
| Durable shared counters and participant reports | Native Redis REST adapter prepared; actual account/store not connected. No data-loss reset or memory fallback. Live two-instance/restart/outage proof pending. |
| Low-cost store choice without purchase | Official Upstash pricing reviewed: Free $0,250MB,500K commands/month,10GB bandwidth. Eligibility and exact account options not yet verified. Adding a card upgrades to paid per published FAQ, so do not add a card. No72-hour temporary store for a7-day pilot. |
| Owner handles legal/account step | Console shows sign-in plus “By continuing, you agree to our Terms of Service and Privacy Policy”. Do not accept on owner's behalf. Owner completes login/consent; then resume store selection in same account. No terms accepted, OAuth grant or account created by this task. |
| Validate closed access, budget and report before paid activation | Real store, hosted P1 access, actual token/attempt billing bounds and exact deployed candidate still pending. KeepAIoff and cost-bound gate closed. No bypass of existing release gates. |
| First cohort remains small and self-paced | Syed P1 first; seven-day campaign starts only after operator setup/activation, not today by default. Remaining five later. No appointments or public CTA publication yet. |

Source fingerprint (SHA256 bytes, before local freeze):

```
app/api/chat/route.ts DDF169E3867E3CF55C3AD9C4AF8D17B507820278E21B9A8D347840076430D531
components/chat.tsx 0C85214E9D7636E3AEFD33C64DE1A686A3F01DCA54BA5F8DDE48CFCFB89F6BB8
lib/beta-policy.ts 3A3D83C76A2EF14CFE4B8B3B5CBE4C3D575F7BBC1A71D34EE000BBA5D2C28F0C
lib/beta-report.ts B9AEB6CD8065DB329F6F3DA80227CDD08077756EF0BA3185624448F24C1876DE
```

Sources: https://upstash.com/pricing/redis and https://upstash.com/docs/redis/features/eviction (default eviction disabled; verify actual setting). Console https://console.upstash.com/auth/sign-in. No service purchase, external invitation, real provider call or production settings change in this freeze task. Account login is the immediate concrete blocker, not an application test failure. Full invoice/capacity/monitoring/deployed release gates remain separate.
