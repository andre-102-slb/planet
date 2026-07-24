# Planet Interview — Online Banking Tests

Automation suites for the Fund Transfer mock app:

- **UI** — Playwright + TypeScript (Page Object Model)
- **API** — Jest + Supertest against an in-memory mock Banking API

---

## Project structure

```
.
├── src/
│   ├── index.html              # mock banking UI under test
│   ├── api-server.js           # mock Banking API (in-memory ledger + auth)
│   └── api-server.d.ts
├── tests/
│   ├── ui/                     # Playwright E2E suite
│   │   ├── pages/              # Page Objects (actions + locators wiring)
│   │   ├── locators/           # selector maps
│   │   ├── fixtures/           # test data / mockers
│   │   ├── dto/                # shared types
│   │   ├── assertions/         # reusable UI expectations
│   │   ├── utils/              # enums / constants
│   │   └── tests/
│   │       └── transfer.spec.ts
│   └── api/                    # Jest + Supertest suite
│       ├── components/         # API clients (BankingComponent)
│       ├── dto/
│       ├── fixtures/           # seeded accounts + auth users
│       ├── mocker/
│       ├── assertions/
│       ├── setup/              # globalSetup (login → API_TOKEN)
│       └── test/
│           └── transactions.spec.ts
├── playwright.config.ts
├── jest.config.js
├── Dockerfile
├── docker-compose.yml
└── .github/workflows/playwright.yml
```

---

## Design decisions

### UI

- **Page Object Model** — selectors and interactions live in `TransferPage`; specs stay scenario-focused.
- **Stable selectors** — the mock exposes `id`s (`testIdAttribute: "id"`). In a real app, prefer `data-testid`.
- **Data-driven** — payloads come from `TransferFundsMocker`, not hardcoded in tests.
- **Assertions layer** — `TransferAssertions` keeps expectations reusable and out of the page object.
- **No local server** — the UI is a static HTML mock, so Playwright opens it via `file://` (`baseURL` points at `src/`). Set `BASE_URL` to an HTTP origin if you want to run the same suite against a real server.

### API

- **supertest** binds directly to the exported `http.Server` (no `.listen()` needed).
- **Auth** — protected routes require a Bearer token. Jest `globalSetup` logs in once against `POST /auth/login` and exposes `process.env.API_TOKEN` to every worker. `BankingComponent` attaches it automatically; `POST /__test__/reset` stays public.
- **Isolation** — each test calls `api.reset()` in `beforeEach` to restore the seeded ledger.
- **Mocker + schema assertions** — faker-based payloads with overrides; reusable schema checks in `assertions/schema.ts`.

---

## Setup

```bash
npm install
npx playwright install   # first time only (UI browsers)
```

### Run UI tests

```bash
npm test                 # Chromium + Firefox, headless
npm run test:headed      # watch in a real browser
npm run report           # open the last HTML report
```

Optional env:

| Variable   | Default              | Purpose                                      |
|------------|----------------------|----------------------------------------------|
| `BASE_URL` | `file://…/src/`      | Playwright base URL (`index.html` relative)  |

### Run API tests

```bash
npm run test:api
```

Optional env (API mock):

| Variable               | Default                        | Purpose                |
|------------------------|--------------------------------|------------------------|
| `AUTH_SECRET`          | `planet-interview-auth-secret` | HMAC signing secret    |
| `AUTH_TOKEN_TTL_SECONDS` | `3600`                       | token lifetime         |

Seeded credentials live in `tests/api/fixtures/auth-users.json`.

---

## Docker

Uses the official Playwright image (browsers already bundled). Keep the `FROM` tag in the `Dockerfile` aligned with `@playwright/test` in `package.json`.

```bash
npm run docker:build       # build image
npm run docker:test        # UI suite inside the container
npm run docker:test:api    # API suite inside the container
npm run docker:report      # HTML report on http://localhost:9323
```

---

## CI

`.github/workflows/playwright.yml` runs the UI suite on push/PR to `main`/`master` and uploads the Playwright HTML report as an artifact.

---

## Scenarios covered

### UI (`tests/ui`) — 8 tests × 2 browsers

1. Initial state — confirmation hidden before submit.
2. Happy path — valid transfer shows success + transaction id.
3. Required fields — empty form blocked (HTML5 validation).
4. Required fields — missing amount blocked.
5. Currency — EUR transfer completes.
6. Currency — defaults to USD.
7. Validation — decimal amount rejected (see bug below).
8. Gap — negative amount wrongly accepted (documents missing validation).

### API (`tests/api`) — 9 tests

1. Happy path — create transfer then fetch transaction details.
2. Missing `amount` → `400`.
3. Unknown `from_account` → `404`.
4. Unknown `to_account` → `404`.
5. Currency mismatch (no FX) → `400`.
6. Insufficient funds → `422`, balances untouched, failed txn logged.
7. Unknown transaction id → `404`.
8. Seeded account balance schema → `200`.
9. Unknown account id → `404`.

Protected endpoints exercised: `POST /transactions`, `GET /transactions/:id`, `GET /accounts/:id/balance`.

---

## Bugs / gaps found (UI mock)

- **Decimal amounts are silently rejected.** `<input type="number">` has no `step`, so it defaults to `step=1`. Entering `150.5` fails native `stepMismatch` with no user-facing error. Fix: `step="0.01"`.
- **No amount validation** — negative/zero amounts are accepted; the transaction id is hardcoded client-side with no backend enforcement.

---

## Mock API contracts

| Method | Path                         | Auth   | Notes                                      |
|--------|------------------------------|--------|--------------------------------------------|
| POST   | `/auth/login`                | public | returns `{ access_token, token_type, expires_in }` |
| POST   | `/__test__/reset`            | public | restores seeded accounts / ledger          |
| POST   | `/transactions`              | Bearer | create transfer                            |
| GET    | `/transactions/:id`          | Bearer | transaction details                        |
| GET    | `/accounts/:id/balance`      | Bearer | account balance                            |

Accounts are seeded from `tests/api/fixtures/seed-accounts.json`.
