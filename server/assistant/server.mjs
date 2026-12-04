// This file starts the private AI API used only by the assistant module.
// It checks the dashboard origin and Keycloak token before returning data or calling Gemini.
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { authenticateKeycloak } from './auth.mjs';
import { getAssistantData } from './dataSource.mjs';
import { generateAnswer } from './aiClient.mjs';
import { buildTaskPrompt, TASKS } from './tasks.mjs';

const port = Number(process.env.ASSISTANT_PORT || 8787);
const dashboardOrigin = process.env.DASHBOARD_ORIGIN || 'http://localhost:5173';
const maxPerMinute = 10;
let requestTimes = [];

function sendJson(response, status, data) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  response.end(JSON.stringify(data));
}

async function readJson(request) {
  let body = '';
  for await (const chunk of request) {
    body += chunk;
    if (body.length > 4096) throw new Error('Request is too large.');
  }
  try { return JSON.parse(body || '{}'); } catch { throw new Error('Request body must be valid JSON.'); }
}

async function handle(request, response) {
  const url = new URL(request.url || '/', `http://localhost:${port}`);
  if (!url.pathname.startsWith('/api/ai/')) return sendJson(response, 404, { error: 'Not found.' });

  // Require the browser's exact dashboard origin to reduce cross-origin abuse.
  if (request.headers.origin !== dashboardOrigin) return sendJson(response, 403, { error: 'Origin not allowed.' });

  try {
    // Every API route, including the records picker, requires a valid Keycloak access token.
    const user = await authenticateKeycloak(request.headers.authorization);
    if (request.method === 'GET' && url.pathname === '/api/ai/data') {
      return sendJson(response, 200, { evidence_source: 'demo', ...getAssistantData() });
    }

    if (request.method !== 'POST') return sendJson(response, 405, { error: 'Method not allowed.' });
    const now = Date.now();
    requestTimes = requestTimes.filter((time) => now - time < 60_000);
    if (requestTimes.length >= maxPerMinute) return sendJson(response, 429, { error: 'Request limit reached. Try again shortly.' });
    requestTimes.push(now);

    const taskName = url.pathname.slice('/api/ai/'.length);
    const task = TASKS[taskName];
    if (!task) return sendJson(response, 404, { error: 'Unknown assistant task.' });
    const input = await readJson(request);
    const data = getAssistantData();
    const prompt = buildTaskPrompt(taskName, input, data);
    const answer = await generateAnswer(prompt);
    // Avoid logging user identity, request data, tokens, provider errors, or secrets.
    console.info(`[ai-assistant] ${taskName} request completed for authenticated user.`);
    return sendJson(response, 200, { task: taskName, evidence_source: 'demo', answer, user: user.sub });
  } catch (error) {
    const status = error.code === 'UNAUTHORIZED' ? 401 : error.code === 'INVALID_REQUEST' ? 400 : 502;
    // Log only a fixed safe message. Never log authorization headers or provider errors.
    console.warn('[ai-assistant] Request rejected or provider unavailable.');
    return sendJson(response, status, { error: status === 401 ? 'Valid Keycloak sign-in required.' : (error.message || 'Assistant request failed.') });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!process.env.KEYCLOAK_ISSUER_URL || !process.env.KEYCLOAK_AUDIENCE || !process.env.GEMINI_API_KEY || !process.env.GEMINI_MODEL) {
    console.error('Set KEYCLOAK_ISSUER_URL, KEYCLOAK_AUDIENCE, GEMINI_API_KEY and GEMINI_MODEL before starting.');
    process.exit(1);
  }
  createServer((request, response) => { void handle(request, response); }).listen(port, '127.0.0.1', () => {
    console.log(`AI Assistant API listening on http://127.0.0.1:${port}`);
  });
}
