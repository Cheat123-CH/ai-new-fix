import { supabase } from '@/lib/supabase';

const LOCAL_STORAGE_KEY = 'aisec-admin-settings-v1';

type SettingsDocument = Record<string, unknown>;

// Combines stored values with defaults recursively so partially saved nested
// sections keep their default fields instead of losing them.
function mergeSettings<T extends SettingsDocument>(defaults: T, stored: SettingsDocument): T {
  const merged: SettingsDocument = { ...defaults };
  for (const [key, value] of Object.entries(stored)) {
    const defaultValue = defaults[key];
    if (value && typeof value === 'object' && !Array.isArray(value)
      && defaultValue && typeof defaultValue === 'object' && !Array.isArray(defaultValue)) {
      merged[key] = mergeSettings(defaultValue as SettingsDocument, value as SettingsDocument);
    } else {
      merged[key] = value;
    }
  }
  return merged as T;
}

// Load the browser copy used by the Keycloak-only prototype when no Supabase session exists.
function loadLocalSettings<T extends SettingsDocument>(defaults: T): T {
  try {
    const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
    return stored ? mergeSettings(defaults, JSON.parse(stored) as SettingsDocument) : defaults;
  } catch {
    return defaults;
  }
}

// Loads a user's saved settings, using defaults for any values not saved yet.
export async function loadAdminSettings<T extends SettingsDocument>(defaults: T): Promise<T> {
  if (!supabase) {
    return loadLocalSettings(defaults);
  }

  // This app signs in with Keycloak, so a configured Supabase client may still have no session.
  // Use browser storage for this prototype instead of making Settings fail to load.
  const { data: sessionResult, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw sessionError;
  if (!sessionResult.session) return loadLocalSettings(defaults);

  const { data: userResult, error: userError } = await supabase.auth.getUser();
  if (userError) throw userError;
  if (!userResult.user) throw new Error('You must be signed in to load administrator settings.');

  const { data: saved, error: savedError } = await supabase
    .from('admin_settings')
    .select('settings')
    .eq('user_id', userResult.user.id)
    .maybeSingle();
  if (savedError) throw savedError;
  if (saved?.settings) return mergeSettings(defaults, saved.settings as SettingsDocument);

  const { data: seeded, error: defaultsError } = await supabase
    .from('admin_settings_defaults')
    .select('settings')
    .eq('id', 'default')
    .maybeSingle();
  if (defaultsError) throw defaultsError;
  return seeded?.settings ? mergeSettings(defaults, seeded.settings as SettingsDocument) : defaults;
}

// Saves to the signed-in Supabase user's row, or locally when using Keycloak-only auth.
export async function saveAdminSettings(settings: SettingsDocument): Promise<void> {
  if (!supabase) {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(settings));
    return;
  }

  // Do not call Supabase as though it shares the Keycloak session; it does not.
  const { data: sessionResult, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw sessionError;
  if (!sessionResult.session) {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(settings));
    return;
  }

  const { data: userResult, error: userError } = await supabase.auth.getUser();
  if (userError) throw userError;
  if (!userResult.user) throw new Error('You must be signed in to save administrator settings.');

  const { error } = await supabase.from('admin_settings').upsert({
    user_id: userResult.user.id,
    settings,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'user_id' });
  if (error) throw error;
}
