// Build the assistant page with browser DOM elements instead of React components.
// The el() helper writes all changing text with textContent so server text stays plain text.
// The UI uses the live API by default. Demo mode is an explicit local preview option.
import './assistant.css';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '');
const MOCK_MODE = import.meta.env.VITE_ASSISTANT_MOCK_MODE === 'true';
const TASKS = [
  { key: 'explain-alert', title: 'Explain Security Alert', description: 'Why an alert was triggered and its supporting evidence.', icon: 'shield' },
  { key: 'endpoint-insights', title: 'Endpoint Security Insights', description: 'Endpoint status, agent health and relevant alerts.', icon: 'monitor' },
  { key: 'threat-summary', title: 'Threat Activity Summary', description: 'Recorded security activity for a selected period.', icon: 'activity' },
  { key: 'quarantine-guidance', title: 'Quarantine & Restoration Guidance', description: 'Quarantine evidence and restoration considerations.', icon: 'archive' },
];
const SEVERITY_CLASSES = {
  critical: 'ai-assistant-severity-critical',
  high: 'ai-assistant-severity-high',
  medium: 'ai-assistant-severity-medium',
  low: 'ai-assistant-severity-low',
  info: 'ai-assistant-severity-info',
};
const ATTENTION_CLASSES = {
  high: 'ai-assistant-attention-high',
  elevated: 'ai-assistant-attention-elevated',
  low: 'ai-assistant-attention-low',
};
const HEALTH = ['All', 'Healthy', 'Needs Attention', 'Critical', 'Offline'];
const MOCK_DATA = {
  evidence_source: 'demo',
  alerts: [
    { id: 'ALR-2041', severity: 'Critical', title: 'Ransomware behaviour detected', endpoint: 'FIN-WS-014', detected: '2026-12-03T08:35:00Z', status: 'Open', detectionRule: 'More than 200 files were renamed in 60 seconds', process: 'invoice.exe', parentProcess: 'explorer.exe', file: 'C:\\Users\\jdoe\\Downloads\\invoice.exe', hash: 'demo-hash-2041', eventIds: ['EVT-1001', 'EVT-1002'], user: 'FIN\\jdoe' },
    { id: 'ALR-2040', severity: 'High', title: 'Suspicious PowerShell execution', endpoint: 'HR-WS-007', detected: '2026-12-03T07:20:00Z', status: 'Investigating', detectionRule: 'PowerShell launched with an encoded command', process: 'powershell.exe', commandLine: 'powershell.exe -NoProfile -enc SGVsbG8=', eventIds: ['EVT-1004'] },
    { id: 'ALR-2039', severity: 'High', title: 'Unauthorised registry modification', endpoint: 'OPS-WS-002', detected: '2026-12-03T06:30:00Z', status: 'Investigating', detectionRule: 'A new value was written under a registry Run key', registryKey: 'HKLM\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Run\\MaliciousEntry', eventIds: ['EVT-1005'] },
    { id: 'ALR-2038', severity: 'Medium', title: 'Anomalous network beaconing', endpoint: 'ACC-WS-021', detected: '2026-12-02T14:35:00Z', status: 'Open', process: 'rundll32.exe', remoteAddress: '198.51.100.42:4444', file: 'C:\\ProgramData\\tmp\\agent.dll', eventIds: ['EVT-1007'] },
    { id: 'ALR-2037', severity: 'Medium', title: 'Credential dumping attempt blocked', endpoint: 'DEV-WS-005', detected: '2026-12-01T10:35:00Z', status: 'Resolved' },
    { id: 'ALR-2036', severity: 'High', title: 'Scheduled task created by script', endpoint: 'SALES-WS-011', detected: '2026-11-30T10:35:00Z', status: 'Open', detectionRule: 'Scheduled task created from a user-writable folder', process: 'cmd.exe', file: 'C:\\Users\\public\\create_tn.bat' },
    { id: 'ALR-2035', severity: 'Critical', title: 'Attempt to stop the protection agent blocked', endpoint: 'SALES-WS-011', detected: '2026-11-30T08:35:00Z', status: 'Open', detectionRule: 'Tamper protection blocked a service stop request', process: 'sc.exe' },
  ],
  endpoints: [
    { id: 'EP-9821', hostname: 'FIN-WS-014', department: 'Finance', status: 'Critical', agentHealth: 'Critical', openAlerts: 3, os: 'Windows 11 Pro 23H2', agentVersion: '3.2.1', lastHeartbeat: '2 min ago' },
    { id: 'EP-9818', hostname: 'HR-WS-007', department: 'Human Resources', status: 'Warning', agentHealth: 'Needs Attention', openAlerts: 2, os: 'Windows 11 Pro 23H2', agentVersion: '3.2.1', lastHeartbeat: '1 min ago' },
    { id: 'EP-9803', hostname: 'OPS-WS-002', department: 'Operations', status: 'Warning', agentHealth: 'Needs Attention', openAlerts: 1, os: 'Windows 10 Pro 22H2', agentVersion: '3.2.0', lastHeartbeat: '3 min ago' },
    { id: 'EP-9835', hostname: 'ACC-WS-021', department: 'Accounting', status: 'Active', agentHealth: 'Healthy', openAlerts: 1, os: 'Windows 11 Pro 23H2', agentVersion: '3.2.1', lastHeartbeat: '1 min ago' },
    { id: 'EP-9809', hostname: 'DEV-WS-005', department: 'Engineering', status: 'Active', agentHealth: 'Healthy', openAlerts: 0, os: 'Windows 11 Pro 23H2', agentVersion: '3.2.1', lastHeartbeat: '2 min ago' },
    { id: 'EP-9826', hostname: 'SALES-WS-011', department: 'Sales', status: 'Warning', agentHealth: 'Offline', openAlerts: 3, os: 'Windows 10 Pro 22H2', agentVersion: '3.1.8', lastHeartbeat: '47 min ago' },
  ],
  quarantine: [
    { id: 'R-3008', file: 'invoice.exe', path: 'C:\\Users\\jdoe\\Downloads\\invoice.exe', endpoint: 'FIN-WS-014', requester: 'FIN\\jdoe', status: 'Request Restore', threat: 'Malicious File', threatType: 'Suspicious behavior', severity: 'High', size: '2.4 MB', hash: 'demo-hash-2041', relatedAlertId: 'ALR-2041', restoreReason: 'User says this is a supplier invoice they need.', restorationHistory: [{ action: 'Quarantined automatically', by: 'AISecAgent', at: '2026-12-03T08:36:00Z' }, { action: 'Restore requested', by: 'FIN\\jdoe', at: '2026-12-03T08:45:00Z' }] },
    { id: 'R-3007', file: 'MaliciousEntry', path: 'HKLM\\...\\Run\\MaliciousEntry', endpoint: 'OPS-WS-002', requester: 'OPS\\tsok', status: 'Request Restore', threat: 'Registry Modification', threatType: 'Persistence', severity: 'High', relatedAlertId: 'ALR-2039', restorationHistory: [{ action: 'Quarantined automatically', by: 'AISecAgent', at: '2026-12-03T06:31:00Z' }] },
    { id: 'R-3006', file: 'powershell.exe', path: 'C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe', endpoint: 'HR-WS-007', requester: 'HR\\mlee', status: 'Quarantine', threat: 'Command Injection', threatType: 'Encoded command', severity: 'High', relatedAlertId: 'ALR-2040', restorationHistory: [] },
  ],
};

const SVG = {
  shield: 'M12 3 19 6v5c0 4.5-2.9 8.5-7 10-4.1-1.5-7-5.5-7-10V6l7-3Z',
  monitor: 'M3 4h18v13H3z M8 21h8 M12 17v4',
  activity: 'M3 12h4l3-8 4 16 3-8h4',
  archive: 'M3 4h18v4H3z M5 8v12h14V8 M10 12h4',
  search: 'm20 20-4.5-4.5 M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0',
  alert: 'M12 3 2.8 20h18.4L12 3Z M12 9v5 M12 17h.01',
  clock: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z M12 6v6l4 2',
};

function el(tag, className = '', value) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (value !== undefined) node.textContent = String(value);
  return node;
}
function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }
function icon(name, className = 'ai-assistant-icon') {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('class', className); svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor'); svg.setAttribute('stroke-width', '1.8'); svg.setAttribute('stroke-linecap', 'round'); svg.setAttribute('stroke-linejoin', 'round'); svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path'); path.setAttribute('d', SVG[name] || SVG.shield); svg.append(path); return svg;
}
function isObject(value) { return typeof value === 'object' && value !== null && !Array.isArray(value); }
function stringArray(value) { return Array.isArray(value) && value.every((item) => typeof item === 'string'); }
function cited(value) { return Array.isArray(value) && value.every((item) => isObject(item) && typeof item.path === 'string' && typeof item.value === 'string'); }
function points(value, titleKey, sourceRequired) {
  return Array.isArray(value) && value.length > 0 && value.every((item) => isObject(item) && typeof item[titleKey] === 'string' && typeof item.detail === 'string' && cited(item.sources) && (!sourceRequired || item.sources.length > 0));
}
function validateEnvelope(result, task) {
  if (!isObject(result) || result.task !== task || !['explained', 'insufficient_evidence'].includes(result.status)) return false;
  if (!isObject(result.subject) || typeof result.subject.type !== 'string' || typeof result.subject.label !== 'string' || !stringArray(result.subject.ids)) return false;
  if (!['demo', 'database'].includes(result.evidence_source) || !isObject(result.recorded_evidence) || !stringArray(result.missing_fields) || !stringArray(result.notes) || typeof result.generated_at !== 'string') return false;
  if (result.attention !== null && (!isObject(result.attention) || !['high', 'elevated', 'low'].includes(result.attention.level) || typeof result.attention.label !== 'string' || !stringArray(result.attention.reasons))) return false;
  if (result.status === 'insufficient_evidence') return result.answer === null && typeof result.insufficient_reason === 'string';
  if (typeof result.model !== 'string' || typeof result.provider !== 'string' || (result.fallback_reason !== null && typeof result.fallback_reason !== 'string')) return false;
  const answer = result.answer;
  if (!isObject(answer) || !stringArray(answer.limitations)) return false;
  if (result.format === 'text') return typeof answer.text === 'string';
  if (result.format === 'alert') return typeof answer.summary === 'string' && isObject(answer.trigger) && typeof answer.trigger.intro === 'string' && points(answer.trigger.points, 'label', true) && isObject(answer.risk) && ['critical', 'high', 'medium', 'low', 'info'].includes(answer.risk.concern) && typeof answer.risk.headline === 'string' && typeof answer.risk.assessment === 'string';
  if (result.format === 'quarantine') return typeof answer.summary === 'string' && isObject(answer.restoration) && ['high_risk', 'needs_verification', 'lower_risk'].includes(answer.restoration.rating) && typeof answer.restoration.assessment === 'string' && points(answer.considerations, 'label', false) && typeof answer.recommendation === 'string';
  if (result.format === 'briefing') return typeof answer.overview === 'string' && typeof answer.assessment === 'string' && Array.isArray(answer.highlights) && answer.highlights.length > 0 && answer.highlights.every((item) => isObject(item) && typeof item.title === 'string' && typeof item.detail === 'string' && ['critical', 'high', 'medium', 'low', 'info'].includes(item.concern) && cited(item.sources) && item.sources.length > 0);
  return false;
}

function mockResult(task, params) {
  const common = { status: 'explained', task, evidence_source: 'demo', missing_fields: [], notes: [], generated_at: new Date().toISOString(), model: 'Demo response', provider: 'mock', fallback_reason: null, insufficient_reason: null };
  if (task === 'explain-alert') {
    const alert = MOCK_DATA.alerts.find((item) => item.id === params.alertId) || MOCK_DATA.alerts[0];
    return { ...common, format: 'alert', subject: { type: 'alert', ids: [alert.id], label: `${alert.id} · ${alert.title}` }, recorded_evidence: { alert }, attention: { level: 'high', label: 'High attention required', reasons: ['A critical alert is recorded in this demo record.'] }, answer: { summary: `${alert.title} was recorded on ${alert.endpoint}.`, trigger: { intro: 'The alert was triggered by recorded activity:', points: [{ label: 'Detection rule', detail: alert.detectionRule, sources: [{ path: `alert[${alert.id}].detectionRule`, value: alert.detectionRule }] }] }, risk: { concern: 'high', headline: 'Potential security threat', assessment: 'This demo evidence warrants review; it does not prove malicious activity.' }, limitations: ['Demo data only; confirm against your security records.'] } };
  }
  if (task === 'endpoint-insights') {
    const endpoints = MOCK_DATA.endpoints.filter((item) => params.endpointIds.includes(item.id));
    const first = endpoints[0] || MOCK_DATA.endpoints[0];
    return { ...common, format: 'briefing', subject: { type: 'endpoints', ids: params.endpointIds, label: endpoints.length === 1 ? first.hostname : `${endpoints.length} endpoints` }, recorded_evidence: { endpoints }, attention: { level: 'high', label: 'High attention required', reasons: ['A demo endpoint has critical health.'] }, answer: { overview: 'Recorded demo endpoint status is available for review.', highlights: [{ title: first.hostname, concern: 'high', detail: `Agent health is ${first.agentHealth}.`, sources: [{ path: `endpoints[${first.id}].agentHealth`, value: first.agentHealth }] }], assessment: 'Review recorded endpoint health and related alerts first.', limitations: ['Demo data only; confirm against your security records.'] } };
  }
  if (task === 'threat-summary') {
    return { ...common, format: 'briefing', subject: { type: 'period', ids: params.endpointIds, label: `${params.from.slice(0, 10)} → ${params.to.slice(0, 10)}` }, recorded_evidence: { period: { from: params.from, to: params.to }, counts: { alerts: 2, events: 3 } }, attention: { level: 'elevated', label: 'Attention recommended', reasons: ['Two demo alerts were recorded for the selected period.'] }, answer: { overview: 'Recorded demo activity includes critical and high-severity alerts.', highlights: [{ title: 'Recent alerts', concern: 'high', detail: 'Two demo alerts were recorded in the selected period.', sources: [{ path: 'counts.alerts', value: '2' }] }], assessment: 'Review the listed alerts and activity for the selected scope.', limitations: ['Demo data only; confirm against your security records.'] } };
  }
  const item = MOCK_DATA.quarantine[0];
  return { ...common, format: 'quarantine', subject: { type: 'quarantine', ids: [item.id], label: `${item.id} · ${item.file}` }, recorded_evidence: { quarantine_item: item }, attention: null, answer: { summary: `${item.file} was quarantined for a recorded demo threat.`, restoration: { rating: 'needs_verification', assessment: 'Verify the recorded evidence before considering restoration.' }, considerations: [{ label: 'Restore reason', detail: 'The request reason is a claim that needs independent verification.', sources: [{ path: `quarantine_item[${item.id}].restoreReason`, value: item.restoreReason }] }], recommendation: 'Keep the item quarantined until verification is complete. A human administrator makes the decision.', limitations: ['Demo data only; confirm against your security records.'] } };
}

function dateLabel(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) || String(value).startsWith('Demo') ? String(value || 'Date not recorded') : date.toLocaleString(undefined, { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}
function severityClass(value) {
  const key = String(value || 'info').toLowerCase();
  return `ai-assistant-severity ${SEVERITY_CLASSES[key] || SEVERITY_CLASSES.info}`;
}
function appendText(parent, tag, className, value) { const node = el(tag, className, value); parent.append(node); return node; }
function fieldList(record, excluded = []) {
  const dl = el('dl', 'ai-assistant-field-list');
  Object.entries(record || {}).forEach(([key, value]) => {
    if (excluded.includes(key)) return;
    if (value === null || value === undefined || value === '') return;
    const row = el('div', 'ai-assistant-field-row');
    row.append(el('dt', 'ai-assistant-field-label', key.replace(/([A-Z])/g, ' $1')));
    row.append(el('dd', 'ai-assistant-field-value', typeof value === 'object' ? JSON.stringify(value) : String(value)));
    dl.append(row);
  });
  if (!dl.childElementCount) dl.append(el('p', 'ai-assistant-muted', 'No further details were recorded.'));
  return dl;
}
function renderCitations(container, sources) {
  if (!sources.length) return;
  const line = el('p', 'ai-assistant-cited');
  line.append(el('strong', '', 'Recorded: '));
  line.append(document.createTextNode(sources.map((source) => `${source.path} = ${source.value}`).join(' · ')));
  container.append(line);
}

export function mountAiAssistant(root, accessToken) {
  const controller = new AbortController();
  const histories = new Map();
  const inFlight = new Set();
  const handlers = [];
  let activeTask = TASKS[0].key;
  let data = { alerts: MOCK_DATA.alerts, endpoints: MOCK_DATA.endpoints, quarantine: MOCK_DATA.quarantine };

  while (root.firstChild) root.removeChild(root.firstChild);
  root.className = 'ai-assistant-root';
  const shell = el('section', 'ai-assistant-shell');
  shell.setAttribute('aria-label', 'AI Security Assistant');
  const intro = el('div', 'ai-assistant-intro');
  const introText = el('div', 'ai-assistant-intro-copy');
  introText.append(el('h2', 'ai-assistant-intro-title', 'AI Security Assistant'), el('p', 'ai-assistant-intro-text', 'Uses only recorded security data. It offers interpretation and suggestions for you to review, and cannot approve restoration, release or delete files, or change any endpoint.'));
  intro.append(icon('shield', 'ai-assistant-intro-icon'), introText, el('span', 'ai-assistant-demo-badge', 'Demo data'));
  if (MOCK_MODE) {
    const previewTools = el('div', 'ai-assistant-preview-tools');
    const stateSelect = makeSelect(
      [['normal', 'Normal'], ['loading', 'Loading'], ['error', 'Error'], ['empty', 'Empty'], ['insufficient', 'Insufficient evidence']],
      'Preview assistant state',
    );
    const previewButton = el('button', 'ai-assistant-preview-button', 'Preview state');
    previewButton.type = 'button';
    listen(previewButton, 'click', () => showStatePreview(stateSelect.value));
    previewTools.append(stateSelect, previewButton);
    intro.append(previewTools);
  }
  const tabs = el('div', 'ai-assistant-tabs'); tabs.setAttribute('role', 'tablist'); tabs.setAttribute('aria-label', 'Assistant options');
  const workspace = el('div', 'ai-assistant-workspace');
  const left = el('aside', 'ai-assistant-left'); left.setAttribute('aria-label', 'Task records');
  const right = el('main', 'ai-assistant-right'); right.id = 'ai-assistant-tabpanel'; right.setAttribute('role', 'tabpanel'); right.setAttribute('aria-live', 'polite');
  workspace.append(left, right);
  shell.append(intro, tabs, workspace);
  root.append(shell);

  function listen(node, eventName, handler) { node.addEventListener(eventName, handler); handlers.push(() => node.removeEventListener(eventName, handler)); }
  function on(node, eventName, handler) { node.addEventListener(eventName, handler); return handler; }
  function historyId(task, key) { return `${task}:${key}`; }
  function setError(target, message, retry) {
    clear(target);
    const card = el('section', 'ai-assistant-error'); card.setAttribute('role', 'alert');
    card.append(icon('alert', 'ai-assistant-state-icon'), el('div', 'ai-assistant-error-copy'));
    card.querySelector('.ai-assistant-error-copy').append(el('h3', 'ai-assistant-error-title', 'The AI analysis could not be generated'), el('p', 'ai-assistant-error-message', message));
    if (retry) { const button = el('button', 'ai-assistant-retry', 'Retry'); button.type = 'button'; listen(button, 'click', retry); card.append(button); }
    target.append(card);
  }
  function setLoading(target, label) { clear(target); const status = el('div', 'ai-assistant-loading'); status.setAttribute('role', 'status'); status.append(el('span', 'ai-assistant-spinner'), el('p', 'ai-assistant-loading-text', label)); target.append(status); }
  function setEmpty(title, explanation, iconName = 'shield') {
    const box = el('div', 'ai-assistant-empty-state');
    box.append(icon(iconName, 'ai-assistant-empty-icon'), el('h3', 'ai-assistant-empty-title', title), el('p', 'ai-assistant-empty-text', explanation));
    return box;
  }
  function apiError(status, body) {
    if (status === 401) return 'Your Keycloak sign-in is not valid. Sign in again to use the AI Assistant.';
    if (status === 403) return 'Your account does not have permission to use the AI Assistant.';
    if (isObject(body) && typeof body.message === 'string') return body.message;
    return isObject(body) && isObject(body.error) && typeof body.error.message === 'string' ? body.error.message : `The AI Assistant returned an error (HTTP ${status}).`;
  }
  const api = {
    paths: {
      data: `${API_BASE_URL}/ai/data`,
      'explain-alert': `${API_BASE_URL}/ai/explain-alert`,
      'endpoint-insights': `${API_BASE_URL}/ai/endpoint-insights`,
      'threat-summary': `${API_BASE_URL}/ai/threat-summary`,
      'quarantine-guidance': `${API_BASE_URL}/ai/quarantine-guidance`,
    },
    async request(route, options = {}) {
      if (MOCK_MODE) {
        await new Promise((resolve) => setTimeout(resolve, options.mockDelay ?? 350));
        if (controller.signal.aborted) throw new DOMException('Aborted', 'AbortError');
        if (route === api.paths.data) return { evidence_source: 'demo', alerts: data.alerts, endpoints: data.endpoints, quarantine: data.quarantine };
        if (options.mockScenario === 'error') throw Object.assign(new Error('Demo error: the assistant service is temporarily unavailable.'), { retryable: true });
        if (options.mockScenario === 'insufficient') return mockInsufficient(options.task, options.params);
        return mockResult(options.task, options.params);
      }
      const headers = { Accept: 'application/json', ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}) };
      let response;
      try {
        response = await fetch(route, { method: options.method || 'GET', headers, body: options.body ? JSON.stringify(options.body) : undefined, signal: controller.signal });
      } catch (error) {
        if (error?.name === 'AbortError') throw error;
        throw Object.assign(new Error('Cannot reach the Assistant API. Confirm the backend is running, then retry.'), { retryable: true });
      }
      let payload = null; try { payload = await response.json(); } catch { /* malformed body gets a safe HTTP error below */ }
      if (!response.ok || !isObject(payload) || payload.success !== true) {
        const message = response.ok ? 'The API returned an invalid response.' : apiError(response.status, payload);
        throw Object.assign(new Error(message), { status: response.status, retryable: response.status >= 500 || response.status === 429 });
      }
      return payload.data;
    },
    data() { return this.request(this.paths.data); },
    task(task, params, mockScenario) { return this.request(this.paths[task], { method: 'POST', task, params, body: params, mockScenario }); },
  };
  function mockInsufficient(task, params) {
    const common = { task, status: 'insufficient_evidence', format: task === 'explain-alert' ? 'alert' : task === 'quarantine-guidance' ? 'quarantine' : 'briefing', subject: { type: 'demo', ids: [], label: 'Demo selection' }, evidence_source: 'demo', recorded_evidence: {}, missing_fields: ['supporting evidence'], notes: [], attention: null, generated_at: new Date().toISOString(), answer: null, model: null, provider: null, fallback_reason: null, insufficient_reason: 'The mock scenario has no supporting evidence, so no AI analysis is generated.' };
    if (task === 'explain-alert') common.subject.ids = [params.alertId];
    return common;
  }
  function showStatePreview(state) {
    if (state === 'normal') { renderTask(); return; }
    if (state === 'loading') { setLoading(right, 'Analysing recorded security evidence…'); return; }
    if (state === 'error') {
      setError(right, 'Preview error: example retry state.', () => {
        setLoading(right, 'Retrying the demo analysis…');
        window.setTimeout(() => { if (!controller.signal.aborted) showStatePreview('normal'); }, 500);
      });
      return;
    }
    if (state === 'empty') { clearRight(); right.append(setEmpty('No matching records', 'This preview shows the empty-results state for the current task.')); return; }
    if (state === 'insufficient') { renderResult(mockInsufficient(activeTask, {})); return; }
  }

  function cardSection(className, title, iconName) {
    const section = el('section', className);
    const heading = el('div', 'ai-assistant-section-header');
    heading.append(icon(iconName, 'ai-assistant-section-icon'), el('h3', 'ai-assistant-section-title', title));
    section.append(heading); return section;
  }
  function renderRecorded(title, record, excluded = []) {
    const section = cardSection('ai-assistant-recorded', title, 'archive');
    section.append(fieldList(record, excluded)); return section;
  }
  function renderDataGaps(result) {
    const answerLimitations = isObject(result.answer) && Array.isArray(result.answer.limitations) ? result.answer.limitations : [];
    const gaps = [...(Array.isArray(result.missing_fields) ? result.missing_fields.map((field) => `Not recorded: ${field}`) : []), ...(Array.isArray(result.notes) ? result.notes : []), ...answerLimitations];
    if (!gaps.length) return null;
    const box = el('section', 'ai-assistant-gaps'); box.append(el('h4', 'ai-assistant-section-title', 'Data gaps'));
    const list = el('ul', 'ai-assistant-gap-list'); gaps.forEach((gap) => list.append(el('li', 'ai-assistant-gap-item', gap))); box.append(list); return box;
  }
  function renderAnswer(result) {
    if (result.attention) {
      const box = el('section', `ai-assistant-attention ${ATTENTION_CLASSES[result.attention.level]}`);
      box.append(icon('alert', 'ai-assistant-state-icon'), el('div', 'ai-assistant-attention-copy'));
      const copy = box.querySelector('.ai-assistant-attention-copy'); copy.append(el('h3', 'ai-assistant-attention-title', result.attention.label));
      const reasons = el('ul', 'ai-assistant-attention-reasons'); result.attention.reasons.forEach((reason) => reasons.append(el('li', 'ai-assistant-attention-reason', reason))); copy.append(reasons); right.append(box);
    }
    const card = cardSection('ai-assistant-answer', result.format === 'briefing' ? 'AI briefing' : 'AI analysis', 'activity');
    card.append(el('p', 'ai-assistant-ai-label', 'AI-generated · verify before acting'));
    const answer = result.answer;
    if (result.format === 'text') {
      card.append(el('h4', 'ai-assistant-answer-heading', 'Analysis'), el('p', 'ai-assistant-answer-text', answer.text));
    } else if (result.format === 'alert') {
      card.append(el('h4', 'ai-assistant-answer-heading', 'Summary'), el('p', 'ai-assistant-answer-text', answer.summary));
      card.append(el('h4', 'ai-assistant-answer-heading', 'Why this alert was triggered'), el('p', 'ai-assistant-answer-text', answer.trigger.intro));
      const points = el('ul', 'ai-assistant-point-list'); answer.trigger.points.forEach((point) => { const li = el('li', 'ai-assistant-point-item'); li.append(el('strong', 'ai-assistant-point-label', `${point.label}: `), document.createTextNode(point.detail)); renderCitations(li, point.sources); points.append(li); }); card.append(points);
      card.append(el('h4', 'ai-assistant-answer-heading', 'Risk assessment'), el('span', severityClass(answer.risk.concern), answer.risk.concern), el('p', 'ai-assistant-answer-text', `${answer.risk.headline}. ${answer.risk.assessment}`));
    } else if (result.format === 'quarantine') {
      card.append(el('h4', 'ai-assistant-answer-heading', 'Summary'), el('p', 'ai-assistant-answer-text', answer.summary), el('h4', 'ai-assistant-answer-heading', 'Restoration assessment'), el('span', 'ai-assistant-status-badge', answer.restoration.rating), el('p', 'ai-assistant-answer-text', answer.restoration.assessment));
      const points = el('ul', 'ai-assistant-point-list'); answer.considerations.forEach((point) => { const li = el('li', 'ai-assistant-point-item'); li.append(el('strong', 'ai-assistant-point-label', `${point.label}: `), document.createTextNode(point.detail)); renderCitations(li, point.sources); points.append(li); });
      card.append(el('h4', 'ai-assistant-answer-heading', 'Administrator considerations'), points, el('h4', 'ai-assistant-answer-heading', 'Final recommendation'), el('p', 'ai-assistant-answer-text', answer.recommendation));
    } else {
      card.append(el('p', 'ai-assistant-overview', answer.overview), el('h4', 'ai-assistant-answer-heading', result.task === 'endpoint-insights' ? 'Security status' : 'Notable security activity'));
      const highlights = el('ul', 'ai-assistant-highlight-list'); answer.highlights.forEach((item) => { const li = el('li', 'ai-assistant-highlight-item'); const heading = el('div', 'ai-assistant-highlight-heading'); heading.append(el('strong', 'ai-assistant-highlight-title', item.title)); li.append(heading); li.append(el('span', severityClass(item.concern), item.concern), el('p', 'ai-assistant-answer-text', item.detail)); renderCitations(li, item.sources); highlights.append(li); });
      card.append(highlights, el('h4', 'ai-assistant-answer-heading', 'Overall assessment'), el('p', 'ai-assistant-answer-text', answer.assessment));
    }
    const gaps = renderDataGaps(result); if (gaps) card.append(gaps);
    card.append(el('p', 'ai-assistant-disclaimer', 'AI output is decision support only and may be incomplete or wrong. It does not change security records.'));
    right.append(card);
  }
  function renderCitations(target, sources) {
    if (!Array.isArray(sources) || !sources.length) return;
    const line = el('p', 'ai-assistant-cited'); line.append(el('strong', '', 'Recorded: '));
    line.append(document.createTextNode(sources.map((source) => `${source.path} = ${source.value}`).join(' · '))); target.append(line);
  }
  function renderQuarantineContext(record) {
    const section = cardSection('ai-assistant-quarantine-context', 'Restore request context', 'archive');
    const missing = ['file', 'path', 'endpoint', 'threat', 'threatType', 'severity', 'status', 'hash']
      .filter((field) => record[field] === null || record[field] === undefined || record[field] === '' || (Array.isArray(record[field]) && record[field].length === 0));
    if (record.status === 'Request Restore') {
      section.append(el('p', 'ai-assistant-restore-requester', `Restore requested by ${record.requester || 'Requester not recorded'}`));
      section.append(el('p', 'ai-assistant-restore-reason', record.restoreReason || 'No reason was given.'));
      section.append(el('p', 'ai-assistant-restore-note', 'The requester’s reason is a claim and has not been verified.'));
    } else {
      section.append(el('p', 'ai-assistant-muted', 'No pending restore request is recorded.'));
    }
    if (Array.isArray(record.restorationHistory) && record.restorationHistory.length) {
      section.append(el('h4', 'ai-assistant-history-title', 'Record history'));
      const history = el('ol', 'ai-assistant-record-history');
      record.restorationHistory.forEach((entry) => {
        history.append(el('li', 'ai-assistant-record-history-item', `${dateLabel(entry.at)} · ${entry.action} · ${entry.by}`));
      });
      section.append(history);
    } else {
      section.append(el('p', 'ai-assistant-muted', 'No restoration history is recorded.'));
    }
    const missingBox = el('div', 'ai-assistant-missing-fields');
    missingBox.append(el('h4', 'ai-assistant-section-title', 'Missing recorded fields'));
    missingBox.append(el('p', 'ai-assistant-missing-fields-value', missing.length ? missing.join(', ') : 'None'));
    section.append(missingBox);
    return section;
  }
  function renderEndpointRows(endpoints) {
    const section = cardSection('ai-assistant-recorded', 'Selected endpoint evidence', 'monitor');
    const table = el('table', 'ai-assistant-endpoint-table');
    const head = el('thead', 'ai-assistant-endpoint-table-head');
    const headingRow = el('tr', 'ai-assistant-endpoint-table-row');
    ['Endpoint', 'Department', 'Agent health', 'Open alerts'].forEach((label) => headingRow.append(el('th', 'ai-assistant-endpoint-table-heading', label)));
    head.append(headingRow);
    const body = el('tbody', 'ai-assistant-endpoint-table-body');
    endpoints.forEach((endpoint) => {
      const row = el('tr', 'ai-assistant-endpoint-table-row');
      [endpoint.hostname, endpoint.department, endpoint.agentHealth, endpoint.openAlerts].forEach((value) => row.append(el('td', 'ai-assistant-endpoint-table-cell', value ?? 'Not recorded')));
      body.append(row);
    });
    table.append(head, body); section.append(table); return section;
  }
  function renderThreatEvidence(record) {
    const section = cardSection('ai-assistant-recorded', 'Recorded activity', 'activity');
    const period = record.period || {};
    section.append(el('p', 'ai-assistant-preview-summary', `Period: ${dateLabel(period.from)} – ${dateLabel(period.to)}`));
    const scope = record.scope || {};
    const department = scope.department && scope.department !== 'All' ? scope.department : 'All departments';
    const endpoints = Array.isArray(scope.endpoints) && scope.endpoints.length ? scope.endpoints.join(', ') : 'All endpoints';
    section.append(el('p', 'ai-assistant-preview-scope', `Scope: ${department} · ${endpoints}`));
    const counts = record.counts || {};
    section.append(el('p', 'ai-assistant-preview-summary', `Recorded alerts: ${counts.alerts ?? 0} · Recorded events: ${counts.events ?? 0}`));
    if (Array.isArray(record.alerts) && record.alerts.length) {
      const list = el('ul', 'ai-assistant-preview-alerts');
      record.alerts.slice(0, 6).forEach((item) => {
        const row = el('li', 'ai-assistant-preview-alert');
        row.append(el('span', severityClass(item.severity), item.severity || 'Recorded'));
        row.append(el('span', 'ai-assistant-preview-alert-title', item.title || item.id || 'Alert title not recorded'));
        row.append(el('span', 'ai-assistant-preview-alert-endpoint', item.endpoint || 'Endpoint not recorded'));
        list.append(row);
      });
      section.append(list);
    } else {
      section.append(el('p', 'ai-assistant-muted', 'No alert records are available for this period and scope.'));
    }
    return section;
  }
  function appendHistory(task, key) {
    const history = renderHistory(task, key);
    if (history) right.append(history);
  }
  function renderResult(result, evidenceTitle, record, task, key) {
    clear(right);
    if (evidenceTitle && record) {
      const excluded = task === 'quarantine-guidance' ? ['restorationHistory', 'restoreReason', 'requester'] : [];
      if (task === 'endpoint-insights' && Array.isArray(record.endpoints)) right.append(renderEndpointRows(record.endpoints));
      else if (task === 'threat-summary') right.append(renderThreatEvidence(record));
      else right.append(renderRecorded(evidenceTitle, record, excluded));
      if (task === 'quarantine-guidance') right.append(renderQuarantineContext(record));
    }
    if (result.status === 'insufficient_evidence') {
      const card = cardSection('ai-assistant-insufficient', 'Not enough recorded data to analyse', 'alert');
      card.append(el('p', 'ai-assistant-insufficient-message', `${result.insufficient_reason} No AI request was made.`));
      if (result.missing_fields.length) card.append(el('p', 'ai-assistant-muted', `Missing: ${result.missing_fields.join(', ')}`));
      right.append(card);
      if (task) appendHistory(task, key);
      return;
    }
    renderAnswer(result);
    if (task) appendHistory(task, key);
  }
  function renderHistory(task, key) {
    const matches = [...histories.entries()].filter(([id]) => id.startsWith(`${task}:`) && !id.endsWith(':loading'));
    if (!matches.length) return null;
    const box = el('section', 'ai-assistant-history'); box.append(el('h3', 'ai-assistant-history-title', 'Recent analyses'));
    const list = el('div', 'ai-assistant-history-list');
    matches.slice(-5).reverse().forEach(([id, entry]) => {
      const entryKey = id.slice(`${task}:`.length);
      const button = el('button', `ai-assistant-history-item${id === historyId(task, key) ? ' ai-assistant-is-active' : ''}`);
      button.type = 'button'; button.append(el('span', 'ai-assistant-history-label', entry.label || entryKey), el('small', 'ai-assistant-history-state', entry.state === 'done' ? 'View result' : entry.state));
      listen(button, 'click', () => {
        if (entry.state === 'done') renderResult(entry.result, entry.evidenceTitle, entry.record, task, entryKey);
        else if (entry.state === 'error') {
          setError(right, entry.message, () => runTask(task, entryKey, entry.params, entry.evidenceTitle, entry.record, entry.scenario));
          appendHistory(task, entryKey);
        } else showStatePreview(entry.state);
      });
      list.append(button);
    });
    box.append(list); return box;
  }
  function clearLeft() { clear(left); }
  function clearRight() { clear(right); }
  function selectRecordButton(record, task, list, draw, onSelect) {
    const button = el('button', 'ai-assistant-record-button'); button.type = 'button'; button.setAttribute('aria-pressed', String(record.id === list.dataset.selected));
    button.dataset.task = task; button.dataset.recordId = record.id;
    const top = el('span', 'ai-assistant-record-top'); top.append(el('span', 'ai-assistant-record-id', record.id), el('span', severityClass(record.severity), record.severity || record.status || 'Recorded'));
    const prior = histories.get(historyId(task, record.id));
    if (prior?.state === 'done') top.append(el('span', 'ai-assistant-record-analysis', 'Analysis available'));
    button.append(top, el('strong', 'ai-assistant-record-title', record.title || record.hostname || record.file || 'Untitled record'));
    const details = task === 'explain-alert' ? `${record.endpoint || 'Endpoint not recorded'} · ${dateLabel(record.detected)}` : task === 'endpoint-insights' ? `${record.department || 'Department not recorded'} · ${record.agentHealth || 'Health not recorded'}` : `${record.endpoint || 'Endpoint not recorded'} · ${record.status || ''}`;
    button.append(el('small', 'ai-assistant-record-meta', details));
    listen(button, 'click', () => { list.dataset.selected = record.id; if (onSelect) onSelect(); draw(); showSelected(task, record); });
    return button;
  }
  function updateHistoryIndicators() {
    root.querySelectorAll('.ai-assistant-record-button').forEach((button) => {
      const state = histories.get(historyId(button.dataset.task, button.dataset.recordId));
      const current = button.querySelector('.ai-assistant-record-analysis');
      if (state?.state === 'done' && !current) {
        button.querySelector('.ai-assistant-record-top').append(el('span', 'ai-assistant-record-analysis', 'Analysis available'));
      } else if (state?.state !== 'done' && current) {
        current.remove();
      }
    });
  }
  function showSelected(task, record) {
    const recordTitle = task === 'explain-alert' ? 'Recorded evidence' : task === 'endpoint-insights' ? 'Recorded endpoint data' : 'Recorded quarantine evidence';
    clearRight();
    const key = record.id;
    const previous = histories.get(historyId(task, key));
    if (previous?.state === 'done') renderResult(previous.result, recordTitle, record, task, key);
    else if (previous?.state === 'loading') setLoading(right, 'Analysing recorded security evidence…');
    else if (previous?.state === 'error') {
      setError(right, previous.message, () => runTask(task, key, previous.params, recordTitle, record, previous.scenario));
      appendHistory(task, key);
    } else {
      const excluded = task === 'quarantine-guidance' ? ['restorationHistory', 'restoreReason', 'requester'] : [];
      right.append(renderRecorded(recordTitle, record, excluded));
      if (task === 'quarantine-guidance') right.append(renderQuarantineContext(record));
      right.append(setEmpty(task === 'explain-alert' ? 'Select an alert to explain' : task === 'endpoint-insights' ? 'Select an endpoint to analyse' : 'Select a quarantine record', 'Choose a recorded item to review its evidence, then generate an AI analysis.', task === 'endpoint-insights' ? 'monitor' : task === 'quarantine-guidance' ? 'archive' : 'shield'));
    }
    if (task !== 'threat-summary') {
      const action = el('button', 'ai-assistant-submit', previous?.state === 'done' ? 'Regenerate analysis' : task === 'explain-alert' ? 'Explain Security Alert' : task === 'endpoint-insights' ? 'Generate Insights' : 'Get Guidance'); action.type = 'button';
      listen(action, 'click', () => runTask(task, key, task === 'explain-alert' ? { alertId: key } : task === 'endpoint-insights' ? { endpointIds: [key] } : { quarantineId: key }, recordTitle, record)); right.append(action);
    }
    if (previous?.state !== 'done' && previous?.state !== 'error') appendHistory(task, key);
  }
  function runTask(task, key, params, evidenceTitle, record, scenario = 'normal') {
    const id = historyId(task, key); if (inFlight.has(id)) return;
    const label = task === 'threat-summary' ? `${params.from.slice(0, 10)} – ${params.to.slice(0, 10)}` : Array.isArray(record?.endpoints) ? `${record.endpoints.length} endpoints` : record?.hostname || record?.id || record?.file || key;
    inFlight.add(id); histories.set(id, { state: 'loading', label, evidenceTitle, record, params, scenario }); updateHistoryIndicators();
    setLoading(right, task === 'explain-alert' ? 'Analysing the recorded alert evidence…' : task === 'endpoint-insights' ? 'Reviewing endpoint status, agent health and alerts…' : task === 'threat-summary' ? 'Summarising recorded security activity…' : 'Reviewing quarantine evidence…');
    api.task(task, params, scenario).then((result) => {
      if (!validateEnvelope(result, task)) throw new Error('Unexpected response: the server response did not match the expected assistant result.');
      histories.set(id, { state: 'done', label, evidenceTitle, record, params, scenario, result }); renderResult(result, evidenceTitle, record, task, key); updateHistoryIndicators();
    }).catch((error) => {
      const message = error instanceof Error ? error.message : 'The AI assistant request failed.';
      histories.set(id, { state: 'error', label, evidenceTitle, record, params, scenario, message }); setError(right, message, () => runTask(task, key, params, evidenceTitle, record, scenario)); appendHistory(task, key); updateHistoryIndicators();
    }).finally(() => inFlight.delete(id));
  }
  function renderPanelHeading(title, iconName) { const heading = el('div', 'ai-assistant-panel-heading'); heading.append(icon(iconName, 'ai-assistant-panel-icon'), el('h2', 'ai-assistant-panel-title', title)); left.append(heading); }
  function addFilter(label, node, parent) { const group = el('label', 'ai-assistant-filter-group'); group.append(el('span', 'ai-assistant-filter-label', label), node); parent.append(group); }
  function makeSelect(options, ariaLabel) { const select = el('select', 'ai-assistant-select'); select.setAttribute('aria-label', ariaLabel); options.forEach(([value, label]) => { const option = el('option', '', label); option.value = value; select.append(option); }); return select; }
  function renderAlertTask() {
    clearLeft(); clearRight(); renderPanelHeading('Security alerts', 'shield');
    const filters = el('div', 'ai-assistant-filter-bar'); const search = el('input', 'ai-assistant-input'); search.type = 'search'; search.placeholder = 'ID, title or endpoint'; search.setAttribute('aria-label', 'Search alerts');
    const severity = makeSelect([['All', 'All severities'], ...['Critical', 'High', 'Medium', 'Low'].map((value) => [value, value])], 'Filter by severity'); addFilter('Search', search, filters); addFilter('Severity', severity, filters); left.append(filters);
    const list = el('div', 'ai-assistant-record-list'); left.append(list);
    const draw = () => { clear(list); const query = search.value.trim().toLowerCase(); const visible = data.alerts.filter((item) => (severity.value === 'All' || item.severity === severity.value) && (!query || [item.id, item.title, item.endpoint].some((value) => String(value).toLowerCase().includes(query))));
      if (!data.alerts.length) { list.append(el('p', 'ai-assistant-empty', 'No security alerts have been recorded.')); return; }
      if (!visible.length) { list.append(el('p', 'ai-assistant-empty', 'No alerts match your filters.')); return; }
      visible.forEach((item) => list.append(selectRecordButton(item, 'explain-alert', list, draw)));
    };
    listen(search, 'input', draw); listen(severity, 'change', draw); draw();
    right.append(setEmpty('Select an alert to explain', 'Choose a recorded security alert. You will see its recorded evidence first, then you can ask the AI to explain it.', 'shield'));
  }
  function renderEndpointTask() {
    clearLeft(); clearRight(); renderPanelHeading('Endpoints', 'monitor');
    const filters = el('div', 'ai-assistant-filter-bar'); const search = el('input', 'ai-assistant-input'); search.type = 'search'; search.placeholder = 'Hostname, ID or department'; search.setAttribute('aria-label', 'Search endpoints');
    const departments = ['All', ...new Set(data.endpoints.map((record) => record.department).filter(Boolean))].map((value) => [value, value === 'All' ? 'All departments' : value]);
    const department = makeSelect(departments, 'Filter by department'); const health = makeSelect([['All', 'Any agent health'], ...HEALTH.slice(1).map((value) => [value, value])], 'Filter by agent health');
    addFilter('Search', search, filters); addFilter('Department', department, filters); addFilter('Agent health', health, filters); left.append(filters);
    const selectionControls = el('div', 'ai-assistant-selection-controls');
    const selectAll = el('button', 'ai-assistant-select-all', 'Select all filtered (up to 25)'); selectAll.type = 'button';
    const clearSelection = el('button', 'ai-assistant-clear-selection', 'Clear selection'); clearSelection.type = 'button';
    const selectionCount = el('p', 'ai-assistant-selection-count', '0 endpoints selected (maximum 25)');
    const selectionNote = el('p', 'ai-assistant-selection-note', '');
    const action = el('button', 'ai-assistant-submit', 'Analyse selected endpoints'); action.type = 'button'; action.disabled = true;
    selectionControls.append(selectAll, clearSelection, selectionCount, selectionNote, action);
    left.append(selectionControls);
    const list = el('div', 'ai-assistant-record-list'); left.append(list);
    const selected = new Set();
    const draw = () => {
      clear(list);
      const query = search.value.trim().toLowerCase();
      const visible = data.endpoints.filter((record) => (department.value === 'All' || record.department === department.value)
        && (health.value === 'All' || record.agentHealth === health.value)
        && (!query || [record.hostname, record.id, record.department].some((value) => String(value).toLowerCase().includes(query))));
      selectionCount.textContent = `${selected.size} endpoint${selected.size === 1 ? '' : 's'} selected (maximum 25)`;
      selectionNote.textContent = visible.length > 25 ? `Only the first 25 of ${visible.length} filtered endpoints can be selected at once.` : '';
      selectAll.disabled = visible.length === 0;
      action.disabled = selected.size === 0;
      action.textContent = `Analyse selected endpoints (${selected.size})`;
      if (!visible.length) {
        list.append(el('p', 'ai-assistant-empty', data.endpoints.length ? 'No endpoints match your filters.' : 'No endpoints have been recorded.'));
        return;
      }
      visible.forEach((record) => {
        const row = el('div', `ai-assistant-endpoint-row${selected.has(record.id) ? ' ai-assistant-is-selected' : ''}`);
        const checkbox = el('input', 'ai-assistant-endpoint-check'); checkbox.type = 'checkbox'; checkbox.checked = selected.has(record.id); checkbox.setAttribute('aria-label', `Select ${record.hostname}`);
        listen(checkbox, 'change', () => {
          if (checkbox.checked && selected.size >= 25) { selectionNote.textContent = 'A maximum of 25 endpoints can be analysed at once.'; checkbox.checked = false; return; }
          if (checkbox.checked) selected.add(record.id); else selected.delete(record.id);
          delete list.dataset.selected;
          draw();
        });
        row.append(checkbox, selectRecordButton(record, 'endpoint-insights', list, draw, () => { selected.clear(); selected.add(record.id); }));
        list.append(row);
      });
    };
    listen(selectAll, 'click', () => {
      const query = search.value.trim().toLowerCase();
      const visible = data.endpoints.filter((record) => (department.value === 'All' || record.department === department.value)
        && (health.value === 'All' || record.agentHealth === health.value)
        && (!query || [record.hostname, record.id, record.department].some((value) => String(value).toLowerCase().includes(query))));
      selected.clear(); delete list.dataset.selected; visible.slice(0, 25).forEach((record) => selected.add(record.id)); draw();
    });
    listen(clearSelection, 'click', () => {
      selected.clear(); delete list.dataset.selected; draw();
      clearRight(); right.append(setEmpty('Select endpoints to analyse', 'Choose one endpoint or select all filtered endpoints, up to 25.', 'monitor'));
    });
    listen(action, 'click', () => {
      const targets = data.endpoints.filter((record) => selected.has(record.id)).slice(0, 25);
      if (!targets.length) return;
      const endpointIds = targets.map((record) => record.id);
      const key = endpointIds.slice().sort().join(',');
      const evidence = { endpoints: targets };
      runTask('endpoint-insights', key, { endpointIds }, 'Recorded endpoint data', evidence);
    });
    const resetEndpointSelection = () => { selected.clear(); delete list.dataset.selected; draw(); };
    listen(search, 'input', resetEndpointSelection); listen(department, 'change', resetEndpointSelection); listen(health, 'change', resetEndpointSelection); draw();
    right.append(setEmpty('Select endpoints to analyse', 'Filter by department, agent health or name, then select one or more endpoints.', 'monitor'));
  }
  function renderThreatTask() {
    clearLeft(); clearRight(); renderPanelHeading('Period & scope', 'activity');
    const form = el('div', 'ai-assistant-filter-form');
    const presets = el('div', 'ai-assistant-date-presets');
    const presetChoices = [['24h', 'Last 24 hours'], ['7d', 'Last 7 days'], ['30d', 'Last 30 days'], ['custom', 'Custom dates']];
    let selectedPreset = '7d';
    const today = new Date();
    const todayValue = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    const defaultFrom = new Date(today.getTime() - 6 * 86400000);
    const from = el('input', 'ai-assistant-input'); from.type = 'date'; from.value = `${defaultFrom.getFullYear()}-${String(defaultFrom.getMonth() + 1).padStart(2, '0')}-${String(defaultFrom.getDate()).padStart(2, '0')}`; from.max = todayValue; from.setAttribute('aria-label', 'From date');
    const to = el('input', 'ai-assistant-input'); to.type = 'date'; to.value = todayValue; to.max = todayValue; to.setAttribute('aria-label', 'To date');
    const dates = el('div', 'ai-assistant-date-range'); dates.hidden = true; dates.append(from, to);
    presetChoices.forEach(([key, label]) => {
      const button = el('button', 'ai-assistant-date-preset', label); button.type = 'button'; button.setAttribute('aria-pressed', String(key === selectedPreset));
      listen(button, 'click', () => { selectedPreset = key; presets.querySelectorAll('.ai-assistant-date-preset').forEach((item) => item.setAttribute('aria-pressed', String(item === button))); dates.hidden = key !== 'custom'; drawPreview(); });
      presets.append(button);
    });
    const departments = ['All', ...new Set(data.endpoints.map((record) => record.department).filter(Boolean))].map((value) => [value, value === 'All' ? 'All departments' : value]);
    const department = makeSelect(departments, 'Filter by department');
    const endpointOptions = makeSelect([['All', 'All endpoints']], 'Filter by endpoint');
    const updateEndpoints = () => {
      const prior = endpointOptions.value;
      endpointOptions.replaceChildren();
      const allOption = el('option', '', department.value === 'All' ? 'All endpoints' : `All ${department.value} endpoints`); allOption.value = 'All'; endpointOptions.append(allOption);
      data.endpoints.filter((record) => department.value === 'All' || record.department === department.value).forEach((record) => {
        const option = el('option', '', record.hostname); option.value = record.id; endpointOptions.append(option);
      });
      if ([...endpointOptions.options].some((option) => option.value === prior)) endpointOptions.value = prior;
    };
    const action = el('button', 'ai-assistant-submit', 'Summarise Activity'); action.type = 'button';
    const validation = el('p', 'ai-assistant-validation-error');
    addFilter('Period', presets, form); form.append(dates); addFilter('Department', department, form); addFilter('Endpoint', endpointOptions, form);
    form.append(validation, action); left.append(form);

    function currentPeriod() {
      const now = new Date();
      if (selectedPreset !== 'custom') {
        const days = selectedPreset === '24h' ? 1 : selectedPreset === '30d' ? 30 : 7;
        return { start: new Date(now.getTime() - days * 86400000), end: now, error: '' };
      }
      if (!from.value || !to.value) return { error: 'Choose both a start and an end date.' };
      if (from.value > todayValue || to.value > todayValue) return { error: 'Future dates are not allowed.' };
      const start = new Date(`${from.value}T00:00:00`);
      const end = new Date(`${to.value}T23:59:59.999`);
      if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return { error: 'Choose valid start and end dates.' };
      if (start > end) return { error: 'The start date must be on or before the end date.' };
      if (end.getTime() - start.getTime() > 92 * 86400000) return { error: 'Choose a period of 92 days or less.' };
      return { start, end, error: '' };
    }
    function scopedEndpoints() {
      const inDepartment = data.endpoints.filter((record) => department.value === 'All' || record.department === department.value);
      return endpointOptions.value === 'All' ? inDepartment.slice(0, 25) : inDepartment.filter((record) => record.id === endpointOptions.value);
    }
    function drawPreview() {
      const period = currentPeriod();
      validation.textContent = period.error;
      action.disabled = Boolean(period.error);
      clearRight();
      if (period.error) {
        right.append(setEmpty('Review the selected period', period.error, 'clock'));
        return;
      }
      const endpoints = scopedEndpoints();
      const hostnames = new Set(endpoints.map((record) => record.hostname));
      const alerts = data.alerts.filter((record) => {
        const timestamp = Date.parse(record.detected);
        return timestamp >= period.start.getTime() && timestamp <= period.end.getTime() && (!hostnames.size || hostnames.has(record.endpoint));
      });
      const preview = cardSection('ai-assistant-recorded', 'Recorded activity preview', 'activity');
      preview.append(el('p', 'ai-assistant-preview-summary', `${alerts.length} recorded alert${alerts.length === 1 ? '' : 's'} in the selected period and scope.`));
      preview.append(el('p', 'ai-assistant-preview-scope', `${department.value === 'All' ? 'All departments' : department.value} · ${endpointOptions.value === 'All' ? `${endpoints.length} endpoints` : endpoints[0]?.hostname || 'Selected endpoint'}`));
      if (!alerts.length) {
        preview.append(el('p', 'ai-assistant-muted', 'No alerts in this period and scope. The demo API has no event feed, so summaries cover alerts only.'));
      } else {
        const list = el('ul', 'ai-assistant-preview-alerts');
        alerts.slice(0, 6).forEach((record) => {
          const item = el('li', 'ai-assistant-preview-alert');
          item.append(el('span', severityClass(record.severity), record.severity), el('span', 'ai-assistant-preview-alert-title', record.title), el('span', 'ai-assistant-preview-alert-endpoint', record.endpoint));
          list.append(item);
        });
        if (alerts.length > 6) list.append(el('li', 'ai-assistant-preview-more', `+${alerts.length - 6} more`));
        preview.append(list);
      }
      right.append(preview, setEmpty('Ready to summarize', 'The preview shows recorded alerts only. Recorded events are counted when you run the summary.', 'activity'));
    }
    listen(department, 'change', () => { updateEndpoints(); drawPreview(); });
    listen(endpointOptions, 'change', drawPreview);
    listen(from, 'input', drawPreview); listen(to, 'input', drawPreview);
    listen(action, 'click', () => {
      const period = currentPeriod();
      if (period.error) { drawPreview(); return; }
      const endpoints = scopedEndpoints();
      const endpointIds = endpoints.map((record) => record.id);
      const params = { from: period.start.toISOString(), to: period.end.toISOString(), endpointIds };
      const key = `${params.from}|${params.to}|${params.endpointIds.join(',')}`;
      const hostnames = new Set(endpoints.map((record) => record.hostname));
      const alerts = data.alerts.filter((record) => {
        const timestamp = Date.parse(record.detected);
        return timestamp >= period.start.getTime() && timestamp <= period.end.getTime() && (!hostnames.size || hostnames.has(record.endpoint));
      });
      const previewRecord = { period: params, scope: { department: department.value, endpoints: [...hostnames] }, counts: { alerts: alerts.length, events: 0 }, alerts };
      runTask('threat-summary', key, params, 'Recorded activity', previewRecord);
    });
    updateEndpoints();
    drawPreview();
  }
  function renderQuarantineTask() {
    clearLeft(); clearRight(); renderPanelHeading('Quarantine records', 'archive');
    const filters = el('div', 'ai-assistant-filter-bar'); const search = el('input', 'ai-assistant-input'); search.type = 'search'; search.placeholder = 'ID, file or endpoint'; search.setAttribute('aria-label', 'Search quarantine records'); const status = makeSelect([['All', 'All statuses'], ['Request Restore', 'Request Restore'], ['Quarantine', 'Quarantine']], 'Filter by status'); addFilter('Search', search, filters); addFilter('Status', status, filters); left.append(filters);
    const list = el('div', 'ai-assistant-record-list'); left.append(list);
    const draw = () => { clear(list); const query = search.value.trim().toLowerCase(); const visible = data.quarantine.filter((record) => (status.value === 'All' || record.status === status.value) && (!query || [record.id, record.file, record.endpoint].some((value) => String(value).toLowerCase().includes(query)))); if (!visible.length) { list.append(el('p', 'ai-assistant-empty', data.quarantine.length ? 'No records match your filters.' : 'No quarantine records.')); return; } visible.forEach((record) => list.append(selectRecordButton(record, 'quarantine-guidance', list, draw))); };
    listen(search, 'input', draw); listen(status, 'change', draw); draw(); right.append(setEmpty('Select a quarantine record', 'Choose a file or restoration request to review the recorded evidence.', 'archive'));
  }
  function renderTask() {
    right.setAttribute('aria-labelledby', `ai-assistant-tab-${activeTask}`);
    tabs.querySelectorAll('.ai-assistant-tab').forEach((button) => {
      const active = button.dataset.task === activeTask;
      button.setAttribute('aria-selected', String(active)); button.tabIndex = active ? 0 : -1;
    });
    if (activeTask === 'explain-alert') renderAlertTask();
    else if (activeTask === 'endpoint-insights') renderEndpointTask();
    else if (activeTask === 'threat-summary') renderThreatTask();
    else renderQuarantineTask();
  }
  TASKS.forEach((task, index) => {
    const button = el('button', 'ai-assistant-tab'); button.type = 'button'; button.id = `ai-assistant-tab-${task.key}`;
    button.setAttribute('role', 'tab'); button.setAttribute('aria-controls', 'ai-assistant-tabpanel'); button.dataset.task = task.key;
    button.setAttribute('aria-selected', String(task.key === activeTask)); button.tabIndex = task.key === activeTask ? 0 : -1;
    button.append(icon(task.icon, 'ai-assistant-tab-icon'), el('span', 'ai-assistant-tab-copy'));
    button.querySelector('.ai-assistant-tab-copy').append(el('strong', 'ai-assistant-tab-title', task.title), el('small', 'ai-assistant-tab-description', task.description));
    listen(button, 'click', () => { activeTask = task.key; renderTask(); });
    listen(button, 'keydown', (event) => {
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
      event.preventDefault();
      const next = (index + (event.key === 'ArrowRight' ? 1 : TASKS.length - 1)) % TASKS.length;
      activeTask = TASKS[next].key;
      renderTask();
      document.getElementById(`ai-assistant-tab-${activeTask}`)?.focus();
    });
    tabs.append(button);
  });
  // Load records from the authenticated backend and show a useful retry state on failure.
  async function loadData() {
    if (MOCK_MODE) {
      data = { alerts: MOCK_DATA.alerts, endpoints: MOCK_DATA.endpoints, quarantine: MOCK_DATA.quarantine };
      renderTask();
      return;
    }
    setLoading(left, 'Loading security records…');
    try {
      const result = await api.data();
      if (!isObject(result) || !Array.isArray(result.alerts) || !Array.isArray(result.endpoints) || !Array.isArray(result.quarantine)) {
        throw new Error('The API response is missing alerts, endpoints, or quarantine records.');
      }
      data = { alerts: result.alerts, endpoints: result.endpoints, quarantine: result.quarantine };
      renderTask();
    } catch (error) {
      setError(right, error instanceof Error ? error.message : 'Could not load assistant records.', () => loadData());
    }
  }
  void loadData();
  return () => { controller.abort(); handlers.forEach((remove) => remove()); clear(root); root.className = ''; };
}
