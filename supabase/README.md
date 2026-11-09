# Supabase setup: hosted project (no Docker required)

You can use a hosted Supabase project from Windows without Docker. The app talks to Supabase over its HTTPS API; the Supabase CLI is only needed to apply the database migration to the hosted project.

## 1. Create a hosted project

1. Create a project at https://supabase.com/dashboard. Choose a strong database password and keep it private.
2. In the project dashboard, open the API/Connect settings and copy the project URL and publishable key.
3. Create an Auth user at **Authentication → Users → Add user**. Use an email address you control, set a strong password, and confirm the user if the dashboard offers that option. The app's login form accepts `admin` as a username and maps it to the address configured in `VITE_ADMIN_EMAIL`.
4. Use this only for your own test project. The current schema authorizes each authenticated user to their own settings row; it does not yet enforce a distinct administrator role or make settings shared between admins.

## 2. Configure the frontend

From the repository root, copy `.env.example` to `.env` and replace the example values:

```dotenv
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
VITE_ADMIN_EMAIL=the-email-you-created-in-auth-users@example.com
```

The `VITE_SUPABASE_ANON_KEY` variable name is retained for compatibility with the current app, but the value should be the Supabase **publishable** key (`sb_publishable_...`). Never use the secret/service-role key in the browser or in a `VITE_` variable. `.env` is ignored by Git; do not commit it.

## 3. Apply the PostgreSQL migration to the hosted project

Install Node.js/npm if needed, then from the repository root run:

```powershell
npm install
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push
```

`YOUR_PROJECT_REF` is the project reference from the Supabase dashboard URL/settings. `db push` may request the database password you chose when creating the project. This applies the versioned SQL migration, creating the settings tables, row-level security policies, and default settings. It does not need Docker and does not run `supabase/seed.sql`.

The `supabase/seed.sql` file is only for a local development stack. It creates a demo account with a weak password and must **never** be run on the hosted project. The hosted Auth user is created through the dashboard steps above, not by exposing passwords in SQL or frontend code.

## 4. Run and verify the app

After saving `.env`, restart Vite so it reads the new variables:

```powershell
npm run dev
```

Sign in using username `admin` and the password you set for the hosted Auth user. Open **Settings**, change a value, click **Save changes**, refresh, and confirm the value remains. Supabase credentials must not be sent in chat.

## If login does not work

- Verify `VITE_SUPABASE_URL`, publishable key, and `VITE_ADMIN_EMAIL` are from the same hosted project.
- Confirm the email user exists under **Authentication → Users** and that its password is the one you entered in the login form.
- Restart `npm run dev` after editing `.env`.
- Inspect the browser developer console/network response for the Supabase Auth error. Do not share secret/service-role keys.

## Local stack (optional)

`npx supabase start` and `npx supabase db reset` require a working Docker-compatible engine. If Docker cannot run on this Windows machine, skip those commands and use the hosted-project instructions above. Never run `db reset` against data you need to keep; it recreates the local database.

## Production security note

The sample policy permits authenticated users to read and update their own settings, but it does not enforce an administrator role. The settings are stored as data only and are not pushed to endpoint agents. Before production use, add server-verified admin roles, audit logging, validation, and enforcement on trusted backend/agent components. Do not use the example local password on any hosted project.
