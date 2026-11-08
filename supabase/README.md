# Supabase local and hosted project configuration

This project already uses Supabase Auth. Admin settings are stored as a private JSONB document per authenticated user in PostgreSQL, protected by row-level security. When Supabase is not configured, the demo falls back to browser localStorage.

## First-time setup

1. Install the Supabase CLI and sign in: `npx supabase login`.
2. Link this repository to your Supabase project: `npx supabase link --project-ref YOUR_PROJECT_REF`.
3. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in your local `.env` file. Copy `.env.example` and fill in values from the Supabase project settings. Do not commit `.env` or use a service-role key in the browser.
4. Apply the migration to the linked PostgreSQL database: `npm run db:push`.
5. Run the frontend with `npm run dev`, sign in, edit settings, save, and refresh to verify persistence.

The migration creates the per-user settings table and inserts the baseline defaults into `admin_settings_defaults`. The insert is idempotent and does not overwrite existing defaults or saved user values. New user settings are initialized from these database defaults when the settings page loads and are written when Save changes is clicked.

## Deployment

Set the two `VITE_` Supabase values in the frontend deployment environment. Run `npm run db:push` as a deployment migration step after linking/authenticating the Supabase CLI in that environment, or apply the migration through your deployment pipeline. The database project itself must exist before migrations can run.

## Security and scope

- The browser uses only the Supabase anon/publishable key; PostgreSQL credentials and service-role keys must remain server-side.
- RLS limits each authenticated account to its own settings row. This first version does not share settings between administrator accounts or enforce an administrator role. Add trusted role assignment and tighter authorization before using it for production security policy.
- Settings currently persist as data; this prototype does not push policies to endpoint agents or make the displayed system-health check real.
