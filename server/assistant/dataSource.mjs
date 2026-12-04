// These clearly labelled records keep the assistant API usable before a live
// security-data service is connected. Do not present them as production data.
const alerts = [
  { id: 'ALR-2041', severity: 'Critical', title: 'Ransomware behaviour detected', endpoint: 'FIN-WS-014', detected: '2026-12-03T08:35:00Z', status: 'Open', detectionRule: 'More than 200 files were renamed in 60 seconds', process: 'invoice.exe', parentProcess: 'explorer.exe', file: 'C:\\Users\\jdoe\\Downloads\\invoice.exe', hash: 'demo-hash-2041', eventIds: ['EVT-1001', 'EVT-1002'], user: 'FIN\\jdoe' },
  { id: 'ALR-2040', severity: 'High', title: 'Suspicious PowerShell execution', endpoint: 'HR-WS-007', detected: '2026-12-03T07:20:00Z', status: 'Investigating', detectionRule: 'PowerShell launched with an encoded command', process: 'powershell.exe', commandLine: 'powershell.exe -NoProfile -enc SGVsbG8=', eventIds: ['EVT-1004'] },
  { id: 'ALR-2039', severity: 'High', title: 'Unauthorised registry modification', endpoint: 'OPS-WS-002', detected: '2026-12-03T06:30:00Z', status: 'Investigating', detectionRule: 'A new value was written under a registry Run key', registryKey: 'HKLM\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Run\\MaliciousEntry', eventIds: ['EVT-1005'] },
  { id: 'ALR-2038', severity: 'Medium', title: 'Anomalous network beaconing', endpoint: 'ACC-WS-021', detected: '2026-12-02T14:35:00Z', status: 'Open', process: 'rundll32.exe', remoteAddress: '198.51.100.42:4444', file: 'C:\\ProgramData\\tmp\\agent.dll', eventIds: ['EVT-1007'] },
  { id: 'ALR-2037', severity: 'Medium', title: 'Credential dumping attempt blocked', endpoint: 'DEV-WS-005', detected: '2026-12-01T10:35:00Z', status: 'Resolved' },
  { id: 'ALR-2036', severity: 'High', title: 'Scheduled task created by script', endpoint: 'SALES-WS-011', detected: '2026-11-30T10:35:00Z', status: 'Open', detectionRule: 'Scheduled task created from a user-writable folder', process: 'cmd.exe', file: 'C:\\Users\\public\\create_tn.bat' },
  { id: 'ALR-2035', severity: 'Critical', title: 'Attempt to stop the protection agent blocked', endpoint: 'SALES-WS-011', detected: '2026-11-30T08:35:00Z', status: 'Open', detectionRule: 'Tamper protection blocked a service stop request', process: 'sc.exe' },
];
const endpoints = [
  { id: 'EP-9821', hostname: 'FIN-WS-014', department: 'Finance', status: 'Critical', agentHealth: 'Critical', openAlerts: 3, os: 'Windows 11 Pro 23H2', agentVersion: '3.2.1', lastHeartbeat: '2 min ago' },
  { id: 'EP-9818', hostname: 'HR-WS-007', department: 'Human Resources', status: 'Warning', agentHealth: 'Needs Attention', openAlerts: 2, os: 'Windows 11 Pro 23H2', agentVersion: '3.2.1', lastHeartbeat: '1 min ago' },
  { id: 'EP-9803', hostname: 'OPS-WS-002', department: 'Operations', status: 'Warning', agentHealth: 'Needs Attention', openAlerts: 1, os: 'Windows 10 Pro 22H2', agentVersion: '3.2.0', lastHeartbeat: '3 min ago' },
  { id: 'EP-9835', hostname: 'ACC-WS-021', department: 'Accounting', status: 'Active', agentHealth: 'Healthy', openAlerts: 1, os: 'Windows 11 Pro 23H2', agentVersion: '3.2.1', lastHeartbeat: '1 min ago' },
  { id: 'EP-9809', hostname: 'DEV-WS-005', department: 'Engineering', status: 'Active', agentHealth: 'Healthy', openAlerts: 0, os: 'Windows 11 Pro 23H2', agentVersion: '3.2.1', lastHeartbeat: '2 min ago' },
  { id: 'EP-9826', hostname: 'SALES-WS-011', department: 'Sales', status: 'Warning', agentHealth: 'Offline', openAlerts: 3, os: 'Windows 10 Pro 22H2', agentVersion: '3.1.8', lastHeartbeat: '47 min ago' },
];
const quarantine = [
  { id: 'R-3008', file: 'invoice.exe', path: 'C:\\Users\\jdoe\\Downloads\\invoice.exe', endpoint: 'FIN-WS-014', requester: 'FIN\\jdoe', status: 'Request Restore', threat: 'Malicious File', threatType: 'Suspicious behavior', severity: 'High', size: '2.4 MB', hash: 'demo-hash-2041', relatedAlertId: 'ALR-2041', restoreReason: 'User says this is a supplier invoice they need.', restorationHistory: [{ action: 'Quarantined automatically', by: 'AISecAgent', at: '2026-12-03T08:36:00Z' }, { action: 'Restore requested', by: 'FIN\\jdoe', at: '2026-12-03T08:45:00Z' }] },
  { id: 'R-3007', file: 'MaliciousEntry', path: 'HKLM\\...\\Run\\MaliciousEntry', endpoint: 'OPS-WS-002', requester: 'OPS\\tsok', status: 'Request Restore', threat: 'Registry Modification', threatType: 'Persistence', severity: 'High', relatedAlertId: 'ALR-2039', restorationHistory: [{ action: 'Quarantined automatically', by: 'AISecAgent', at: '2026-12-03T06:31:00Z' }] },
  { id: 'R-3006', file: 'powershell.exe', path: 'C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe', endpoint: 'HR-WS-007', requester: 'HR\\mlee', status: 'Quarantine', threat: 'Command Injection', threatType: 'Encoded command', severity: 'High', relatedAlertId: 'ALR-2040', restorationHistory: [] },
];

// Return defensive copies so callers cannot mutate the shared demo records.
export function getAssistantData() {
  return structuredClone({ alerts, endpoints, quarantine });
}
