# VEQUEAIL — Unified Email Workspace

**Vequeail** (pronounced *Veh-kwell*) brings Gmail and Outlook into one workspace. This build keeps the Supabase email/password sign-in and adds a complete responsive inbox UI, a local sample inbox, and a Node API for real provider OAuth and mailbox operations.

## Start on Android with Termux

The project must live inside Termux's private home directory so npm can create and execute package files properly. Do not run it directly from `/storage/emulated/0`. The Termux installer uses `npm install --ignore-scripts`, then fixes and validates the Android ARM64 esbuild executable. This avoids the `EACCES` executable-permission issue that can occur in Termux.

```bash
cd ~/Vequeail
bash ./INSTALL-TERMUX.sh
npm run dev
```

Open this exact address on the same phone:

`http://127.0.0.1:3000`

The development command starts two processes:

- Vite frontend at port `3000`
- Node mailbox API at port `8787`

The app works immediately with **Explore the demo inbox**. Demo actions are saved locally in the browser and never send real email.

## Start on Windows

1. Install Node.js 22 LTS or newer from https://nodejs.org/.
2. Extract this ZIP.
3. Open the project folder and run `RUN-WINDOWS.bat`, or run `npm install` and `npm run dev` in PowerShell.
4. Open `http://127.0.0.1:3000`.

## What's included

- Supabase email/password sign-in and account creation
- Password reset email flow
- Unified inbox layout with all inboxes and per-account views
- Gmail and Outlook connection cards
- Inbox, all mail, starred, snoozed, sent, drafts, archive, spam and trash navigation
- Search, unread and attachment filters, category tabs, unread indicators and star toggles
- Reading pane, reply/forward draft helpers and compose window
- Mark read/unread, star/unstar, archive, spam, delete and send actions
- Responsive phone/tablet/desktop layouts
- Sample Gmail + Outlook accounts and 15 demo messages
- OAuth authorization-code handlers, refresh-token rotation support, encrypted token storage and provider API calls
- Supabase SQL migration with row-level security enabled and no browser table policies

## Demo vs. real mail

The demo inbox is ready without setup. Demo accounts/messages are fictional sample data. In demo mode, compose only adds a sample item to Sent; it does not send email.

Real Gmail and Outlook access requires provider OAuth app credentials and a server-side Supabase secret key. The app intentionally does not ask for mailbox passwords and does not put refresh tokens in the browser. Follow `SETUP-REAL-ACCOUNTS.md` to enable real connections.

## Environment files

- `.env` contains the existing Supabase project URL and publishable key, plus empty server-only placeholders. Keep it private and do not commit it.
- `.env.example` is the template for other environments.
- `.env.local` may override Vite frontend variables during local development.

Never place a Supabase `sb_secret_...` or legacy `service_role` key in a `VITE_` variable or frontend code. Only the Node server uses `SUPABASE_SERVICE_ROLE_KEY`.

## Build the frontend

```bash
npm run build
npm run preview
```

The frontend build is written to `dist/`. The OAuth/mail API is a separate Node server and must also be deployed to a Node-capable host for real provider connections. A static frontend deployment alone does not provide the mailbox API.
