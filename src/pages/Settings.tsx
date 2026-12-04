import { useEffect, useRef, useState } from 'react';
import { Check, CheckCircle2, Info, Loader2, RotateCcw, Save } from 'lucide-react';
import Layout from '@/components/layout/Layout';
import type { PageKey } from '@/components/layout/Sidebar';
import Button from '@/components/ui/Button';
import Toggle from '@/components/ui/Toggle';
import { loadAdminSettings, saveAdminSettings } from '@/data/adminSettings';

interface SettingsData {
  displayName: string;
  jobTitle: string;
  email: string;
  profilePreferences: { timezone: string; language: string };
  security: Record<string, boolean>;
  heartbeat: Record<string, number>;
  thresholds: Record<string, number | boolean>;
  agent: Record<string, string | number | boolean>;
  auditRetentionDays: number;
  telemetryRetentionDays: number;
}

const defaults: SettingsData = {
  displayName: 'Amelia Rahman',
  jobTitle: 'Security Administrator',
  email: 'amelia.rahman@aisec.institute.internal',
  profilePreferences: { timezone: '(UTC+08:00) Kuala Lumpur', language: 'English (UK)' },
  security: {
    mfa: true, realTimeMonitoring: true, automaticInvestigation: true,
    criticalEmailNotifications: true, destructiveActionConfirmation: true,
    tamperProtection: true, readOnlyAnalystMode: false,
  },
  heartbeat: { agentIntervalSeconds: 30, offlineThresholdSeconds: 90, sessionTimeoutMinutes: 30, commandTimeoutSeconds: 120 },
  thresholds: {
    failedLogons: 5, fileModificationsPerMinute: 120, outboundConnectionsPerMinute: 250,
    criticalEscalationMinutes: 10, minimumConfidencePercent: 85, alertRetentionDays: 180,
    suppressDuplicates: true, aggressivePrivilegedAccountHeuristics: true,
  },
  agent: {
    channel: 'Stable',
    automaticUpdate: 'Enabled (maintenance window 02:00–04:00)',
    telemetryProfile: 'Balanced (process, file, network, script, logon)',
    localBufferMb: 512, processCreationEvents: true, scriptBlockLogging: true,
    networkConnectionMetadata: true, removableMediaMonitoring: true,
  },
  auditRetentionDays: 365,
  telemetryRetentionDays: 90,
};

const labels: Record<string, string> = {
  mfa: 'Require multi-factor authentication', realTimeMonitoring: 'Real-time monitoring',
  automaticInvestigation: 'Automatic threat investigation', criticalEmailNotifications: 'Email notifications for critical alerts',
  destructiveActionConfirmation: 'Require confirmation for destructive actions', tamperProtection: 'Tamper protection',
  readOnlyAnalystMode: 'Read-only analyst mode', suppressDuplicates: 'Suppress duplicate detections',
  aggressivePrivilegedAccountHeuristics: 'Aggressive heuristics for privileged accounts',
  processCreationEvents: 'Process creation events', scriptBlockLogging: 'Script block logging',
  networkConnectionMetadata: 'Network connection metadata', removableMediaMonitoring: 'Removable media monitoring',
};

const descriptions: Record<string, string> = {
  mfa: 'Enforce a second factor for every administrator sign-in.',
  realTimeMonitoring: 'Stream detections into the incident queue as they arrive.',
  automaticInvestigation: 'Auto-enrich new critical alerts with related events.',
  criticalEmailNotifications: 'Notify the on-call security mailbox immediately.',
  destructiveActionConfirmation: 'Confirm before quarantine or isolation actions.',
  tamperProtection: 'Prevent local users from stopping or removing the agent service.',
  readOnlyAnalystMode: 'Restrict response actions to view-only for analysts.',
  suppressDuplicates: 'Correlate repeated detections on the same host into one alert.',
  aggressivePrivilegedAccountHeuristics: 'Lower thresholds for privileged accounts.',
  processCreationEvents: 'Capture command lines for new processes.',
  scriptBlockLogging: 'Capture PowerShell and WMI script content.',
  networkConnectionMetadata: 'Record destination, port, and owning process.',
  removableMediaMonitoring: 'Log USB storage mount and file copy activity.',
};

const sections = [
  ['profile', 'Administrator profile'], ['security', 'Security preferences'],
  ['heartbeat', 'Heartbeat & timeouts'], ['thresholds', 'Alert thresholds'],
  ['agent', 'Agent configuration'], ['system', 'System information & retention'],
] as const;

function Field({ label, value, onChange, type = 'text', min, max }: {
  label: string; value: string | number; onChange: (value: string) => void;
  type?: string; min?: number; max?: number;
}) {
  return <label className="flex flex-col gap-1.5 text-sm font-medium text-navy-700">
    {label}
    <input type={type} value={value} min={min} max={max} onChange={(event) => onChange(event.target.value)}
      className="w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-sm text-navy-800 focus:border-aisec-400 focus:outline-none focus:ring-2 focus:ring-aisec-100" />
  </label>;
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="rounded-xl border border-navy-200 bg-white shadow-card">
    <h2 className="border-b border-navy-100 px-6 py-4 text-sm font-semibold text-navy-900">{title}</h2>
    <div className="space-y-4 px-6 py-5">{children}</div>
  </section>;
}

export default function Settings({ onNavigate }: { onNavigate: (page: PageKey) => void }) {
  const [settings, setSettings] = useState<SettingsData>(defaults);
  const [active, setActive] = useState<(typeof sections)[number][0]>('profile');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    let mounted = true;
    loadAdminSettings(defaults)
      .then((loaded) => { if (mounted) setSettings(loaded); })
      .catch((error: unknown) => { if (mounted) setNotice(error instanceof Error ? error.message : 'Could not load settings.'); })
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; if (timer.current) clearTimeout(timer.current); };
  }, []);

  const updateTop = (key: 'displayName' | 'jobTitle' | 'email', value: string) => setSettings((current) => ({ ...current, [key]: value }));
  const updateMap = (group: 'profilePreferences' | 'security' | 'heartbeat' | 'thresholds' | 'agent', key: string, value: string | number | boolean) =>
    setSettings((current) => ({ ...current, [group]: { ...current[group], [key]: value } }));

  const showNotice = (message: string) => {
    setNotice(message);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setNotice(''), 3500);
  };

  const save = async () => {
    setSaving(true);
    try {
      await saveAdminSettings(settings);
      showNotice('Settings saved successfully.');
    } catch (error) {
      showNotice(error instanceof Error ? `Save failed: ${error.message}` : 'Save failed. Check your Supabase connection.');
    } finally { setSaving(false); }
  };

  const reset = () => setSettings(structuredClone(defaults));
  const numberField = (group: 'heartbeat' | 'thresholds' | 'agent', key: string, label: string, min: number, max: number) => (
    <Field key={key} label={label} type="number" min={min} max={max} value={settings[group][key] as number}
      onChange={(raw) => updateMap(group, key, Math.max(min, Math.min(max, Number(raw))))} />
  );
  const toggleFields = (group: 'security' | 'thresholds' | 'agent') => Object.entries(settings[group])
    .filter(([, value]) => typeof value === 'boolean')
    .map(([key, enabled]) => <div key={key} className="flex items-center justify-between gap-5 border-b border-navy-50 py-3 last:border-0">
      <div><div className="text-sm font-semibold text-navy-800">{labels[key] ?? key}</div><div className="text-xs text-navy-400">{descriptions[key] ?? ''}</div></div>
      <Toggle enabled={enabled as boolean} onChange={() => updateMap(group, key, !enabled)} />
    </div>);

  const activeSection = active;
  return <Layout active="settings" onNavigate={onNavigate} title="Settings" subtitle="Edit administrator preferences and configuration.">
    <div className="mb-5 flex justify-end gap-3">
      <Button variant="outline" onClick={reset} disabled={loading || saving}><RotateCcw size={15} /> Reset defaults</Button>
      <Button onClick={save} disabled={loading || saving}>{saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />} Save changes</Button>
    </div>
    <div className="mb-6 flex items-start gap-3 rounded-xl border border-aisec-200 bg-aisec-50 px-4 py-3 text-sm text-aisec-800">
      <Info size={18} className="mt-0.5 shrink-0 text-aisec-600" />
      <p>Settings save to your signed-in Supabase account. In demo mode without Supabase, they save only in this browser. Saving these values does not apply policies to endpoint agents.</p>
    </div>
    {notice && <div role="status" className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">{notice}</div>}
    {loading ? <div className="flex items-center gap-2 py-12 text-sm text-navy-500"><Loader2 className="animate-spin" size={18} /> Loading settings…</div> :
      <div className="flex flex-col gap-6 lg:flex-row">
        <nav className="flex gap-1 overflow-x-auto lg:w-64 lg:flex-col">{sections.map(([id, title]) =>
          <button key={id} onClick={() => setActive(id)} className={`shrink-0 rounded-xl px-4 py-3 text-left text-sm font-medium ${active === id ? 'bg-white text-aisec-700 shadow-card' : 'text-navy-500 hover:bg-white/60'}`}>{title}</button>)}</nav>
        <div className="min-w-0 flex-1 space-y-5">
          {activeSection === 'profile' && <Card title="Administrator profile">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Display name" value={settings.displayName} onChange={(v) => updateTop('displayName', v)} />
              <Field label="Job title" value={settings.jobTitle} onChange={(v) => updateTop('jobTitle', v)} />
              <Field label="Email address (profile contact)" value={settings.email} onChange={(v) => updateTop('email', v)} />
              <label className="flex flex-col gap-1.5 text-sm font-medium text-navy-700">Time zone<select value={settings.profilePreferences.timezone} onChange={(e) => updateMap('profilePreferences', 'timezone', e.target.value)} className="rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-sm">{['(UTC+00:00) London','(UTC+01:00) Berlin','(UTC+05:30) Mumbai','(UTC+08:00) Kuala Lumpur','(UTC+10:00) Sydney'].map((x) => <option key={x}>{x}</option>)}</select></label>
              <label className="flex flex-col gap-1.5 text-sm font-medium text-navy-700">Console language<select value={settings.profilePreferences.language} onChange={(e) => updateMap('profilePreferences', 'language', e.target.value)} className="rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-sm">{['English (UK)','English (US)','Bahasa Malaysia','日本語'].map((x) => <option key={x}>{x}</option>)}</select></label>
            </div>
          </Card>}
          {activeSection === 'security' && <Card title="Security preferences">{toggleFields('security')}</Card>}
          {activeSection === 'heartbeat' && <Card title="Heartbeat & timeouts"><div className="grid gap-4 sm:grid-cols-2">
            {numberField('heartbeat','agentIntervalSeconds','Agent heartbeat interval (seconds)',10,300)}
            {numberField('heartbeat','offlineThresholdSeconds','Offline threshold (seconds)',30,600)}
            {numberField('heartbeat','sessionTimeoutMinutes','Console session timeout (minutes)',5,480)}
            {numberField('heartbeat','commandTimeoutSeconds','Command timeout (seconds)',10,600)}
          </div></Card>}
          {activeSection === 'thresholds' && <Card title="Alert thresholds"><div className="grid gap-4 sm:grid-cols-2">
            {numberField('thresholds','failedLogons','Failed logon attempts',1,100)}
            {numberField('thresholds','fileModificationsPerMinute','File modifications per minute',10,10000)}
            {numberField('thresholds','outboundConnectionsPerMinute','Outbound connections per minute',10,5000)}
            {numberField('thresholds','criticalEscalationMinutes','Critical escalation timer (minutes)',1,1440)}
            {numberField('thresholds','minimumConfidencePercent','Minimum confidence (%)',1,100)}
            {numberField('thresholds','alertRetentionDays','Alert retention (days)',30,3650)}
          </div><div className="pt-3">{toggleFields('thresholds')}</div></Card>}
          {activeSection === 'agent' && <Card title="Agent configuration"><div className="grid gap-4 sm:grid-cols-2">
            {(['channel','automaticUpdate','telemetryProfile'] as const).map((key) => {
              const options = key === 'channel' ? ['Stable','Beta','Insider'] : key === 'automaticUpdate' ? ['Enabled (maintenance window 02:00–04:00)','Disabled','Notify only'] : ['Minimal (process, network)','Balanced (process, file, network, script, logon)','Full (all telemetry sources)'];
              return <label key={key} className="flex flex-col gap-1.5 text-sm font-medium text-navy-700">{{channel:'Agent channel',automaticUpdate:'Automatic agent update',telemetryProfile:'Telemetry collection profile'}[key]}<select value={settings.agent[key] as string} onChange={(e) => updateMap('agent',key,e.target.value)} className="rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-sm">{options.map((x) => <option key={x}>{x}</option>)}</select></label>;
            })}
            {numberField('agent','localBufferMb','Local telemetry buffer (MB)',64,4096)}
          </div><div className="pt-3">{toggleFields('agent')}</div></Card>}
          {activeSection === 'system' && <Card title="Data retention"><div className="grid gap-4 sm:grid-cols-2">
            <Field label="Audit log retention (days)" type="number" min={30} max={3650} value={settings.auditRetentionDays} onChange={(v) => setSettings((s) => ({...s,auditRetentionDays:Math.max(30,Math.min(3650,Number(v)))}))} />
            <Field label="Telemetry retention (days)" type="number" min={7} max={3650} value={settings.telemetryRetentionDays} onChange={(v) => setSettings((s) => ({...s,telemetryRetentionDays:Math.max(7,Math.min(3650,Number(v)))}))} />
          </div><p className="text-xs text-navy-400">System health and product information remain demonstration data until connected to real services.</p></Card>}
        </div>
      </div>}
    {notice.includes('successfully') && <div className="sr-only"><CheckCircle2 /> Saved</div>}
  </Layout>;
}
