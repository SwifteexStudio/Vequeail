# Supabase setup

Vequeail uses Supabase Auth for its own user accounts. The frontend uses the project URL and **publishable** key in `.env` / `.env.local`.

Project ref: `safjqinrthnyrmhxgnot`

## Authentication URLs

Open https://supabase.com/dashboard/project/safjqinrthnyrmhxgnot/auth/url-configuration and verify:

- Site URL: `http://localhost:3000`
- Redirect URL allowlist includes `http://localhost:3000/**`
- Redirect URL allowlist also includes `http://127.0.0.1:3000/**` (used by the Termux instructions)

Email/password authentication should be enabled under Authentication → Sign In / Providers. Keep email confirmation enabled for real accounts.

## Mailbox table

To enable connected Gmail and Outlook accounts, run `supabase/provider_accounts.sql` in the SQL Editor. See `SETUP-REAL-ACCOUNTS.md` for the required server-only Supabase key and OAuth credentials.

The browser must not read this table directly. The migration enables RLS and deliberately adds no browser policies. The Node API verifies the user's Supabase session and uses its server-only key to manage that user's encrypted provider tokens.

## Key safety

The `sb_publishable_...` key is intended for browser use. Never add an `sb_secret_...` key or legacy `service_role` key to `.env.local`, a `VITE_` variable, or frontend code. Put the secret only in the server-side `SUPABASE_SERVICE_ROLE_KEY` setting in `.env`.
