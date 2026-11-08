-- Each signed-in administrator gets a private settings document.
create table if not exists public.admin_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  settings jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.admin_settings enable row level security;

create policy "Users can read their own admin settings"
  on public.admin_settings for select to authenticated
  using (auth.uid() = user_id);

create policy "Users can insert their own admin settings"
  on public.admin_settings for insert to authenticated
  with check (auth.uid() = user_id);

create policy "Users can update their own admin settings"
  on public.admin_settings for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- A version-controlled baseline used for new users. Seeding is repeatable and
-- never overwrites an administrator's saved settings.
create table if not exists public.admin_settings_defaults (
  id text primary key check (id = 'default'),
  settings jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.admin_settings_defaults enable row level security;

create policy "Authenticated users can read admin settings defaults"
  on public.admin_settings_defaults for select to authenticated
  using (true);

insert into public.admin_settings_defaults (id, settings)
values (
  'default',
  '{
    "displayName": "Amelia Rahman",
    "jobTitle": "Security Administrator",
    "email": "amelia.rahman@aisec.institute.internal",
    "profilePreferences": {
      "timezone": "(UTC+08:00) Kuala Lumpur",
      "language": "English (UK)"
    },
    "security": {
      "mfa": true,
      "realTimeMonitoring": true,
      "automaticInvestigation": true,
      "criticalEmailNotifications": true,
      "destructiveActionConfirmation": true,
      "tamperProtection": true,
      "readOnlyAnalystMode": false
    },
    "heartbeat": {
      "agentIntervalSeconds": 30,
      "offlineThresholdSeconds": 90,
      "sessionTimeoutMinutes": 30,
      "commandTimeoutSeconds": 120
    },
    "thresholds": {
      "failedLogons": 5,
      "fileModificationsPerMinute": 120,
      "outboundConnectionsPerMinute": 250,
      "criticalEscalationMinutes": 10,
      "minimumConfidencePercent": 85,
      "alertRetentionDays": 180,
      "suppressDuplicates": true,
      "aggressivePrivilegedAccountHeuristics": true
    },
    "agent": {
      "channel": "Stable",
      "automaticUpdate": "Enabled (maintenance window 02:00–04:00)",
      "telemetryProfile": "Balanced (process, file, network, script, logon)",
      "localBufferMb": 512,
      "processCreationEvents": true,
      "scriptBlockLogging": true,
      "networkConnectionMetadata": true,
      "removableMediaMonitoring": true
    },
    "auditRetentionDays": 365,
    "telemetryRetentionDays": 90
  }'::jsonb
)
on conflict (id) do nothing;
