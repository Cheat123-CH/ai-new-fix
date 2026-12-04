// This file verifies dashboard access tokens using the Keycloak realm's public signing keys.
// It never stores or prints tokens; invalid, expired, wrong-issuer, or wrong-audience tokens are rejected.
import { createRemoteJWKSet, jwtVerify } from 'jose';

const issuer = (process.env.KEYCLOAK_ISSUER_URL || '').replace(/\/+$/, '');
const audience = process.env.KEYCLOAK_AUDIENCE || '';
const jwks = issuer ? createRemoteJWKSet(new URL(`${issuer}/protocol/openid-connect/certs`)) : null;

export async function authenticateKeycloak(header = '') {
  const match = /^Bearer\s+(\S+)$/i.exec(header);
  if (!match || !jwks || !audience) {
    const error = new Error('A valid Keycloak token is required.');
    error.code = 'UNAUTHORIZED';
    throw error;
  }
  try {
    const { payload } = await jwtVerify(match[1], jwks, { issuer, audience });
    return { sub: typeof payload.sub === 'string' ? payload.sub : 'authenticated-user' };
  } catch {
    const error = new Error('Token verification failed.');
    error.code = 'UNAUTHORIZED';
    throw error;
  }
}
