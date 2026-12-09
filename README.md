# Perplex

Perplex is an AI answer engine. Ask a question and it searches the web, reads the results and writes an
answer with numbered citations you can open and check. It also answers from your own PDFs, remembers
lasting facts about you, and runs longer research jobs for paying users. It is a solo project that runs in
production on Cloudflare Workers with a deliberately small budget: every answer reserves its cost before
any model is called, and no answer reaches the browser until it has passed checks and been saved.

**Live:** <https://perplexity.jacked.dev>

<!-- SCREENSHOT PLACEHOLDER (author): add a screenshot or GIF under docs/images/ and replace this comment
     with: ![Perplex answering a web question with citations](docs/images/perplex-demo.gif) -->

## Features

- **Chat**: answers from the model with the conversation as context, no search.
- **Web answers with citations**: one or two planned searches, inline numbered citations and a sources
  panel. A vague question gets a clarifying question back instead of a guess.
- **Questions about your PDFs**: attach up to five files to a question. Answers cite the file and page,
  and the citation opens the PDF at that page.
- **Long-term memory**: facts you state about yourself are saved after an answer and used in later ones,
  with no prompt on screen. You can pause it or delete everything.
- **Deep Research**: a multi-step research job that produces a cited report, for Pro subscribers
  (billed through Razorpay).
- **Credits and a model picker**: each model costs a fixed number of credits per answer.
- **Guest trials and a private library**: try it without an account; signed-in conversations are private
  to their owner and can be exported or deleted.

**Stack:** Next.js 16 (App Router) and React 19, deployed with OpenNext on Cloudflare Workers. Neon
Postgres with Drizzle and pgvector. better-auth with Google sign-in. OpenRouter through the AI SDK for
models, Tavily for search, Razorpay for subscriptions. Vitest with PGlite, and Playwright.

## How it works

```mermaid
flowchart LR
  browser["Browser"] -->|HTTPS| worker
  cron["Cron trigger, every minute"] --> worker
  subgraph cloudflare["Cloudflare"]
    worker["Worker: Next.js 16 through OpenNext"]
    kv[("KV: activity markers")]
    r2[("R2: uploaded PDFs")]
  end
  worker --> kv
  worker --> r2
  worker -->|"pg over TLS"| neon[("Neon Postgres + pgvector")]
  worker --> openrouter["OpenRouter: models and embeddings"]
  worker --> tavily["Tavily: search and page extraction"]
  worker --> razorpay["Razorpay: subscriptions"]
  razorpay -->|"signed webhooks"| worker
```

An answer is one `POST /api/chat` ([src/server/chat/http.ts](src/server/chat/http.ts)):

1. **Admission.** The session, origin and request body are checked. Then one transaction, under a
   per-user lock, reserves the answer's credits and a ceiling for provider cost in four budget windows:
   the user's period and day, and the operator's period and day
   ([admit.ts](src/server/runs/admit.ts), [usage.ts](src/server/runs/usage.ts)).
   If any window is short, the request is refused before any provider is called.
2. **Planning.** After an input check, a planner model turns a Web question into at most two search
   queries, or into a clarifying question ([plan.ts](src/server/runs/plan.ts)). Chat skips steps 2 and 3.
3. **Search.** Tavily results are ranked, the top pages may be extracted, and the passages are saved as
   evidence ([retrieve.ts](src/server/search/retrieve.ts)). Attached PDFs are searched with pgvector
   similarity and Postgres full-text search, fused by reciprocal rank
   ([documents/retrieve.ts](src/server/documents/retrieve.ts)).
4. **Answer generation.** The answer model drafts privately from the saved evidence. Each provider call
   first claims a cost cap and a deadline ([budgets.ts](src/server/runs/budgets.ts)).
5. **Checks.** The draft's citations must point at the saved sources, and the text passes an output
   check ([release.ts](src/server/safety/release.ts)).
6. **Settlement.** One transaction saves the approved message and its citations, charges the credits,
   books the known provider cost and releases the rest of the hold
   ([finalize.ts](src/server/runs/finalize.ts), [settle.ts](src/server/runs/settle.ts)).
   A failed or cancelled run settles at zero credits.

The browser gets progress stages while this runs, then the approved answer. Memory extraction is
scheduled after the response, so the user never waits for it.

The Worker entry ([custom-worker.mjs](custom-worker.mjs)) also handles a cron trigger every minute. It
runs Deep Research jobs and billing recovery, and at least once an hour it sweeps for stale runs and
unfinished document embeddings. Bindings and the cron are declared in
[wrangler.production.jsonc](wrangler.production.jsonc).

Each part has a reference document; the index is [docs/README.md](docs/README.md).

## Engineering notes

- **Admission is atomic and idempotent.** A retry with the same `clientRequestId` returns the original
  run and never reserves twice. A changed body under the same id is rejected by comparing an HMAC of
  the request. See [admit.ts](src/server/runs/admit.ts) and [run admission](docs/run-admission.md).
- **Spend is capped before it happens.** Answers are admitted only while an operator budget period and
  a daily window have room for the run's reserve, and the check is a condition of the SQL update itself.
  See [usage.ts](src/server/runs/usage.ts) and
  [Renewing the research budget](docs/operations.md#renewing-the-research-budget).
- **Nothing unapproved is shown or saved to history.** The answer, its citations and the usage receipt
  commit together, and a reload reads only that approved copy. See
  [guarded answers](docs/guarded-answers.md).
- **The database sleeps when nobody is using the site.** A KV marker lets an idle cron minute skip
  Postgres, and tests fail if an idle minute or an open tab reaches the database. See
  [Keeping the database asleep](docs/operations.md#keeping-the-database-asleep).
- **Payment webhooks are verified and replay-safe.** The signature is checked in constant time over the
  raw body, and each event id is stored once. See [razorpay.ts](src/server/payments/razorpay.ts) and
  [billing.ts](src/server/payments/billing.ts).
- **Tests run the real migrations.** Integration tests apply every file in [drizzle/](drizzle/) to
  PGlite, an in-process Postgres, and CI also runs browser tests against the built Worker. See
  [admission.test.ts](tests/integration/admission.test.ts) and [ci.yml](.github/workflows/ci.yml).

## Run it locally

You need Node 24 (see [.node-version](.node-version)), pnpm 10.34.5, a Neon Postgres project that is
not production, with a database named `perplex` and its owner role, and a Google OAuth web client whose
redirect URI is `http://localhost:3000/api/auth/callback/google`.

```bash
pnpm install --frozen-lockfile --ignore-scripts
cp .env.example .env.local        # then fill it in
pnpm db:migrate                   # uses DATABASE_URL_DIRECT
node scripts/provision-runtime-role.mjs   # once: creates the restricted role, rewrites DATABASE_URL
pnpm dev                          # http://localhost:3000
```

Variables in [.env.example](.env.example). The first two rows are required for the app to start:

| Needed for | Variables |
| --- | --- |
| Start the app | `DATABASE_URL`, `BETTER_AUTH_URL`, `BETTER_AUTH_SECRET` |
| Google sign-in | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` |
| Migrations | `DATABASE_URL_DIRECT` |
| Admission | `RUN_HMAC_ACTIVE_KEY_ID`, `RUN_HMAC_KEYS_JSON` |
| Answers | `OPENROUTER_API_KEY`, `TAVILY_API_KEY`, `MODEL_ANSWER`, `ANSWER_OPENROUTER_PROVIDER` |
| Planning | `MODEL_PLANNER`, `PLANNER_OPENROUTER_PROVIDER` |

Everything else in the file is optional: guest trials, extra models, Razorpay, Deep Research and the
operator page. `MODEL_ANSWER` and `ANSWER_OPENROUTER_PROVIDER` must match the `fast-default` entry in
[catalog.ts](src/server/ai/catalog.ts).

A new database has no operator budget, so the composer shows "Answers are temporarily paused" until one
is provisioned. The budget period is created by a privileged process, never by the app; see
[run admission](docs/run-admission.md).

## Tests

| Tier | What runs | Command |
| --- | --- | --- |
| Unit and integration | Vitest; integration tests use PGlite with the real migrations | `pnpm test` |
| End-to-end in CI | Playwright on the production build, desktop and mobile | `pnpm build && pnpm test:e2e` |
| End-to-end on the Worker in CI | Playwright against the OpenNext build in `workerd` | see below |
| End-to-end with live credentials | Playwright and Vitest on a development Neon database | `pnpm test:e2e:neon` |

`pnpm check` runs lint, type checks and `pnpm test` (over 1,000 cases). The Worker tier is:

```bash
cp .dev.vars.example .dev.vars
pnpm cf:build
pnpm exec playwright test --config playwright.cloudflare.config.ts
```

CI ([ci.yml](.github/workflows/ci.yml)) runs the first three tiers on every pull request. It also runs
`pnpm exec playwright test --config playwright.offer.config.ts` and `pnpm test:e2e:motion`. The live
tier is opt-in and never runs in CI. It needs `.env.local` pointing at a development database, and it
includes `pnpm test:search:neon` and the `test:*:neon` scripts in [package.json](package.json).

## Deploy

```bash
pnpm cf:build
pnpm exec wrangler deploy --config wrangler.production.jsonc
```

`pnpm cf:build` refuses to run while `.env` or `.env.local` files hold values, because OpenNext would
compile them into the bundle. Move them aside first. Runtime secrets live in Workers Secrets;
non-secret settings, the R2 bucket, the KV namespace, the cron and the custom domain are in
[wrangler.production.jsonc](wrangler.production.jsonc). `pnpm cf:preview` serves the built Worker
locally on port 8787.

Apply migrations before deploying code that needs them. Production maintenance commands name the
target explicitly and refuse any other host:

```bash
PERPLEX_DB_ENV_FILE=<env file> PERPLEX_DB_EXPECTED_HOST=<production host> pnpm db:migrate
```

```bash
PERPLEX_DB_ENV_FILE=<env file> PERPLEX_DB_EXPECTED_HOST=<production host> pnpm db:verify
```

## Limits

- **No token streaming.** The server sends progress stages and then the whole approved answer, because
  the checks run on the finished draft. The browser reveals the text word by word
  ([answer reveal](docs/answer-reveal.md)).
- **Answers pause at the budget ceiling.** When the operator budget period or the day's window is used
  up or has expired, the composer shows "Answers are temporarily paused" until the operator renews it.
- **One database in one region.** Neon Postgres runs in AWS Singapore and the Worker is placed next to
  it. The database suspends when idle, so the first request after a quiet spell waits for it to wake.
- **One answer at a time per user.** A second question is refused while a run is active.
- **Citations show where a claim came from, not that it is true.** The checks confirm that each
  citation points at a retrieved source; they do not verify the claim against it. The input and output
  checks are deterministic boundary checks, not semantic moderation
  ([local safety](docs/local-safety.md)).
