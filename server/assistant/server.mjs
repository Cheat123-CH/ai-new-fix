// Start the authenticated assistant API. The Vite dev server proxies /api to it.
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { authenticateKeycloak } from './auth.mjs';
import { getAssistantData } from './dataSource.mjs';
import { generateAnswer } from './aiClient.mjs';
import { prepareTask, TASKS } from './tasks.mjs';

const port = Number(process.env.ASSISTANT_PORT || 8787);
const dashboardOrigin = process.env.DASHBOARD_ORIGIN || 'http://localhost:5173';
const maxPerMinute = 10;
const maxBodyBytes = 4096;
let requestTimes = [];

// Keep every API response in the same success/data/message JSON envelope.
function sendJson(response, status, success, data, message, origin) {
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Vary': 'Origin',
  };
  if (origin === dashboardOrigin) {
    headers['Access-Control-Allow-Origin'] = dashboardOrigin;
    headers['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Authorization, Content-Type';
    headers['Access-Control-Max-Age'] = '600';
  }
  response.writeHead(status, headers);
  response.end(JSON.stringify({ success, data, message }));
}

// Read a small JSON body and report malformed or oversized input as client errors.
async function readJson(request) {
  let body = '';
  for await (const chunk of request) {
    body += chunk;
    if (Buffer.byteLength(body, 'utf8') > maxBodyBytes) {
      const error = new Error('Request body must be no larger than 4 KB.');
      error.code = 'PAYLOAD_TOO_LARGE';
      throw error;
    }
  }
  try {
    return JSON.parse(body || '{}');
  } catch {
    const error = new Error('Request body must be valid JSON.');
    error.code = 'INVALID_REQUEST';
    throw error;
  }
}

// Apply rate limiting to AI requests without storing tokens or user data.
function isRateLimited() {
  const now = Date.now();
  requestTimes = requestTimes.filter((time) => now - time < 60_000);
  if (requestTimes.length >= maxPerMinute) return true;
  requestTimes.push(now);
  return false;
}

// Route health checks and authenticated, read-only assistant API requests.
export async function handle(request, response) {
  const origin = request.headers.origin;
  if (origin && origin !== dashboardOrigin) {
    return sendJson(response, 403, false, null, 'Origin not allowed.', null);
  }

  if (request.method === 'OPTIONS') {
    if (origin !== dashboardOrigin) {
      return sendJson(response, 403, false, null, 'Origin not allowed.', null);
    }
    response.writeHead(204, {
      'Access-Control-Allow-Origin': dashboardOrigin,
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Authorization, Content-Type',
      'Access-Control-Max-Age': '600',
      'Vary': 'Origin',
    });
    return response.end();
  }

  let url;
  try {
    url = new URL(request.url || '/', `http://localhost:${port}`);
  } catch {
    return sendJson(response, 400, false, null, 'Invalid request URL.', origin);
  }

  if (url.pathname === '/api/health') {
    if (request.method !== 'GET') {
      response.setHeader('Allow', 'GET, OPTIONS');
      return sendJson(response, 405, false, null, 'Method not allowed.', origin);
    }
    return sendJson(response, 200, true, { status: 'ok' }, 'Assistant API is ready.', origin);
  }

  if (!url.pathname.startsWith('/api/ai/')) {
    return sendJson(response, 404, false, null, 'Route not found.', origin);
  }

  try {
    await authenticateKeycloak(request.headers.authorization);

    if (url.pathname === '/api/ai/data') {
      if (request.method !== 'GET') {
        response.setHeader('Allow', 'GET, OPTIONS');
        return sendJson(response, 405, false, null, 'Method not allowed.', origin);
      }
      return sendJson(response, 200, true, {
        evidence_source: 'demo',
        ...getAssistantData(),
      }, 'Demo security records loaded.', origin);
    }

    const taskName = url.pathname.slice('/api/ai/'.length);
    if (!Object.hasOwn(TASKS, taskName)) {
      return sendJson(response, 404, false, null, 'Unknown assistant task.', origin);
    }
    if (request.method !== 'POST') {
      response.setHeader('Allow', 'POST, OPTIONS');
      return sendJson(response, 405, false, null, 'Method not allowed.', origin);
    }
    if (isRateLimited()) {
      return sendJson(response, 429, false, null, 'Request limit reached. Try again shortly.', origin);
    }

    const input = await readJson(request);
    const prepared = prepareTask(taskName, input, getAssistantData());
    const common = {
      task: taskName,
      format: 'text',
      subject: prepared.subject,
      evidence_source: 'demo',
      recorded_evidence: prepared.recordedEvidence,
      missing_fields: prepared.missingFields,
      notes: [],
      generated_at: new Date().toISOString(),
    };

    if (!prepared.hasEvidence) {
      return sendJson(response, 200, true, {
        ...common,
        status: 'insufficient_evidence',
        answer: null,
        attention: null,
        model: null,
        provider: null,
        fallback_reason: null,
        insufficient_reason: 'No matching security records were found, so no AI analysis was generated.',
      }, 'There is not enough recorded evidence for this analysis.', origin);
    }

    const answer = await generateAnswer(prepared.prompt);
    console.info(`[ai-assistant] ${taskName} request completed for authenticated user.`);
    return sendJson(response, 200, true, {
      ...common,
      status: 'explained',
      answer: { text: answer, limitations: ['AI-generated decision support may be incomplete; verify the cited records before acting.'] },
      attention: null,
      model: process.env.GEMINI_MODEL,
      provider: 'Gemini',
      fallback_reason: null,
    }, 'Analysis completed.', origin);
  } catch (error) {
    const statusByCode = {
      UNAUTHORIZED: 401,
      INVALID_REQUEST: 400,
      NOT_FOUND: 404,
      PAYLOAD_TOO_LARGE: 413,
    };
    const status = statusByCode[error?.code]
      || (error?.name === 'AbortError' ? 504 : error?.code === 'PROVIDER_ERROR' ? 502 : 500);
    const message = status === 401
      ? 'Valid Keycloak sign-in required.'
      : status === 502 || status === 504
        ? 'The AI provider is unavailable. Check server configuration or try again later.'
        : error.message;
    console.warn('[ai-assistant] Request rejected or provider unavailable.');
    return sendJson(response, status, false, null, message, origin);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    console.error('ASSISTANT_PORT must be a valid TCP port.');
    process.exit(1);
  }
  if (!process.env.KEYCLOAK_ISSUER_URL || !process.env.KEYCLOAK_AUDIENCE || !process.env.GEMINI_API_KEY || !process.env.GEMINI_MODEL) {
    console.error('Set KEYCLOAK_ISSUER_URL, KEYCLOAK_AUDIENCE, GEMINI_API_KEY and GEMINI_MODEL before starting.');
    process.exit(1);
  }
  createServer((request, response) => { void handle(request, response); }).listen(port, '127.0.0.1', () => {
    console.log(`AI Assistant API listening on http://127.0.0.1:${port}`);
  });
}
