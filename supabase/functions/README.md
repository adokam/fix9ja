# Fix9ja Edge Functions

This is the Fix9ja backend. It runs on Supabase Edge Functions.
Money flow lives here. Money flow never lives in the frontend.
Safe Haven is the first payment provider. Bank78 MFB is the backup.
There are no Safe Haven keys yet. Nothing here fakes success.
No money moves until Safe Haven is connected plus tested.

## What each function does

- `health` says whether Safe Haven keys are present. It shows no secret.
- `create-escrow-payment` starts escrow payment for one accepted job.
  Signed in homeowner only. It checks the escrow record on the server.
  It previews referral credit. It never marks escrow paid.
- `safe-haven-webhook` receives Safe Haven payment news.
  It checks the signature first. It fails closed with no secret set.
  It calls `record_escrow_payment` after a valid signature.
  That database call is the only place escrow becomes paid.
- `admin-payout` sends a pending artisan payout. Admin only.
  It checks the pending ledger row plus payout account first.
- `admin-refund` sends a pending homeowner refund. Admin only.
  It checks the pending ledger row first.
- `verify-payout-account` checks a bank account name.
  Signed in user only. It never sets verified true on its own.
- `auto-release` releases jobs past the 48 hour check window.
  A cron job calls it with the cron secret header.

Shared code sits in `_shared`. It holds HTTP helpers plus Supabase
clients plus the Safe Haven adapter.

## JWT settings

Most functions keep JWT checking on.
JWT checking is off for three functions in `supabase/config.toml`.

- `safe-haven-webhook` uses the Safe Haven signature instead.
- `auto-release` uses the `x-cron-secret` header instead.
- `health` only reports one true or false value. It shows no secret.

## Deploy

Run this from the repo root after signing in with the Supabase CLI.

```bash
supabase functions deploy --project-ref ddcwrobrlcdgknfybpah
```

That command deploys every function in this folder.
Deploy one function by adding its name before the project flag.

## Secrets to set later

Set these in the Supabase dashboard under Edge Function secrets.
The Supabase CLI can set them too. Never paste a secret in chat.
Never put a secret in frontend code. Never commit a secret.

- `SAFE_HAVEN_API_KEY`
- `SAFE_HAVEN_SECRET`
- `SAFE_HAVEN_BASE_URL`
- `CRON_SECRET`

`SUPABASE_URL` plus `SUPABASE_ANON_KEY` plus
`SUPABASE_SERVICE_ROLE_KEY` are provided by Supabase itself.
Do not set those by hand.

## Webhook address

Give Safe Haven this address when the provider account is ready.

```text
https://ddcwrobrlcdgknfybpah.supabase.co/functions/v1/safe-haven-webhook
```

## Before live money

- Confirm the exact Safe Haven header name from Safe Haven docs.
- Confirm the exact Safe Haven signing scheme from Safe Haven docs.
- Confirm the exact Safe Haven payload field names from Safe Haven docs.
- Write the real Safe Haven API calls in `_shared/safeHaven.ts`.
- Test the full flow behind scene with test accounts first.
- Provider must be active before onboarding any real user.

The signature check in code today is a placeholder shape.
It is HMAC SHA256 hex over the raw body.
Do not go live on that placeholder alone.

## Referral credit note

`create-escrow-payment` only previews referral credit.
The real credit is consumed inside `record_escrow_payment`.
Two jobs paid at the same time could both preview the same credit.
The database function is the source of truth.
A wrong amount there rolls back safely with no money recorded.

## Auto release note

The database guard raises only when a user id is present plus the
caller is not admin. A service role call has no user id.
That check passes for the cron call.
One open point stays. The wallet migration grants execute to
authenticated only. If the cron call ever returns permission denied,
add a grant for service_role in a new migration.
Do not edit the old migration.

## Test steps

1. Deploy the functions.
2. Open the health address. Expect `ok` true.
   Expect `providerConfigured` false until keys are set.
3. Sign in on the site. Accept a quote as homeowner. Tap pay.
   Expect a plain pending message. Expect no success message.
4. Call the webhook with no signature. Expect a 401 reply.
5. Call auto release with no cron secret. Expect a 401 reply.
6. Call admin payout as a normal user. Expect a 403 reply.

## Free plan notes

Edge Functions run on the free plan for this size of work.
First call after a quiet period can be slow by seconds.
That is fine for payment start plus webhook plus cron.
Watch usage in the Supabase dashboard as real users grow.
