import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

type AuthUser = Pick<User, 'email' | 'user_metadata'>;
interface AuthResult { error: string | null }
interface AuthContextValue {
  user: AuthUser | null;
  session: Session | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signUp: (email: string, password: string, displayName: string) => Promise<AuthResult>;
  updateDisplayName: (displayName: string) => Promise<string | null>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<string | null>;
  signOut: () => Promise<void>;
}
interface LocalAccount { email: string; password: string; displayName: string }
const AuthContext = createContext<AuthContextValue | undefined>(undefined);
const localAccountKey = 'aisec-local-account';
const localSessionKey = 'aisec-local-session';
const seededAdminEmail = 'admin@aisec.local';
const configuredAdminEmail = import.meta.env.VITE_ADMIN_EMAIL?.trim();

// Reads the optional local demo account from browser storage.
function readLocalAccount(): LocalAccount | null {
  const stored = localStorage.getItem(localAccountKey);
  return stored ? JSON.parse(stored) as LocalAccount : null;
}

// Reads the current local demo session from browser storage.
function readLocalUser(): AuthUser | null {
  const stored = localStorage.getItem(localSessionKey);
  return stored ? JSON.parse(stored) as AuthUser : null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setUser(readLocalUser());
      setLoading(false);
      return;
    }
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (mounted) {
        setSession(data.session);
        setUser(data.session?.user ?? null);
        setLoading(false);
      }
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (mounted) {
        setSession(nextSession);
        setUser(nextSession?.user ?? null);
      }
    });
    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  // Signs in using hosted Supabase Auth or the optional local demo account.
  const signIn = async (usernameOrEmail: string, password: string): Promise<AuthResult> => {
    if (supabase) {
      const email = usernameOrEmail === 'admin' ? configuredAdminEmail || seededAdminEmail : usernameOrEmail;
      const result = await supabase.auth.signInWithPassword({ email, password });
      return { error: result.error?.message ?? null };
    }
    const account = readLocalAccount();
    const isDemoLogin = usernameOrEmail === 'admin' && password === 'ai_dec';
    if ((!account || account.email !== usernameOrEmail || account.password !== password) && !isDemoLogin) return { error: 'The email or password is not correct.' };
    const nextUser: AuthUser = { email: isDemoLogin ? 'admin' : account?.email ?? usernameOrEmail, user_metadata: { display_name: isDemoLogin ? 'Amelia Rahman' : account?.displayName ?? usernameOrEmail } };
    localStorage.setItem(localSessionKey, JSON.stringify(nextUser));
    setUser(nextUser);
    return { error: null };
  };

  // Creates an account through Supabase or stores demo account details locally.
  const signUp = async (email: string, password: string, displayName: string): Promise<AuthResult> => {
    if (supabase) {
      const result = await supabase.auth.signUp({ email, password, options: { data: { display_name: displayName } } });
      return { error: result.error?.message ?? null };
    }
    localStorage.setItem(localAccountKey, JSON.stringify({ email, password, displayName } satisfies LocalAccount));
    return { error: null };
  };

  // Updates the name displayed in the dashboard and persists it in the account profile.
  const updateDisplayName = async (displayName: string): Promise<string | null> => {
    if (supabase) {
      const { data, error } = await supabase.auth.updateUser({ data: { display_name: displayName } });
      if (error) return error.message;
      if (data.user) setUser(data.user);
      return null;
    }
    const currentUser = readLocalUser();
    if (currentUser) {
      const nextUser: AuthUser = { ...currentUser, user_metadata: { ...currentUser.user_metadata, display_name: displayName } };
      localStorage.setItem(localSessionKey, JSON.stringify(nextUser));
      setUser(nextUser);
    }
    const account = readLocalAccount();
    if (account) localStorage.setItem(localAccountKey, JSON.stringify({ ...account, displayName }));
    return null;
  };

  // Reauthenticates with the current password, then changes it through the auth provider.
  const changePassword = async (currentPassword: string, newPassword: string): Promise<string | null> => {
    if (supabase) {
      const currentEmail = user?.email;
      if (!currentEmail) return 'No signed-in email is available for password verification.';
      const { error: signInError } = await supabase.auth.signInWithPassword({ email: currentEmail, password: currentPassword });
      if (signInError) return 'Current password is incorrect.';
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      return error?.message ?? null;
    }
    const account = readLocalAccount();
    if (!account) return 'Password changes require a configured account.';
    if (account.password !== currentPassword) return 'Current password is incorrect.';
    localStorage.setItem(localAccountKey, JSON.stringify({ ...account, password: newPassword }));
    return null;
  };

  // Signs out of Supabase or clears the local demo session.
  const signOut = async () => {
    if (supabase) await supabase.auth.signOut();
    else {
      localStorage.removeItem(localSessionKey);
      setUser(null);
    }
  };

  return <AuthContext.Provider value={{ user, session, loading, signIn, signUp, updateDisplayName, changePassword, signOut }}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
