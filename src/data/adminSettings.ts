import { supabase } from '@/lib/supabase';

const LOCAL_STORAGE_KEY = 'aisec-admin-settings-v1';

type SettingsDocument = Record<string, unknown>;

/** Loads the signed-in user's saved settings, falling back to database defaults. */
export async function loadAdminSettings<T extends SettingsDocument>(defaults: T): Promise<T> {
  if (!supabase) {
    try {
      const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
      return stored ? { ...defaults, ...JSON.parse(stored) as SettingsDocument } as T : defaults;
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
  if (saved?.settings) return { ...defaults, ...saved.settings as SettingsDocument } as T;

  const { data: seeded, error: defaultsError } = await supabase
    .from('admin_settings_defaults')
    .select('settings')
    .eq('id', 'default')
    .maybeSingle();
  if (defaultsError) throw defaultsError;
  return seeded?.settings ? { ...defaults, ...seeded.settings as SettingsDocument } as T : defaults;
}

/** Saves settings for the current Supabase user. Without Supabase, uses local browser storage for the demo. */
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
