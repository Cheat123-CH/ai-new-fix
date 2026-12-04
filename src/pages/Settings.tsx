import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Database, Info, Loader2, RotateCcw, Save, Server, ShieldCheck, X } from 'lucide-react';
import Layout from '@/components/layout/Layout';
import type { PageKey } from '@/components/layout/Sidebar';
import Button from '@/components/ui/Button';
import Toggle from '@/components/ui/Toggle';
import { useAuth } from '@/auth/AuthContext';
import { loadAdminSettings, saveAdminSettings } from '@/data/adminSettings';
import { supabase } from '@/lib/supabase';

interface SettingsData extends Record<string, unknown> {
  displayName: string;
  jobTitle: string;
  email: string;
  profilePreferences: { timezone: string; language: string };
  security: Record<string, boolean>;
  heartbeat: Record<string, number>;
  thresholds: Record<string, number | boolean>;
  auditRetentionDays: number;
  telemetryRetentionDays: number;
}
type FieldErrors = Record<string, string>;
type NumericGroup = 'heartbeat' | 'thresholds';
type SectionId = 'profile' | 'security' | 'heartbeat' | 'thresholds' | 'privacy' | 'system';
const CAMBODIA_TIMEZONE = 'UTC+07:00 — Asia/Phnom_Penh (Cambodia)';
const defaults: SettingsData = {
  displayName: 'Amelia Rahman', jobTitle: 'Security Administrator', email: 'amelia.rahman@aisec.institute.internal',
  profilePreferences: { timezone: CAMBODIA_TIMEZONE, language: 'English' },
  security: { mfa: true, realTimeMonitoring: true, automaticInvestigation: true, criticalEmailNotifications: true, destructiveActionConfirmation: true, tamperProtection: true, readOnlyAnalystMode: false },
  heartbeat: { agentIntervalSeconds: 30, offlineThresholdSeconds: 90, sessionTimeoutMinutes: 30, commandTimeoutSeconds: 120 },
  thresholds: { failedLogons: 5, fileModificationsPerMinute: 120, outboundConnectionsPerMinute: 250, criticalEscalationMinutes: 10, minimumConfidencePercent: 85, alertRetentionDays: 180, suppressDuplicates: true, aggressivePrivilegedAccountHeuristics: true },
  auditRetentionDays: 365,
  telemetryRetentionDays: 90,
};
const sections: [SectionId, string][] = [
  ['profile', 'Administrator profile'], ['security', 'Security preferences'], ['heartbeat', 'Heartbeat & timeouts'],
  ['thresholds', 'Alert thresholds'], ['privacy', 'Security & privacy'], ['system', 'System information & retention'],
];
const timezoneOptions = [CAMBODIA_TIMEZONE, 'UTC+00:00 — Europe/London (United Kingdom)', 'UTC+01:00 — Europe/Berlin (Germany)', 'UTC+05:30 — Asia/Kolkata (India)', 'UTC+08:00 — Asia/Kuala_Lumpur (Malaysia)', 'UTC+10:00 — Australia/Sydney (Australia)'];
const labels: Record<string, string> = {
  mfa: 'Require multi-factor authentication', realTimeMonitoring: 'Real-time monitoring', automaticInvestigation: 'Automatic threat investigation',
  criticalEmailNotifications: 'Email notifications for critical alerts', destructiveActionConfirmation: 'Require confirmation for destructive actions',
  tamperProtection: 'Tamper protection', readOnlyAnalystMode: 'Read-only analyst mode', suppressDuplicates: 'Suppress duplicate detections',
  aggressivePrivilegedAccountHeuristics: 'Aggressive heuristics for privileged accounts',
};
const descriptions: Record<string, string> = {
  mfa: 'MFA enrollment is managed in Security & privacy below.', realTimeMonitoring: 'Stream detections into the incident queue as they arrive.',
  automaticInvestigation: 'Auto-enrich new critical alerts with related events.', criticalEmailNotifications: 'Notify the on-call security mailbox immediately.',
  destructiveActionConfirmation: 'Confirm before quarantine or isolation actions.', tamperProtection: 'Prevent local users from stopping or removing the agent service.',
  readOnlyAnalystMode: 'Restrict response actions to view-only for analysts.', suppressDuplicates: 'Correlate repeated detections on the same host into one alert.',
  aggressivePrivilegedAccountHeuristics: 'Lower thresholds for privileged accounts.',
};

// Makes a separate copy so draft edits cannot change the saved snapshot.
function copySettings(settings: SettingsData): SettingsData { return JSON.parse(JSON.stringify(settings)) as SettingsData; }

// Migrates older settings values to Cambodia time and English-only language.
function normalizeLoadedSettings(settings: SettingsData): SettingsData {
  const normalized = copySettings(settings);
  if (normalized.profilePreferences.timezone === '(UTC+08:00) Kuala Lumpur') normalized.profilePreferences.timezone = CAMBODIA_TIMEZONE;
  normalized.profilePreferences.language = 'English';
  return normalized;
}

// Displays an input and any validation message for its field.
function Field({ label, value, onChange, type = 'text', min, max, error }: { label: string; value: string | number; onChange: (value: string) => void; type?: string; min?: number; max?: number; error?: string }) {
  return <label className="flex flex-col gap-1.5 text-sm font-medium text-navy-700">{label}
    <input type={type} value={Number.isNaN(value) ? '' : value} min={min} max={max} onChange={(event) => onChange(event.target.value)} aria-invalid={Boolean(error)} className={`w-full rounded-lg border bg-white px-3 py-2.5 text-sm text-navy-800 focus:outline-none focus:ring-2 ${error ? 'border-red-400 focus:border-red-400 focus:ring-red-100' : 'border-navy-200 focus:border-aisec-400 focus:ring-aisec-100'}`} />
    {error && <span className="text-xs font-normal text-red-600">{error}</span>}
  </label>;
}

// Gives each settings section the existing card appearance.
function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="rounded-xl border border-navy-200 bg-white shadow-card"><h2 className="border-b border-navy-100 px-6 py-4 text-sm font-semibold text-navy-900">{title}</h2><div className="space-y-4 px-6 py-5">{children}</div></section>;
}

// Validates required profile fields and all configured number limits.
function validateSettings(settings: SettingsData): FieldErrors {
  const errors: FieldErrors = {};
  if (!settings.displayName.trim()) errors.displayName = 'Enter a display name.';
  if (!settings.jobTitle.trim()) errors.jobTitle = 'Enter a job title.';
  if (!settings.email.trim()) errors.email = 'Enter an email address.';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(settings.email.trim())) errors.email = 'Enter a valid email address.';
  const ranges: { group: NumericGroup; key: string; label: string; min: number; max: number }[] = [
    { group: 'heartbeat', key: 'agentIntervalSeconds', label: 'Heartbeat interval', min: 10, max: 300 }, { group: 'heartbeat', key: 'offlineThresholdSeconds', label: 'Offline threshold', min: 30, max: 600 },
    { group: 'heartbeat', key: 'sessionTimeoutMinutes', label: 'Session timeout', min: 5, max: 480 }, { group: 'heartbeat', key: 'commandTimeoutSeconds', label: 'Command timeout', min: 10, max: 600 },
    { group: 'thresholds', key: 'failedLogons', label: 'Failed logon attempts', min: 1, max: 100 }, { group: 'thresholds', key: 'fileModificationsPerMinute', label: 'File modifications per minute', min: 10, max: 10000 },
    { group: 'thresholds', key: 'outboundConnectionsPerMinute', label: 'Outbound connections per minute', min: 10, max: 5000 }, { group: 'thresholds', key: 'criticalEscalationMinutes', label: 'Critical escalation timer', min: 1, max: 1440 },
    { group: 'thresholds', key: 'minimumConfidencePercent', label: 'Minimum confidence', min: 1, max: 100 }, { group: 'thresholds', key: 'alertRetentionDays', label: 'Alert retention', min: 30, max: 3650 },
  ];
  for (const range of ranges) {
    const value = settings[range.group][range.key];
    if (typeof value !== 'number' || !Number.isFinite(value) || !Number.isInteger(value)) errors[`${range.group}.${range.key}`] = `${range.label} must be a whole number.`;
    else if (value < range.min || value > range.max) errors[`${range.group}.${range.key}`] = `Enter a value from ${range.min} to ${range.max}.`;
  }
  if (!Number.isInteger(settings.auditRetentionDays) || settings.auditRetentionDays < 30 || settings.auditRetentionDays > 3650) errors.auditRetentionDays = 'Enter a value from 30 to 3650.';
  if (!Number.isInteger(settings.telemetryRetentionDays) || settings.telemetryRetentionDays < 7 || settings.telemetryRetentionDays > 3650) errors.telemetryRetentionDays = 'Enter a value from 7 to 3650.';
  return errors;
}

export default function Settings({ onNavigate }: { onNavigate: (page: PageKey) => void }) {
  const { user, updateDisplayName, changePassword } = useAuth();
  const [settings, setSettings] = useState<SettingsData>(() => copySettings(defaults));
  const [savedSettings, setSavedSettings] = useState<SettingsData>(() => copySettings(defaults));
  const [active, setActive] = useState<SectionId>('profile');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [factorId, setFactorId] = useState('');
  const [factorStatus, setFactorStatus] = useState('Checking authenticator status…');
  const [mfaSetup, setMfaSetup] = useState<{ id: string; qrCode: string; secret: string } | null>(null);
  const [mfaCode, setMfaCode] = useState('');
  const [mfaBusy, setMfaBusy] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isDirty = useMemo(() => JSON.stringify(settings) !== JSON.stringify(savedSettings), [settings, savedSettings]);

  // Loads saved settings and the signed-in user's MFA enrollment status.
  useEffect(() => {
    let mounted = true;
    loadAdminSettings(defaults).then((loaded) => {
      if (!mounted) return;
      const clean = normalizeLoadedSettings(loaded);
      setSettings(clean); setSavedSettings(clean);
    }).catch((error: unknown) => { if (mounted) setNotice(error instanceof Error ? `Could not load settings: ${error.message}` : 'Could not load settings.'); })
      .finally(() => { if (mounted) setLoading(false); });
    if (supabase) {
      supabase.auth.mfa.listFactors().then(({ data, error }) => {
        if (!mounted) return;
        if (error) setFactorStatus('Could not read MFA status.');
        else {
          const verified = data.totp.find((factor) => factor.status === 'verified');
          setFactorId(verified?.id ?? '');
          setFactorStatus(verified ? 'Authenticator MFA is enabled.' : 'Authenticator MFA is not enabled.');
        }
      }).catch(() => { if (mounted) setFactorStatus('Could not read MFA status.'); });
    } else setFactorStatus('MFA enrollment requires a hosted Supabase project.');
    return () => { mounted = false; if (timer.current) clearTimeout(timer.current); };
  }, []);

  // Displays a temporary success or error message.
  const showNotice = (message: string) => { setNotice(message); if (timer.current) clearTimeout(timer.current); timer.current = setTimeout(() => setNotice(''), 4500); };

  // Updates a simple profile field and clears its validation error.
  const updateTop = (key: 'displayName' | 'jobTitle' | 'email', value: string) => { setSettings((current) => ({ ...current, [key]: value })); setErrors((current) => ({ ...current, [key]: '' })); };

  // Updates one setting in a section and clears its validation error.
  const updateMap = (group: 'profilePreferences' | 'security' | 'heartbeat' | 'thresholds', key: string, value: string | number | boolean) => {
    setSettings((current) => ({ ...current, [group]: { ...current[group], [key]: value } }));
    setErrors((current) => ({ ...current, [`${group}.${key}`]: '' }));
  };

  // Validates and saves the settings document, including system retention values.
  const save = async () => {
    const nextErrors = validateSettings(settings); setErrors(nextErrors);
    if (Object.keys(nextErrors).length) { showNotice('Please fix the highlighted fields before saving.'); return; }
    setSaving(true);
    try {
      const next = { ...settings, displayName: settings.displayName.trim(), jobTitle: settings.jobTitle.trim(), email: settings.email.trim(), profilePreferences: { timezone: settings.profilePreferences.timezone, language: 'English' } };
      await saveAdminSettings(next);
      setSettings(next); setSavedSettings(copySettings(next));
      const profileError = await updateDisplayName(next.displayName);
      showNotice(profileError ? `Settings saved, but dashboard profile could not update: ${profileError}` : 'Settings saved.');
    } catch (error) { showNotice(error instanceof Error ? `Save failed: ${error.message}` : 'Could not save settings. Check your connection.'); }
    finally { setSaving(false); }
  };

  // Reloads saved values to discard unsaved edits.
  const cancel = async () => {
    if (!isDirty) return;
    setLoading(true);
    try { const clean = normalizeLoadedSettings(await loadAdminSettings(defaults)); setSettings(clean); setSavedSettings(clean); setErrors({}); showNotice('Unsaved changes discarded.'); }
    catch (error) { showNotice(error instanceof Error ? `Could not reload settings: ${error.message}` : 'Could not reload settings.'); }
    finally { setLoading(false); }
  };

  // Loads defaults into the form after confirmation; Save changes persists them.
  const reset = () => {
    if (!window.confirm('Reset settings to their defaults? Save changes to keep this reset.')) return;
    setSettings(copySettings(defaults)); setErrors({}); showNotice('Defaults loaded. Save changes to apply them.');
  };

  // Checks the current password and changes it through the account provider.
  const savePassword = async () => {
    if (!currentPassword) { showNotice('Enter your current password.'); return; }
    if (newPassword.length < 8) { showNotice('New password must be at least 8 characters.'); return; }
    if (newPassword !== confirmPassword) { showNotice('The password confirmation does not match.'); return; }
    setPasswordBusy(true);
    try {
      const error = await changePassword(currentPassword, newPassword);
      if (error) showNotice(`Password update failed: ${error}`);
      else { setCurrentPassword(''); setNewPassword(''); setConfirmPassword(''); showNotice('Password updated successfully.'); }
    } finally { setPasswordBusy(false); }
  };

  // Starts authenticator enrollment and displays a QR code for scanning.
  const startMfa = async () => {
    if (!supabase) { showNotice('MFA requires a configured Supabase project.'); return; }
    setMfaBusy(true);
    try {
      const { data, error } = await supabase.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'AI-SEC authenticator' });
      if (error) throw error;
      setMfaSetup({ id: data.id, qrCode: data.totp.qr_code, secret: data.totp.secret });
      setFactorStatus('Scan the QR code, then enter the authenticator code to finish setup.');
    } catch (error) { showNotice(error instanceof Error ? `Could not start MFA setup: ${error.message}` : 'Could not start MFA setup.'); }
    finally { setMfaBusy(false); }
  };

  // Verifies the authenticator code before MFA is marked as enabled.
  const verifyMfa = async () => {
    if (!supabase || !mfaSetup) return;
    setMfaBusy(true);
    try {
      const { data: challenge, error: challengeError } = await supabase.auth.mfa.challenge({ factorId: mfaSetup.id });
      if (challengeError) throw challengeError;
      const { error } = await supabase.auth.mfa.verify({ factorId: mfaSetup.id, challengeId: challenge.id, code: mfaCode.trim() });
      if (error) throw error;
      setFactorId(mfaSetup.id); setMfaSetup(null); setMfaCode(''); setFactorStatus('Authenticator MFA is enabled.'); showNotice('MFA enabled.');
    } catch (error) { showNotice(error instanceof Error ? `MFA verification failed: ${error.message}` : 'MFA verification failed.'); }
    finally { setMfaBusy(false); }
  };

  // Turns off the currently verified authenticator after confirmation.
  const disableMfa = async () => {
    if (!supabase || !factorId || !window.confirm('Turn off authenticator MFA for this account?')) return;
    setMfaBusy(true);
    try {
      const { error } = await supabase.auth.mfa.unenroll({ factorId });
      if (error) throw error;
      setFactorId(''); setFactorStatus('Authenticator MFA is not enabled.'); showNotice('MFA disabled.');
    } catch (error) { showNotice(error instanceof Error ? `Could not disable MFA: ${error.message}` : 'Could not disable MFA.'); }
    finally { setMfaBusy(false); }
  };

  // Renders a bounded numeric settings input.
  const numberField = (group: NumericGroup, key: string, label: string, min: number, max: number) => {
    const value = settings[group][key];
    return (
      <Field key={key} label={label} type="number" min={min} max={max} value={typeof value === 'number' ? value : Number.NaN} error={errors[`${group}.${key}`]} onChange={(raw) => updateMap(group, key, raw.trim() === '' ? Number.NaN : Number(raw))} />
    );
  };

  // Renders boolean preference switches in the selected section.
  const toggleFields = (group: 'security' | 'thresholds') => Object.entries(settings[group]).filter(([, value]) => typeof value === 'boolean').map(([key, enabled]) => (
    <div key={key} className="flex items-center justify-between gap-5 border-b border-navy-50 py-3 last:border-0"><div><div className="text-sm font-semibold text-navy-800">{labels[key] ?? key}</div><div className="text-xs text-navy-400">{descriptions[key] ?? ''}</div></div><Toggle enabled={enabled as boolean} onChange={() => updateMap(group, key, !enabled)} /></div>
  ));

  // Formats a configuration timestamp in the visitor's local time zone.
  const currentSyncTime = new Date().toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

  return <Layout active="settings" onNavigate={onNavigate} title="Settings" subtitle="Edit administrator preferences and configuration.">
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div className={`text-sm font-medium ${isDirty ? 'text-amber-700' : 'text-navy-400'}`} aria-live="polite">{isDirty ? 'You have unsaved changes' : 'All changes saved'}</div>
      <div className="flex flex-wrap justify-end gap-3"><Button variant="outline" onClick={cancel} disabled={loading || saving || !isDirty}><X size={15} /> Cancel</Button><Button variant="outline" onClick={reset} disabled={loading || saving}><RotateCcw size={15} /> Reset defaults</Button><Button onClick={save} disabled={loading || saving || !isDirty}>{saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />} Save changes</Button></div>
    </div>
    <div className="mb-6 flex items-start gap-3 rounded-xl border border-aisec-200 bg-aisec-50 px-4 py-3 text-sm text-aisec-800"><Info size={18} className="mt-0.5 shrink-0 text-aisec-600" /><p>Settings save to your signed-in Supabase account. In demo mode without Supabase, settings save in this browser.</p></div>
    {notice && <div role="status" className={`mb-4 rounded-lg border px-4 py-3 text-sm ${notice.includes('saved') || notice.includes('enabled') || notice.includes('updated') ? 'border-green-200 bg-green-50 text-green-800' : 'border-amber-200 bg-amber-50 text-amber-800'}`}>{notice}</div>}
    {loading ? <div className="flex items-center gap-2 py-12 text-sm text-navy-500"><Loader2 className="animate-spin" size={18} /> Loading settings…</div> : <div className="flex flex-col gap-6 lg:flex-row">
      <nav aria-label="Settings sections" className="flex gap-1 overflow-x-auto lg:w-64 lg:flex-col">{sections.map(([id, title]) => <button key={id} type="button" onClick={() => setActive(id)} className={`shrink-0 rounded-xl px-4 py-3 text-left text-sm font-medium ${active === id ? 'bg-white text-aisec-700 shadow-card' : 'text-navy-500 hover:bg-white/60'}`}>{title}</button>)}</nav>
      <div className="min-w-0 flex-1 space-y-5">
        {active === 'profile' && <Card title="Administrator profile"><div className="grid gap-4 sm:grid-cols-2"><Field label="Display name" value={settings.displayName} error={errors.displayName} onChange={(value) => updateTop('displayName', value)} /><Field label="Job title" value={settings.jobTitle} error={errors.jobTitle} onChange={(value) => updateTop('jobTitle', value)} /><Field label="Email address (profile contact)" value={settings.email} error={errors.email} onChange={(value) => updateTop('email', value)} />
          <label className="flex flex-col gap-1.5 text-sm font-medium text-navy-700">Time zone<select value={settings.profilePreferences.timezone} onChange={(event) => updateMap('profilePreferences', 'timezone', event.target.value)} className="rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-sm">{timezoneOptions.map((value) => <option key={value} value={value}>{value}</option>)}</select><span className="text-xs font-normal text-navy-400">Cambodia uses IANA zone Asia/Phnom_Penh (UTC+07:00).</span></label>
          <label className="flex flex-col gap-1.5 text-sm font-medium text-navy-700">Console language<select value="English" disabled className="cursor-not-allowed rounded-lg border border-navy-200 bg-navy-50 px-3 py-2.5 text-sm text-navy-700"><option value="English">English</option></select><span className="text-xs font-normal text-navy-400">English is the only available language.</span></label></div></Card>}
        {active === 'security' && <Card title="Security preferences">{toggleFields('security')}</Card>}
        {active === 'heartbeat' && <Card title="Heartbeat & timeouts"><div className="grid gap-4 sm:grid-cols-2">{numberField('heartbeat', 'agentIntervalSeconds', 'Agent heartbeat interval (seconds)', 10, 300)}{numberField('heartbeat', 'offlineThresholdSeconds', 'Offline threshold (seconds)', 30, 600)}{numberField('heartbeat', 'sessionTimeoutMinutes', 'Console session timeout (minutes)', 5, 480)}{numberField('heartbeat', 'commandTimeoutSeconds', 'Command timeout (seconds)', 10, 600)}</div></Card>}
        {active === 'thresholds' && <Card title="Alert thresholds"><div className="grid gap-4 sm:grid-cols-2">{numberField('thresholds', 'failedLogons', 'Failed logon attempts', 1, 100)}{numberField('thresholds', 'fileModificationsPerMinute', 'File modifications per minute', 10, 10000)}{numberField('thresholds', 'outboundConnectionsPerMinute', 'Outbound connections per minute', 10, 5000)}{numberField('thresholds', 'criticalEscalationMinutes', 'Critical escalation timer (minutes)', 1, 1440)}{numberField('thresholds', 'minimumConfidencePercent', 'Minimum confidence (%)', 1, 100)}{numberField('thresholds', 'alertRetentionDays', 'Alert retention (days)', 30, 3650)}</div><div className="pt-3">{toggleFields('thresholds')}</div></Card>}
        {active === 'privacy' && <div className="space-y-5">
          <Card title="Administrator password"><p className="text-sm text-navy-500">Signed in as {user?.email ?? 'Administrator'}. Verify your current password before choosing a new one.</p><div className="grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5 text-sm font-medium text-navy-700">Current password<input type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} className="rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-sm" /></label>
            <label className="flex flex-col gap-1.5 text-sm font-medium text-navy-700">New password<input type="password" autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} className="rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-sm" /></label>
            <label className="flex flex-col gap-1.5 text-sm font-medium text-navy-700">Confirm new password<input type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className="rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-sm" /></label>
          </div><p className="text-xs text-navy-400">Use at least 8 characters. Your password is never written to the settings database.</p><Button onClick={savePassword} disabled={passwordBusy || !currentPassword || !newPassword || !confirmPassword}>{passwordBusy ? <Loader2 size={15} className="animate-spin" /> : null} Update password</Button></Card>
          <Card title="Multi-factor authentication"><div className="flex items-center gap-2 text-sm text-navy-700"><ShieldCheck size={18} className={factorId ? 'text-green-600' : 'text-navy-400'} />{factorStatus}</div>
            {mfaSetup ? <div className="space-y-3 rounded-lg bg-navy-50 p-4"><p className="text-sm text-navy-700">Scan this QR code using an authenticator app, then enter the 6-digit code.</p><img src={mfaSetup.qrCode} alt="Authenticator enrollment QR code" className="h-44 w-44 rounded bg-white p-2" /><p className="break-all text-xs text-navy-600">Manual setup key: <strong>{mfaSetup.secret}</strong></p><label className="flex max-w-xs flex-col gap-1.5 text-sm font-medium text-navy-700">Authenticator code<input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={mfaCode} onChange={(event) => setMfaCode(event.target.value.replace(/\D/g, ''))} className="rounded-lg border border-navy-200 bg-white px-3 py-2.5" /></label><Button onClick={verifyMfa} disabled={mfaBusy || mfaCode.length !== 6}>{mfaBusy ? <Loader2 size={15} className="animate-spin" /> : null} Verify and enable MFA</Button></div>
              : factorId ? <Button variant="outline" onClick={disableMfa} disabled={mfaBusy}>{mfaBusy ? <Loader2 size={15} className="animate-spin" /> : null} Disable MFA</Button>
                : <Button onClick={startMfa} disabled={mfaBusy || !supabase}>{mfaBusy ? <Loader2 size={15} className="animate-spin" /> : null} Set up authenticator MFA</Button>}
            <p className="text-xs text-navy-400">Authenticator MFA is managed by Supabase Auth. The security preference toggle does not itself enforce MFA.</p>
          </Card>
        </div>}
        {active === 'system' && <div className="space-y-5">
          <Card title="System Information"><div className="grid gap-4 sm:grid-cols-2">
            <SystemInfoItem icon={<Server size={17} />} label="Product" value="AI-SEC Endpoint Protection" />
            <SystemInfoItem icon={<Server size={17} />} label="Management server version" value="v1.0.0 (build 2026.10.14)" />
            <SystemInfoItem icon={<Server size={17} />} label="Agent version (latest)" value="v1.0.0" />
            <SystemInfoItem icon={<Server size={17} />} label="Console deployment" value="On-premises, SME SOC" />
            <SystemInfoItem icon={<Database size={17} />} label="Database" value="PostgreSQL 16 · telemetry + audit" />
            <SystemInfoItem icon={<Database size={17} />} label="Telemetry ingest rate" value="~1,240 events / min (sample)" />
            <SystemInfoItem icon={<ShieldCheck size={17} />} label="Licence status" value="Evaluation — Capstone 2 prototype" />
            <SystemInfoItem icon={<Info size={17} />} label="Last configuration sync" value={currentSyncTime} />
          </div><p className="text-xs text-navy-400">System health, build details, and ingest rate are prototype information until connected to live services.</p></Card>
          <Card title="Data & Retention"><div className="grid gap-4 sm:grid-cols-2">
            <Field label="Audit log retention (days)" type="number" min={30} max={3650} value={settings.auditRetentionDays} error={errors.auditRetentionDays} onChange={(raw) => setSettings((current) => ({ ...current, auditRetentionDays: raw.trim() ? Number(raw) : Number.NaN }))} />
            <Field label="Telemetry retention (days)" type="number" min={7} max={3650} value={settings.telemetryRetentionDays} error={errors.telemetryRetentionDays} onChange={(raw) => setSettings((current) => ({ ...current, telemetryRetentionDays: raw.trim() ? Number(raw) : Number.NaN }))} />
          </div><p className="text-xs text-navy-400">Audit and telemetry retention values are saved as configuration; automatic archival or deletion is not connected in this prototype.</p></Card>
        </div>}
      </div>
    </div>}
    {notice === 'Settings saved.' && <div className="sr-only"><CheckCircle2 /> Settings saved</div>}
  </Layout>;
}

// Displays a read-only system detail with its icon and label.
function SystemInfoItem({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return <div className="flex min-w-0 items-start gap-3 rounded-lg border border-navy-100 bg-navy-50/60 p-4"><span className="mt-0.5 text-aisec-600">{icon}</span><div className="min-w-0"><div className="text-[11px] font-semibold uppercase tracking-wide text-navy-400">{label}</div><div className="mt-1 break-words text-sm font-semibold text-navy-800">{value}</div></div></div>;
}
