# Sprint Agent

Sprint admin, done by an agent that has to earn the right to act.

It triages incoming work, assigns what's clear, asks one good question when a ticket is vague, and escalates anything risky to a human, with the reasoning written down every time. Nobody writes a status update. Nobody grooms "make checkout feel premium" at 4pm on a Thursday.

## Video demo

[![Watch the Sprint Agent video demo](docs/demo/overview.jpg)](docs/demo/overview.mp4)

Follow a request from intake to a decision on the sprint board. The tour shows the Act, Ask, and Escalate lanes, how licences are earned, and what goes into a Sprint Receipt.

[Watch the 24-second demo](docs/demo/overview.mp4). [Intake screenshot](docs/screenshots/hero.png).

<sub>Music by Sascha Ende, “Happy Beats / Business Moves”, Vol. 11 (edited excerpt). [Source](https://ende.app/en) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)</sub>

## How it decides

Every request lands in one of three lanes:

- **ACT**: clear and low risk. The agent assigns it and tells you why.
- **ASK**: something's missing. It asks the requester one specific question.
- **ESCALATE**: risky, expensive or in conflict with sprint scope. A human decides.

![ACT: clear work ships without a meeting about it](docs/screenshots/decision.png)

The deterministic rules in [`src/logic`](src/logic) handle triage on their own. An optional review step helps with wording and edge cases, and can only make a decision more cautious.

## Inside the app

![The sprint board: every ticket carries the agent's call, and Blocked and Done stand out at a glance](docs/screenshots/app-board.png)

The board, Intake, Triage Queue, Escalations, Briefings, Sprint Review, Timeline, Team Report and Settings all share one design system with the website and the public receipt pages: same palette, type and components, in light and dark. Every view passes an automated WCAG AA check in both themes.

Open any ticket to see why the agent decided what it did: the verdict, the score, the reasoning, and who it thinks should take it.

![The triage panel on an ASK ticket: the verdict, its score, the reasoning and the suggested owner](docs/screenshots/app-triage.png)

## Where it works

![One loop, all sprint long: intake, triage, assign, brief, escalate](docs/screenshots/how-it-works.png)

The agent runs on the server every few minutes, so nobody needs the app open.

- **GitHub, Linear and Jira**: imports open issues, keeps them in sync and triages new ones. Optionally it posts the decision back as a label and the ASK question as a comment. A reply on the issue counts as the answer.
- **Slack**: file work with `/sprint`, answer ASK questions, resolve escalations with a button, and get a short morning DM about your own work.
- **Every morning**: a standup written from what actually happened, at 9am in the workspace's time zone. Each person's *Yesterday* comes from their tickets' status changes and the pull requests that mention them, *Today* from the board. Linked people also get it in a Slack DM.
- **End of sprint**: a Sprint Receipt, the sprint's admin itemised. Copy it as text, or share a link that shows team totals only (no names, titles or goals) and stops working when you stop sharing.

<img src="docs/screenshots/receipt.png" alt="A Sprint Receipt: the sprint's admin, itemised" width="360" align="right">

The Team Report shows how the agent's calls held up, sprint by sprint, measured from what happened next rather than from the agent's own opinion. An ACT holds if the work shipped without a later escalation. An ASK holds if someone answered it rather than going ahead without it.

<br clear="right">

## How it earns the right to act

The agent doesn't get autonomy from a settings toggle. For each kind of work (bugs, features, chores…) and each action (assigning, moving work between people) it holds a licence:

- **Suggest** (where every workspace starts): it says who it would pick, and a person decides.
- **Act with undo**: it assigns, and anyone can undo it for four hours.
- **Act**: it assigns.

Every accepted or overridden suggestion is evidence. A licence goes up only when the evidence clears a published bar (for example, 20+ decisions with at least 80% agreement at 95% confidence) and comes down when recent decisions stop agreeing. Admins can set a ceiling; nobody can raise a licence by hand. Every decision is written to a hash-chained log you can export and verify offline (`npm run ledger:verify -- export.json`).

![Trust is earned, not toggled: the agent earns autonomy one kind of work at a time](docs/screenshots/earned-autonomy.png)

In the app, each licence shows the evidence behind it and how far it is from the next level:

<img src="docs/screenshots/app-licences.png" alt="The licences table: level, agreement and confidence per kind of work, with admin ceilings" width="760">

The rules are an open spec: [docs/earned-autonomy-spec.md](docs/earned-autonomy-spec.md) (CC BY 4.0).

## Plans

| | Free | Team | Business | Enterprise |
|---|---|---|---|---|
| Triage | Rules | Rules + 2,000 optional reviews/month | Rules + 10,000 optional reviews/month | Custom |
| Connected tools | 1 | All | All | All |
| Active contributors | Up to 5 | Billed per person | Billed per person | Contract |
| Earned autonomy, verifiable log | ✓ | ✓ | ✓ | ✓ |
| Ceiling | One for all work | One for all work | Per kind of work | Per kind of work |
| Decision log export | | | ✓ | ✓ |

Viewers are always free. An *active contributor* is anyone assigned work or changing a task that month. When the review allowance runs out, triage continues with the rules. Restraining the agent and verifying its log are never paid features.

Billing runs through Stripe: Checkout for a 14-day trial (no card), the Stripe portal for everything after. Seats follow active contributors daily and change at the next renewal. Limits come from one table, `src/logic/billing.ts`, and the server enforces them. Hiding a button in the UI is only for convenience.

## Run it

You'll need Node 20+ and Docker.

```bash
npm install
npm run db:start   # local Supabase
npm run db:env     # writes local keys to .env.local
npm run dev
```

Demo logins use the password `password123`: `admin@`, `pm@`, `dev@` and `viewer@demo.sprintagent.dev`.

Everything else is optional and off until you add its keys to `.env.local` (all listed with setup notes in `.env.example`, and all server-side):

- Optional triage review, configured in [`.env.example`](.env.example).
- GitHub App, Slack app, Linear and Jira OAuth keys for the integrations.
- `STRIPE_*` for billing. Without it, workspaces stay on Free; the demo workspace is seeded on Business.
- `npm run jobs:dev` runs the background jobs (agent loop, deliveries, imports) through a local Inngest.

To put it on the internet, follow [docs/deploy.md](docs/deploy.md).

## Checks

```bash
npm run typecheck && npm run lint && npm test
npm run db:test    # row-level security, autonomy and billing tests (pgTAP)
npm run test:db    # server code against the local database
npm run test:e2e   # end-to-end, needs the local database
```

The end-to-end suite includes accessibility scans (axe, WCAG AA). If you already have `npm run dev` running, point the tests at it with `E2E_BASE_URL=http://localhost:3000 npm run test:e2e`.

## Under the hood

Next.js, React, TypeScript, Tailwind, Supabase (Postgres, auth, realtime), Drizzle, Inngest and Stripe, tested with Vitest, Playwright and pgTAP.

One design system covers the site and the app. Colours and type live in `src/styles/brand.css`; the app's tokens are aliases of them, and its shared classes (pills, cards, headings, fields) are in `src/components/dashboard/styles.ts`. Change a colour in one place and every page follows.

```
src/
  app/          routes: marketing pages, the app, API endpoints
  components/   dashboard/, marketing/, auth/, ui/
  logic/        the decision engine: pure functions, no I/O
  services/     client calls to triage review and integration services
  server/       server-only jobs, integrations, autonomy, and billing
  store/        client state (Zustand)
  lib/          shared helpers, Supabase clients, data sync
  db/           schema (migrations live in supabase/)
supabase/       migrations, seed, database tests
e2e/            browser tests
```

## License

Source-available under the [Functional Source License 1.1](LICENSE). Use it, change it and self-host it, as long as you don't build a competing product. Each release becomes Apache-2.0 after two years.

© 2026 Akchhya Singh & Aryan Anand. "Sprint Agent" is a trademark; see [TRADEMARKS.md](TRADEMARKS.md).
