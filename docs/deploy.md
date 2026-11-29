# Deploying Sprint Agent

Vercel runs the app, Supabase holds the data and handles sign-in, and Inngest runs the background jobs. Everything else is optional and stays off until its keys are set. `<site>` below means your public URL, e.g. `https://sprintagent.app`.

Do the steps in order. Each one needs the URL or keys from the one before.

## 1. Supabase (database and sign-in)

1. Create a project at supabase.com. Pick the region closest to your users; it can't be moved later.
2. Apply the migrations from this repo. Don't load `supabase/seed.sql`: it's demo data with known passwords.
   ```bash
   npx supabase link --project-ref <ref>
   npx supabase db push
   ```
3. **Authentication → URL configuration.** Set Site URL to `<site>` and add `<site>/auth/callback` to the redirect URLs.
4. **Authentication → Providers.** Email is on by default (magic links). For GitHub or Google sign-in, create an OAuth app with each and paste its keys here. The callback URL to give them is shown on that page.
5. **Authentication → SMTP.** Set up your own sender (Resend, Postmark…). The built-in one is rate-limited to a few emails an hour.
6. **Project settings → API.** Copy the URL, the publishable key and the secret key for step 2.

## 2. Vercel (the app)

1. Import the repository. Framework: Next.js. Node 22.
2. Add the environment variables (Production):

   | Variable | Required | Notes |
   |---|---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | yes | from Supabase |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | yes | from Supabase |
   | `SUPABASE_SECRET_KEY` | yes | from Supabase; server-only |
   | `NEXT_PUBLIC_SITE_URL` | yes | `<site>`, no trailing slash |
   | `CRON_SECRET` | yes | `openssl rand -hex 32` |
   | `TOKEN_ENCRYPTION_KEY` | with Slack, Linear or Jira | `openssl rand -base64 32`. Never change it after tokens are stored. |
   | `AUTH_PROVIDERS` | optional | `github,google`, matching step 1.4 |
   | `GROQ_API_KEY` | optional | turns on AI triage |
   | `NEXT_PUBLIC_SALES_EMAIL` | optional | shows "Talk to us" on Enterprise pricing |

3. Deploy, then open `<site>` and sign in. The first person to create a workspace becomes its admin.

`vercel.json` has two crons (agent every 5 minutes, deliveries every 10). Crons that often need a Vercel Pro plan. On Hobby, rely on Inngest (step 3); the crons are only a fallback, and running both is safe because every run claims its work first.

## 3. Inngest (background jobs)

1. Create an app at inngest.com and set `INNGEST_EVENT_KEY` and `INNGEST_SIGNING_KEY` in Vercel.
2. Sync the app URL `<site>/api/inngest`. You should see the agent tick, deliveries, imports and write-back functions.

## 4. Integrations (each optional)

**GitHub App.** In GitHub, go to Settings → Developer settings → GitHub Apps → New.
- Setup URL: `<site>/api/github/setup`. Tick "Redirect on update".
- Webhook URL: `<site>/api/github/webhook`, with a secret.
- Permissions: Issues read and write, Pull requests read, Metadata read.
- Events: Issues, Issue comment, Pull request.
- Then set `GITHUB_APP_ID`, `GITHUB_APP_SLUG`, `GITHUB_APP_PRIVATE_KEY_BASE64` (the .pem as one line of base64) and `GITHUB_APP_WEBHOOK_SECRET`.

**Slack.** Create the app from `docs/slack-app-manifest.json`, replacing `YOUR-SITE`. Turn on distribution if other Slack teams will install it. Set `SLACK_CLIENT_ID`, `SLACK_CLIENT_SECRET` and `SLACK_SIGNING_SECRET`.

**Linear.** At linear.app/settings/api/applications/new:
- Callback: `<site>/api/trackers/linear/oauth`.
- Webhook: `<site>/api/linear/webhook`, with Issues, Comments and OAuth app events.
- Set `LINEAR_CLIENT_ID`, `LINEAR_CLIENT_SECRET` and `LINEAR_WEBHOOK_SECRET`.

**Jira Cloud.** At developer.atlassian.com, create an OAuth 2.0 (3LO) app.
- Callback: `<site>/api/trackers/jira/oauth`.
- Scopes: `read:jira-work`, `write:jira-work`, `manage:jira-webhook`, `read:jira-user`, `offline_access`.
- Set `JIRA_CLIENT_ID` and `JIRA_CLIENT_SECRET`.

## 5. Stripe (billing, optional)

1. Create two products, Team and Business. Give each a recurring monthly price **per unit**; the quantity is the number of active contributors.
2. Add a webhook endpoint at `<site>/api/billing/webhook` for `checkout.session.completed` and all `customer.subscription.*` events.
3. Turn on the customer portal (Settings → Billing → Customer portal) and allow plan switching between the two prices.
4. Set `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_TEAM` and `STRIPE_PRICE_BUSINESS`.

Without Stripe, every workspace is on Free. To put a workspace on Enterprise by contract, add a row to `workspace_billing` with `plan = 'enterprise'` and `status = 'active'` (SQL editor, service role).

## 6. Smoke test

- [ ] Sign up with a magic link, create a workspace and file a request: it's triaged within a minute.
- [ ] Settings shows Plan: Free; Licences shows "Ceiling for all work".
- [ ] Connect GitHub: open issues import, and a new issue gets triaged.
- [ ] Slack: `/sprint something vague` gets an ASK with an Answer button.
- [ ] The next morning at 9 (workspace time), the standup arrives with a "Yesterday" for each person.
- [ ] Autonomy → Verify says the decision log is intact.
- [ ] Sprint Review → Receipt → Share a link opens signed out; Stop sharing makes it a 404.
- [ ] Stripe test mode: start a trial, and the plan changes within a minute.

## Before a public launch

- GitHub install: we verify the installation belongs to our app and the signed state, but not that the installer is the same GitHub user who started the flow. Add a GitHub user OAuth check before inviting strangers.
- Linear and Jira: a few API details couldn't be checked against the docs (webhook claims and some mutation names). Connect real accounts once and watch the logs.
- SSO and multi-team rollups are listed as "coming soon" on the pricing page and aren't built.
