import { createClient, type SupabaseClient, type User as SupabaseAuthUser } from '@supabase/supabase-js';

const supabaseUrl = (
  process.env.SUPABASE_URL ||
  process.env.VITE_SUPABASE_URL ||
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  ''
).trim();

const supabaseServiceRoleKey = (
  process.env.SUPABASE_SECRET_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  ''
).trim();

const supabaseAnonKey = (
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  process.env.SUPABASE_PUBLISHABLE_KEY ||
  process.env.SUPABASE_PUBLISHABLE_DEFAULT_KEY ||
  process.env.VITE_SUPABASE_ANON_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  ''
).trim();

let cachedAdminClient: SupabaseClient | null = null;

export function getSupabaseAdmin(): SupabaseClient | null {
  if (!supabaseUrl || !supabaseServiceRoleKey) {
    return null;
  }
  if (!cachedAdminClient) {
    cachedAdminClient = createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
  }
  return cachedAdminClient;
}

export function getSupabasePublicConfig(): {
  supabaseUrl: string | null;
  supabaseAnonKey: string | null;
  configuredForBrowser: boolean;
} {
  const safeBrowserKey =
    supabaseAnonKey && !supabaseAnonKey.startsWith('sb_secret_')
      ? supabaseAnonKey
      : '';
  return {
    supabaseUrl: supabaseUrl || null,
    supabaseAnonKey: safeBrowserKey || null,
    configuredForBrowser: Boolean(supabaseUrl && safeBrowserKey),
  };
}

export function getSupabaseConfigStatus(): {
  hasUrl: boolean;
  hasPublishableKey: boolean;
  hasSecretKey: boolean;
} {
  const safeBrowserKey =
    supabaseAnonKey && !supabaseAnonKey.startsWith('sb_secret_')
      ? supabaseAnonKey
      : '';
  return {
    hasUrl: Boolean(supabaseUrl),
    hasPublishableKey: Boolean(safeBrowserKey),
    hasSecretKey: Boolean(supabaseServiceRoleKey),
  };
}

export async function verifySupabaseAccessToken(
  accessToken: string
): Promise<SupabaseAuthUser | null> {
  const admin = getSupabaseAdmin();
  if (!admin || !accessToken) return null;

  const { data, error } = await admin.auth.getUser(accessToken);
  if (error || !data?.user) {
    return null;
  }
  return data.user;
}

export interface SupabaseAuthTokenResponse {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
  token_type?: string;
  user?: SupabaseAuthUser;
  error?: string;
  error_description?: string;
  error_code?: string;
  msg?: string;
  message?: string;
}

function getServerAuthApiKey(): string {
  return supabaseAnonKey || supabaseServiceRoleKey;
}

async function parseAuthJsonSafe<T extends Record<string, unknown>>(res: globalThis.Response): Promise<T> {
  const text = await res.text().catch(() => '');
  if (!text) return {} as T;
  try {
    return JSON.parse(text) as T;
  } catch {
    return {} as T;
  }
}

export async function signInSupabaseWithPassword(
  email: string,
  password: string
): Promise<{
  ok: boolean;
  status: number;
  session?: { accessToken: string; refreshToken: string; expiresIn?: number };
  user?: SupabaseAuthUser;
  errorCode?: string;
  errorMessage?: string;
}> {
  if (!supabaseUrl || !getServerAuthApiKey()) {
    return {
      ok: false,
      status: 503,
      errorCode: 'supabase_unconfigured',
      errorMessage: 'Supabase authentication is not configured on the server.',
    };
  }

  const res = await fetch(`${supabaseUrl}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      apikey: getServerAuthApiKey(),
    },
    body: JSON.stringify({ email, password }),
  });

  const data = await parseAuthJsonSafe<SupabaseAuthTokenResponse & Record<string, unknown>>(res);
  if (!res.ok || !data.access_token || !data.user) {
    return {
      ok: false,
      status: res.status,
      errorCode: data.error_code || data.error,
      errorMessage:
        data.msg ||
        data.error_description ||
        data.message ||
        (res.status === 403
          ? 'Authentication request rejected by Supabase Auth.'
          : 'Invalid login credentials.'),
    };
  }

  return {
    ok: true,
    status: res.status,
    session: {
      accessToken: data.access_token,
      refreshToken: data.refresh_token || '',
      expiresIn: data.expires_in,
    },
    user: data.user,
  };
}

export async function signUpSupabaseUser(payload: {
  email: string;
  password: string;
  fullName: string;
  mobileNumber: string;
}): Promise<{
  ok: boolean;
  status: number;
  user?: SupabaseAuthUser;
  session?: { accessToken: string; refreshToken: string; expiresIn?: number };
  errorCode?: string;
  errorMessage?: string;
}> {
  const admin = getSupabaseAdmin();
  if (admin) {
    const { data: createdData, error: createError } = await admin.auth.admin.createUser({
      email: payload.email,
      password: payload.password,
      email_confirm: true,
      user_metadata: {
        full_name: payload.fullName,
        mobile_number: payload.mobileNumber,
      },
    });

    if (createError || !createdData?.user) {
      const msg = (createError?.message || '').toLowerCase();
      const code = (createError as { code?: string } | null)?.code;
      if (
        code === 'email_exists' ||
        code === 'user_already_exists' ||
        msg.includes('already registered') ||
        msg.includes('already exists')
      ) {
        return {
          ok: false,
          status: 409,
          errorCode: 'user_already_exists',
          errorMessage: 'An account with this email already exists.',
        };
      }
      return {
        ok: false,
        status: (createError as { status?: number } | null)?.status || 400,
        errorCode: code,
        errorMessage: createError?.message || 'Registration failed.',
      };
    }

    const signInRes = await signInSupabaseWithPassword(payload.email, payload.password);
    return {
      ok: true,
      status: 201,
      user: signInRes.user || createdData.user,
      session: signInRes.ok ? signInRes.session : undefined,
    };
  }

  const apiKey = getServerAuthApiKey();
  if (!supabaseUrl || !apiKey) {
    return {
      ok: false,
      status: 503,
      errorCode: 'supabase_unconfigured',
      errorMessage: 'Supabase authentication is not configured on the server.',
    };
  }

  const res = await fetch(`${supabaseUrl}/auth/v1/signup`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      apikey: apiKey,
    },
    body: JSON.stringify({
      email: payload.email,
      password: payload.password,
      data: {
        full_name: payload.fullName,
        mobile_number: payload.mobileNumber,
      },
    }),
  });

  const data = await parseAuthJsonSafe<
    SupabaseAuthTokenResponse & Record<string, unknown> & { id?: string; email?: string }
  >(res);

  if (!res.ok) {
    return {
      ok: false,
      status: res.status,
      errorCode: data.error_code || data.error,
      errorMessage: data.msg || data.error_description || data.message || 'Registration failed.',
    };
  }

  const authUser = data.user || (data.id ? (data as unknown as SupabaseAuthUser) : undefined);

  return {
    ok: true,
    status: res.status,
    user: authUser,
    session:
      data.access_token && authUser
        ? {
            accessToken: data.access_token,
            refreshToken: data.refresh_token || '',
            expiresIn: data.expires_in,
          }
        : undefined,
  };
}

export async function refreshSupabaseSession(refreshToken: string): Promise<{
  ok: boolean;
  session?: { accessToken: string; refreshToken: string; expiresIn?: number };
  user?: SupabaseAuthUser;
}> {
  const apiKey = getServerAuthApiKey();
  if (!supabaseUrl || !apiKey || !refreshToken) {
    return { ok: false };
  }

  const res = await fetch(`${supabaseUrl}/auth/v1/token?grant_type=refresh_token`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      apikey: apiKey,
    },
    body: JSON.stringify({ refresh_token: refreshToken }),
  });

  const data = await parseAuthJsonSafe<SupabaseAuthTokenResponse & Record<string, unknown>>(res);
  if (!res.ok || !data.access_token || !data.user) {
    return { ok: false };
  }

  return {
    ok: true,
    session: {
      accessToken: data.access_token,
      refreshToken: data.refresh_token || refreshToken,
      expiresIn: data.expires_in,
    },
    user: data.user,
  };
}

export async function findSupabaseAuthUserByEmail(
  email: string
): Promise<SupabaseAuthUser | null> {
  const admin = getSupabaseAdmin();
  if (!admin) return null;

  const target = email.trim().toLowerCase();
  let page = 1;
  const perPage = 200;

  while (page <= 20) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage });
    if (error || !data?.users?.length) break;
    const match = data.users.find((u) => (u.email || '').toLowerCase() === target);
    if (match) return match;
    if (data.users.length < perPage) break;
    page += 1;
  }
  return null;
}

export async function sendSupabasePasswordReset(
  email: string,
  redirectTo: string
): Promise<{ ok: boolean; errorMessage?: string }> {
  const admin = getSupabaseAdmin();
  if (!admin) {
    return { ok: false, errorMessage: 'Supabase authentication is not configured.' };
  }

  const { error } = await admin.auth.resetPasswordForEmail(email, { redirectTo });
  if (error) {
    return { ok: false, errorMessage: error.message };
  }
  return { ok: true };
}
