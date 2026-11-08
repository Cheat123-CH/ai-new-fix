# Local Supabase setup

This project uses Supabase Auth and PostgreSQL for administrator settings. Install Docker Desktop, then run `npm install`, copy `.env.example` to `.env`, and set the local URL and publishable key from `npx supabase status`.

Start Supabase with `npm run db:start`. Apply the migrations and seed the local demo account with `npm run db:reset` (this resets the local database). Then run `npm run dev`.

Local demo login: username `admin`, password `ai_dec`. The seed creates the Supabase Auth user `admin@aisec.local`; the login form maps `admin` to this email. This intentionally simple password is for local development only. Never use it on a hosted or production project. Resetting the local database recreates this account and the default settings.

Use `npm run db:status` to display local URLs and keys. Put the **Publishable** key in the Vite environment variable; do not use the Secret/service-role key in the browser. The repository's `db:push` command is for a linked hosted project, not the local setup.
