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

// Loads a user's saved settings, using defaults for any values not saved yet.
export async function loadAdminSettings<T extends SettingsDocument>(defaults: T): Promise<T> {
  if (!supabase) {
    try {
      const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
      return stored ? mergeSettings(defaults, JSON.parse(stored) as SettingsDocument) : defaults;
    } catch {
      return defaults;
    }
  }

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

// Saves the supplied settings document to the signed-in user's row, or to
// browser storage for the no-Supabase demo. Browser storage persists on refresh.
export async function saveAdminSettings(settings: SettingsDocument): Promise<void> {
  if (!supabase) {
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
