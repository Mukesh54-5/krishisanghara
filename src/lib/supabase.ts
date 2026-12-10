import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export interface PublicSupabaseConfig {
  supabaseUrl: string | null;
  supabaseAnonKey: string | null;
  configuredForBrowser: boolean;
}

let cachedConfig: PublicSupabaseConfig | null = null;
let cachedClient: SupabaseClient | null = null;
let pendingInit: Promise<SupabaseClient | null> | null = null;

export async function getPublicSupabaseConfig(): Promise<PublicSupabaseConfig> {
  const buildUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
  const buildAnon = (
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    import.meta.env.VITE_SUPABASE_ANON_KEY ||
    ''
  ).trim();

  if (buildUrl && buildAnon) {
    cachedConfig = {
      supabaseUrl: buildUrl,
      supabaseAnonKey: buildAnon,
      configuredForBrowser: true,
    };
    return cachedConfig;
  }

  if (cachedConfig) return cachedConfig;

  try {
    const res = await fetch('/api/auth/config', { credentials: 'same-origin' });
    if (res.ok) {
      const data = (await res.json()) as Partial<PublicSupabaseConfig>;
      cachedConfig = {
        supabaseUrl: data.supabaseUrl || buildUrl || null,
        supabaseAnonKey: data.supabaseAnonKey || buildAnon || null,
        configuredForBrowser: Boolean(
          (data.supabaseUrl || buildUrl) && (data.supabaseAnonKey || buildAnon)
        ),
      };
      return cachedConfig;
    }
  } catch {
    // Ignore transient network errors when fetching public auth config
  }

  return {
    supabaseUrl: buildUrl || null,
    supabaseAnonKey: buildAnon || null,
    configuredForBrowser: false,
  };
}

export async function getSupabaseClient(): Promise<SupabaseClient | null> {
  if (cachedClient) return cachedClient;
  if (pendingInit) return pendingInit;

  pendingInit = (async () => {
    const cfg = await getPublicSupabaseConfig();
    if (!cfg.supabaseUrl || !cfg.supabaseAnonKey) {
      return null;
    }
    cachedClient = createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, {
      auth: {
        flowType: 'pkce',
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
      },
    });
    return cachedClient;
  })().finally(() => {
    pendingInit = null;
  });

  return pendingInit;
}
