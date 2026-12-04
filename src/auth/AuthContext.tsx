import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export interface AuthUser {
  email?: string;
  user_metadata: { display_name?: string };
}

interface TokenSet {
  access_token: string;
  expires_at: number;
  refresh_token?: string;
  id_token?: string;
}

interface KeycloakConfig {
  baseUrl: string;
  realm: string;
  clientId: string;
  redirectUri: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  error: string;
  login: () => Promise<void>;
  signOut: () => void;
  accessToken: string | null;
  updateDisplayName: (displayName: string) => Promise<string | null>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<string | null>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);
const tokenStorageKey = 'aisec-keycloak-session';
const stateStorageKey = 'aisec-keycloak-state';
const verifierStorageKey = 'aisec-keycloak-verifier';

function getConfig(): KeycloakConfig | null {
  const baseUrl = import.meta.env.VITE_KEYCLOAK_URL?.replace(/\/+$/, '');
  const realm = import.meta.env.VITE_KEYCLOAK_REALM;
  const clientId = import.meta.env.VITE_KEYCLOAK_CLIENT_ID;
  const redirectUri = import.meta.env.VITE_KEYCLOAK_REDIRECT_URI || window.location.origin + '/';
  return baseUrl && realm && clientId ? { baseUrl, realm, clientId, redirectUri } : null;
}

function endpoint(config: KeycloakConfig, path: string) {
  return `${config.baseUrl}/realms/${encodeURIComponent(config.realm)}/protocol/openid-connect/${path}`;
}

function accountEndpoint(config: KeycloakConfig, path = '') {
  return `${config.baseUrl}/realms/${encodeURIComponent(config.realm)}/account${path}`;
}

// Return a friendly message for common account API errors without exposing response details.
function accountRequestError(status: number, action: string) {
  if (status === 401) return 'Your Keycloak session expired. Sign in again and retry.';
  if (status === 403) return `Keycloak denied the ${action}. Check that the client has permission to manage the signed-in user's account.`;
  if (status === 400) return `Keycloak rejected the ${action}. Check the supplied information and your realm's account policies.`;
  return `Could not ${action}. Check that Keycloak is available and try again.`;
}

function toBase64Url(bytes: Uint8Array) {
  let binary = '';
  bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function randomString(length = 32) {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return toBase64Url(bytes);
}

function readStoredTokens(): TokenSet | null {
  try {
    const stored = sessionStorage.getItem(tokenStorageKey);
    if (!stored) return null;
    const tokens = JSON.parse(stored) as TokenSet;
    return tokens.access_token && Number.isFinite(tokens.expires_at) ? tokens : null;
  } catch {
    sessionStorage.removeItem(tokenStorageKey);
    return null;
  }
}

function saveTokens(tokens: TokenSet) {
  sessionStorage.setItem(tokenStorageKey, JSON.stringify(tokens));
}

function decodeJwtPayload(token?: string): Record<string, unknown> {
  if (!token) return {};
  try {
    const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(part.padEnd(Math.ceil(part.length / 4) * 4, '='))) as Record<string, unknown>;
  } catch {
    return {};
  }
}

function userFromClaims(claims: Record<string, unknown>): AuthUser {
  const email = typeof claims.email === 'string' ? claims.email : undefined;
  const displayName = typeof claims.name === 'string'
    ? claims.name
    : typeof claims.preferred_username === 'string' ? claims.preferred_username : email;
  return { email, user_metadata: { display_name: displayName } };
}

async function getUser(tokens: TokenSet): Promise<AuthUser> {
  const config = getConfig();
  if (!config) throw new Error('Keycloak is not configured. Check the VITE_KEYCLOAK_* environment variables.');
  try {
    const response = await fetch(endpoint(config, 'userinfo'), {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });
    if (!response.ok) throw new Error('User profile request failed');
    return userFromClaims(await response.json() as Record<string, unknown>);
  } catch {
    // Profile claims are only used to display the signed-in user in the UI.
    return userFromClaims(decodeJwtPayload(tokens.id_token) || decodeJwtPayload(tokens.access_token));
  }
}

async function requestTokens(body: Record<string, string>, config: KeycloakConfig): Promise<TokenSet> {
  const response = await fetch(endpoint(config, 'token'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: config.clientId, ...body }),
  });
  if (!response.ok) {
    throw new Error('Keycloak sign-in could not be completed. Check the client redirect URI and Web Origins configuration.');
  }
  const result = await response.json() as { access_token: string; expires_in: number; refresh_token?: string; id_token?: string };
  return {
    access_token: result.access_token,
    refresh_token: result.refresh_token,
    id_token: result.id_token,
    expires_at: Date.now() + result.expires_in * 1000,
  };
}

async function refreshTokens(tokens: TokenSet, config: KeycloakConfig): Promise<TokenSet> {
  if (!tokens.refresh_token) throw new Error('Your sign-in has expired. Please sign in again.');
  const refreshed = await requestTokens({ grant_type: 'refresh_token', refresh_token: tokens.refresh_token }, config);
  return { ...refreshed, refresh_token: refreshed.refresh_token || tokens.refresh_token, id_token: refreshed.id_token || tokens.id_token };
}

let initializationPromise: Promise<{ tokens: TokenSet | null; error: string }> | null = null;

function initializeKeycloak(): Promise<{ tokens: TokenSet | null; error: string }> {
  if (initializationPromise) return initializationPromise;
  initializationPromise = (async () => {
    const config = getConfig();
    if (!config) return { tokens: null, error: 'Keycloak is not configured. Add the VITE_KEYCLOAK_* values to your deployment environment.' };

    const query = new URLSearchParams(window.location.search);
    const oauthError = query.get('error');
    if (oauthError) {
      const description = query.get('error_description');
      window.history.replaceState({}, document.title, window.location.pathname + window.location.hash);
      sessionStorage.removeItem(stateStorageKey);
      sessionStorage.removeItem(verifierStorageKey);
      return { tokens: null, error: description || 'Keycloak sign-in was cancelled or failed.' };
    }

    const code = query.get('code');
    if (code) {
      const returnedState = query.get('state');
      const expectedState = sessionStorage.getItem(stateStorageKey);
      const verifier = sessionStorage.getItem(verifierStorageKey);
      sessionStorage.removeItem(stateStorageKey);
      sessionStorage.removeItem(verifierStorageKey);
      window.history.replaceState({}, document.title, window.location.pathname + window.location.hash);
      if (!returnedState || !expectedState || returnedState !== expectedState || !verifier) {
        return { tokens: null, error: 'Sign-in could not be verified. Please try again.' };
      }
      try {
        const tokens = await requestTokens({
          grant_type: 'authorization_code',
          code,
          redirect_uri: config.redirectUri,
          code_verifier: verifier,
        }, config);
        saveTokens(tokens);
        return { tokens, error: '' };
      } catch (error) {
        return { tokens: null, error: error instanceof Error ? error.message : 'Keycloak sign-in failed.' };
      }
    }

    let tokens = readStoredTokens();
    if (!tokens) return { tokens: null, error: '' };
    try {
      if (tokens.expires_at < Date.now() + 30_000) tokens = await refreshTokens(tokens, config);
      saveTokens(tokens);
      return { tokens, error: '' };
    } catch {
      sessionStorage.removeItem(tokenStorageKey);
      return { tokens: null, error: 'Your session expired. Please sign in again.' };
    }
  })();
  return initializationPromise;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [tokens, setTokens] = useState<TokenSet | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    void initializeKeycloak().then(async (result) => {
      if (!mounted) return;
      setError(result.error);
      setTokens(result.tokens);
      if (result.tokens) setUser(await getUser(result.tokens));
      setLoading(false);
    }).catch(() => {
      if (mounted) {
        setError('Unable to connect to Keycloak. Check the server URL and try again.');
        setLoading(false);
      }
    });
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    if (!tokens) return;
    const config = getConfig();
    if (!config) return;
    const delay = Math.max(1000, tokens.expires_at - Date.now() - 60_000);
    const timer = window.setTimeout(() => {
      void refreshTokens(tokens, config).then(async (nextTokens) => {
        saveTokens(nextTokens);
        setTokens(nextTokens);
        setUser(await getUser(nextTokens));
      }).catch(() => {
        sessionStorage.removeItem(tokenStorageKey);
        setTokens(null);
        setUser(null);
        setError('Your session expired. Please sign in again.');
      });
    }, delay);
    return () => window.clearTimeout(timer);
  }, [tokens]);

  const login = useCallback(async () => {
    const config = getConfig();
    if (!config) {
      setError('Keycloak is not configured. Add the VITE_KEYCLOAK_* values to your deployment environment.');
      return;
    }
    try {
      const verifier = randomString(48);
      const state = randomString(32);
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
      const challenge = toBase64Url(new Uint8Array(digest));
      sessionStorage.setItem(stateStorageKey, state);
      sessionStorage.setItem(verifierStorageKey, verifier);
      const authorizeUrl = new URL(endpoint(config, 'auth'));
      authorizeUrl.search = new URLSearchParams({
        client_id: config.clientId,
        redirect_uri: config.redirectUri,
        response_type: 'code',
        scope: 'openid profile email',
        state,
        code_challenge: challenge,
        code_challenge_method: 'S256',
      }).toString();
      window.location.assign(authorizeUrl.toString());
    } catch {
      setError('Could not start secure sign-in. Please ensure you are accessing the site over HTTPS.');
    }
  }, []);

  const signOut = useCallback(() => {
    const config = getConfig();
    const idToken = tokens?.id_token;
    sessionStorage.removeItem(tokenStorageKey);
    sessionStorage.removeItem(stateStorageKey);
    sessionStorage.removeItem(verifierStorageKey);
    setTokens(null);
    setUser(null);
    if (!config) return;
    const logoutUrl = new URL(endpoint(config, 'logout'));
    logoutUrl.search = new URLSearchParams({
      client_id: config.clientId,
      post_logout_redirect_uri: config.redirectUri,
      ...(idToken ? { id_token_hint: idToken } : {}),
    }).toString();
    window.location.assign(logoutUrl.toString());
  }, [tokens]);

  // Save the display name to the signed-in user's Keycloak account profile.
  const updateDisplayName = useCallback(async (displayName: string): Promise<string | null> => {
    const config = getConfig();
    if (!config || !tokens?.access_token) return 'You must be signed in to update your profile.';
    const cleanName = displayName.trim();
    if (!cleanName) return 'Enter a display name.';

    try {
      const currentResponse = await fetch(accountEndpoint(config), {
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${tokens.access_token}`,
        },
      });
      if (!currentResponse.ok) return accountRequestError(currentResponse.status, 'load the account profile');

      const account = await currentResponse.json() as { firstName?: string; lastName?: string; [key: string]: unknown };
      const [firstName, ...lastNameParts] = cleanName.split(/\s+/);
      const updateResponse = await fetch(accountEndpoint(config), {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${tokens.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...account,
          firstName,
          lastName: lastNameParts.join(' '),
        }),
      });
      if (!updateResponse.ok) return accountRequestError(updateResponse.status, 'update the account profile');

      setUser((current) => current
        ? { ...current, user_metadata: { ...current.user_metadata, display_name: cleanName } }
        : current);
      return null;
    } catch {
      return 'Could not reach Keycloak to update your profile. Check your connection and try again.';
    }
  }, [tokens]);

  // Change the password through Keycloak, which validates the current password and realm policy.
  const changePassword = useCallback(async (currentPassword: string, newPassword: string): Promise<string | null> => {
    const config = getConfig();
    if (!config || !tokens?.access_token) return 'You must be signed in to change your password.';
    if (!currentPassword || !newPassword) return 'Enter both your current and new password.';

    try {
      const response = await fetch(accountEndpoint(config, '/credentials/password'), {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${tokens.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          currentPassword,
          newPassword,
          confirmation: newPassword,
        }),
      });
      return response.ok ? null : accountRequestError(response.status, 'change the password');
    } catch {
      return 'Could not reach Keycloak to change your password. Check your connection and try again.';
    }
  }, [tokens]);

  const value = useMemo(() => ({
    user,
    loading,
    error,
    login,
    signOut,
    accessToken: tokens?.access_token ?? null,
    updateDisplayName,
    changePassword,
  }), [user, loading, error, login, signOut, tokens, updateDisplayName, changePassword]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
