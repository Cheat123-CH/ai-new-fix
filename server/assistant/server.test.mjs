import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import test from 'node:test';

process.env.DASHBOARD_ORIGIN = 'http://localhost:5173';
process.env.KEYCLOAK_ISSUER_URL = 'https://issuer.example/realms/test';
process.env.KEYCLOAK_AUDIENCE = 'assistant-api';

const { handle } = await import('./server.mjs');

test('serves health, CORS preflight, and a consistent unauthorized response', async () => {
  const server = createServer((request, response) => { void handle(request, response); });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  try {
    const health = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: 'http://localhost:5173' },
    });
    assert.equal(health.status, 200);
    assert.equal(health.headers.get('access-control-allow-origin'), 'http://localhost:5173');
    assert.deepEqual(await health.json(), {
      success: true,
      data: { status: 'ok' },
      message: 'Assistant API is ready.',
    });

    const preflight = await fetch(`${baseUrl}/api/ai/data`, {
      method: 'OPTIONS',
      headers: {
        Origin: 'http://localhost:5173',
        'Access-Control-Request-Method': 'GET',
        'Access-Control-Request-Headers': 'authorization',
      },
    });
    assert.equal(preflight.status, 204);
    assert.equal(preflight.headers.get('access-control-allow-origin'), 'http://localhost:5173');

    const records = await fetch(`${baseUrl}/api/ai/data`, {
      headers: { Origin: 'http://localhost:5173' },
    });
    assert.equal(records.status, 401);
    assert.deepEqual(await records.json(), {
      success: false,
      data: null,
      message: 'Valid Keycloak sign-in required.',
    });
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
});
