# sunnymead-web architecture

## Design

Authentication, public pricing, project records, trading names, bookkeeping and invoices.

The existing platform and deployment entry points are retained. Responsibilities are split into page presentation, browser feature controllers, request routing, business rules, storage and provider integrations. Plain ES modules and functions are preferred to frameworks or speculative service layers.

## Directory map

```text
functions/                  Pages adapters and homepage pricing middleware
src/features/auth/          Session checks and authentication routes
src/features/books/         Book models, KV storage and bookkeeping actions
src/features/invoices/      Invoice creation, reversal and ledger coordination
src/features/projects/      Project numbering, public projection and uptime checks
src/features/pricing/       Public package validation and pricing routes
src/features/ventures/      Trading-name registry and isolated storage adapter
src/integrations/google/    Google token verification and key cache
src/shared/                 HTTP, input validation and calendar helpers
admin/scripts/features/     Admin views, form workflows and bookkeeping calculations
admin/scripts/services/     Admin API client
admin/scripts/shared/       Forms and display helpers
styles/, admin/styles/      Page presentation
scripts/                    Public website interaction
tests/                      API behaviour and architecture regression checks
```

## Contracts and ownership

The Pages adapter preserves public pricing/projects before authentication, then applies login and same-origin checks before dispatching private feature actions. Every trading name is mapped to its existing KV key. Invoice and ledger updates still share one audited save operation. Admin scripts now use native ES modules; no bundler or framework is required. The separate invoice document keeps its focused existing renderer.

Server features export named functions and accept their runtime/request context explicitly. Browser features expose named controller methods and receive a documented context of getters, setters and callbacks at the composition point. Getters preserve current state during async operations; mutable state is not copied into stale snapshots. A feature must not import its application entry point. Shared helpers must not depend on features. No new global browser namespace or circular module import is required.

functions/api/[[path]].js and the browser entry compose features and retain event wiring. Event callbacks may call other features through the supplied interface; imports remain one-way. Existing focused modules are retained when splitting them further would add indirection without a new responsibility.

## Developing a feature

1. Propose its responsibility, public functions and directory changes before substantial implementation.
2. Put rules and validation beside the feature; keep DOM access in browser controllers and SQL/provider calls in storage/integration modules.
3. Inject dependencies needed by isolated tests. Keep URLs, stored formats and access checks stable unless a behaviour change is explicitly requested.
4. Add behaviour coverage at the feature boundary and run the suite below.
5. Review import direction, feature size and duplicated rules. Extract a shared helper only for proven reuse. Update this map when ownership changes.

## Verification and deployment

Run `node --test tests/*.test.mjs`. Architecture tests check local imports and reject dependency cycles. Behaviour tests cover affected access/data boundaries; browser preview checks cover the refactored controllers. Hardware and live Google-provider side effects are not exercised by local tests.

Build with the existing Cloudflare tooling before production deployment. Deploy only this repository's checked revision and verify its live health/sign-in page and newly served module assets. No schema migration or new secret is required by this refactor.

Maintainability is an ongoing constraint: new work must follow these boundaries rather than accumulating unrelated logic in the entry files.
