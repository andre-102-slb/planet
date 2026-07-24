# Planet Interview — Online Banking Tests

Automation suites for the Fund Transfer mock app:

- **UI** — Playwright + TypeScript (Page Object Model)
- **API** — Jest + Supertest against an in-memory mock Banking API (public endpoints, no auth)

---

## Project structure

```
.
├── src/
│   ├── index.html              # mock banking UI under test
│   ├── api-server.js           # mock Banking API (in-memory ledger)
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
│       ├── fixtures/           # seeded accounts
│       ├── mocker/
│       ├── assertions/
│       ├── utils/
│       └── test/
│           └── transactions.spec.ts
├── playwright.config.ts
├── jest.config.js
├── Dockerfile
└── docker-compose.yml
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

- **Public endpoints** — no login/auth; `BankingComponent` calls the mock API directly.
- **supertest** binds directly to the exported `http.Server` (no `.listen()` needed).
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

| Variable   | Default         | Purpose                                     |
| ---------- | --------------- | ------------------------------------------- |
| `BASE_URL` | `file://…/src/` | Playwright base URL (`index.html` relative) |

### Run API tests

```bash
npm run test:api
```

Optional env (API mock):

| Variable  | Default | Purpose              |
| --------- | ------- | -------------------- |
| `API_PORT`| `4000`  | Port when started via `node src/api-server.js` (not needed for Jest/supertest) |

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

Endpoints exercised: `POST /transactions`, `GET /transactions/:id`, `GET /accounts/:id/balance`.

---

## Bugs / gaps found (UI mock)

- **Decimal amounts are silently rejected.** `<input type="number">` has no `step`, so it defaults to `step=1`. Entering `150.5` fails native `stepMismatch` with no user-facing error. Fix: `step="0.01"`.
- **No amount validation** — negative/zero amounts are accepted; the transaction id is hardcoded client-side with no backend enforcement.

---

## Mock API contracts

All endpoints are public (no auth).

| Method | Path                    | Notes                             |
| ------ | ----------------------- | --------------------------------- |
| POST   | `/__test__/reset`       | restores seeded accounts / ledger |
| POST   | `/transactions`         | create transfer                   |
| GET    | `/transactions/:id`     | transaction details               |
| GET    | `/accounts/:id/balance` | account balance                   |

Accounts are seeded from `tests/api/fixtures/seed-accounts.json`.
