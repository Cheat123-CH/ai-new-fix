// This file supplies clearly labelled demo records to the assistant API.
// Replace these functions with the real dashboard data API later; do not imply that these records are live.
const alerts = [
  { id: 'ALR-2041', severity: 'Critical', title: 'Ransomware behaviour detected', endpoint: 'FIN-WS-014', detected: 'Demo timestamp: recent', status: 'Open', detectionRule: 'Multiple files renamed in a short period', process: 'invoice.exe' },
  { id: 'ALR-2040', severity: 'High', title: 'Suspicious PowerShell execution', endpoint: 'HR-WS-007', detected: 'Demo timestamp: recent', status: 'Investigating', detectionRule: 'Encoded PowerShell command' },
  { id: 'ALR-2039', severity: 'High', title: 'Unauthorised registry modification', endpoint: 'OPS-WS-002', detected: 'Demo timestamp: recent', status: 'Investigating' },
];
const endpoints = [
  { id: 'EP-9821', hostname: 'FIN-WS-014', department: 'Finance', status: 'Critical', agentHealth: 'Critical', openAlerts: 1 },
  { id: 'EP-9818', hostname: 'HR-WS-007', department: 'Human Resources', status: 'Warning', agentHealth: 'Needs Attention', openAlerts: 1 },
  { id: 'EP-9803', hostname: 'OPS-WS-002', department: 'Operations', status: 'Warning', agentHealth: 'Needs Attention', openAlerts: 1 },
];
const quarantine = [
  { id: 'R-3008', file: 'invoice.exe', endpoint: 'FIN-WS-014', status: 'Request Restore', threat: 'Malicious File', severity: 'High', restoreReason: 'Demo request reason' },
  { id: 'R-3007', file: 'MaliciousEntry', endpoint: 'OPS-WS-002', status: 'Request Restore', threat: 'Registry Modification', severity: 'High' },
];

export function getAssistantData() {
  return { alerts, endpoints, quarantine };
}
