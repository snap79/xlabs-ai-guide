# XLabs AI Guide

Existing product: https://vercel-ai-gateway-demo-six-eta.vercel.app/
Existing repository: https://github.com/snap79/vercel-ai-gateway-demo

A five-step guide for Kubernetes, Linux and Networking troubleshooting. The server uses deterministic discovery, scenarios and directional scoring before AI Gateway fallback. Verified catalog facts remain deliberately limited.

## Development

Use Node 24 and pnpm 10.6.2.

```sh
pnpm install --frozen-lockfile
pnpm test
pnpm verify
pnpm lint
pnpm test:e2e:install
pnpm test:e2e
pnpm eval:local
```

For manual local work without model spending, set XLABS_DISABLE_AI=1 and run pnpm dev. Deterministic journeys work; unknown requests needing AI return a controlled unavailable response. The browser/API suite uses a loopback mock Gateway and never requires paid credentials. The actual application still uses the existing Vercel credential configuration when AI is enabled; do not paste credentials into source or logs.

## Engineering guide

- [Project and six workstreams](docs/project-organization.md)
- [Architecture](docs/architecture.md)
- [Product journeys](docs/product-journeys.md)
- [Testing strategy](docs/testing-strategy.md)
- [Audit](docs/production-readiness/audit.md)
- [Checklist](docs/production-readiness/checklist.md)
- [Test evidence](docs/production-readiness/test-results.md)
- [Release gates and rollback](docs/production-readiness/release-gates.md)

Production launch remains gated by measurable evidence and explicit release approval. No new deployment is created by these instructions.

The original Vercel template setup guidance is preserved in [docs/reference/original-template-readme.md](docs/reference/original-template-readme.md). Its create/clone/deploy instructions are historical template context, not directions to duplicate the existing product.
