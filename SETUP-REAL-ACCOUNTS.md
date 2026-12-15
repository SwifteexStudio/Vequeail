# Enable real Gmail and Outlook accounts

The UI and provider API code are included. Real mailbox access cannot be activated until you create OAuth credentials, provide a server-only Supabase key, and run the database migration. This is required by Google and Microsoft: a user must explicitly authorize Vequeail to access the mailbox.

## 1. Prepare Supabase

Project: `safjqinrthnyrmhxgnot`

1. Open the Supabase SQL Editor for your project.
2. Run the complete SQL in `supabase/provider_accounts.sql`.
3. Open Project Settings → API Keys.
4. Copy the server-side `sb_secret_...` key (or legacy `service_role` key) into `SUPABASE_SERVICE_ROLE_KEY` in `.env`.
5. Keep the secret key on the Node server only. Never place it in a `VITE_` variable, React source, or public repository.

The migration enables Row Level Security and intentionally creates no browser policies. The Node API verifies the signed-in Supabase user before it reads or modifies that user's connected provider rows.

## 2. Generate server encryption and state secrets

In Termux or a Windows terminal with Node.js, run these commands separately:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
```

Put the **first** output in `TOKEN_ENCRYPTION_KEY` (64 hex characters) and the **second** in `OAUTH_STATE_SECRET`. Do not share either value. If you rotate the encryption key later, existing stored tokens must be re-encrypted first or their connections will stop working.

## 3. Create Google Gmail OAuth credentials

1. Open https://console.cloud.google.com/ and create/select a Google Cloud project.
2. Enable the **Gmail API** for that project.
3. Configure the OAuth consent screen and add your own Google account as a test user while the app is in testing mode.
4. Create an OAuth client ID with application type **Web application**.
5. Add this exact Authorized redirect URI:

   `http://127.0.0.1:8787/api/oauth/google/callback`

6. Copy the client ID and client secret into `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in `.env`.

Vequeail requests `openid`, `email`, `profile`, and `https://www.googleapis.com/auth/gmail.modify`. The Gmail modify scope allows the app to read and organize messages and send mail. Google classifies Gmail mailbox scopes as sensitive/restricted; testing users can use the app during development, but wider public distribution can require Google's OAuth verification and potentially a security assessment. Review Google's current scope and verification requirements before launch.

## 4. Create Microsoft Outlook OAuth credentials

1. Open https://entra.microsoft.com/ → Identity → Applications → App registrations.
2. Create a registration that supports **Accounts in any organizational directory and personal Microsoft accounts** if you want both work/school Outlook and Outlook.com accounts.
3. Add a **Web** platform redirect URI:

   `http://127.0.0.1:8787/api/oauth/microsoft/callback`

4. Under API permissions, add Microsoft Graph **Delegated** permissions: `User.Read`, `Mail.ReadWrite`, and `Mail.Send`.
5. Create a client secret under Certificates & secrets. Copy the secret value immediately.
6. Put the Application (client) ID in `MICROSOFT_CLIENT_ID` and the secret value in `MICROSOFT_CLIENT_SECRET`. Keep `MICROSOFT_TENANT=common` for personal + work/school account sign-in.

Vequeail requests `offline_access` so it can refresh access tokens without asking you to sign in every time.

## 5. Finish `.env`

Fill in the following server values. The Supabase URL and publishable key are already prefilled in the project `.env` file.

```dotenv
SUPABASE_SERVICE_ROLE_KEY=your_server_only_supabase_secret_key
OAUTH_STATE_SECRET=your_generated_random_state_secret
TOKEN_ENCRYPTION_KEY=your_64_character_hex_encryption_key
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
MICROSOFT_CLIENT_ID=your_microsoft_application_client_id
MICROSOFT_CLIENT_SECRET=your_microsoft_client_secret
MICROSOFT_TENANT=common
APP_URL=http://127.0.0.1:3000
API_PORT=8787
OAUTH_REDIRECT_BASE=http://127.0.0.1:8787
```

Every redirect URI in Google Cloud and Microsoft Entra must exactly match the callback URL above. For a deployed app, use HTTPS URLs on your real frontend and API domains and update the provider redirect URI registrations and environment values together.

## 6. Restart and connect

```bash
npm run dev
```

Sign in to Vequeail, open **Add account**, and choose Gmail or Outlook. The provider's official consent screen will open. After you approve the requested permissions, Vequeail returns to the inbox and loads the selected mailbox.

## Security notes

- Vequeail never asks for or stores your Gmail/Outlook password.
- Access and refresh tokens are encrypted server-side using AES-256-GCM.
- Refresh tokens are never sent to the browser.
- Supabase's server secret is used only by the Node API; the browser uses the publishable key.
- Disconnecting an account removes its stored connection from Vequeail. You can also revoke Vequeail's permission from your Google or Microsoft account security settings.
- Before public launch, add HTTPS, rate limiting, server logging that redacts secrets, a privacy policy, account deletion controls, OAuth provider verification, and production monitoring.
