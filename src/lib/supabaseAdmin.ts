import { createClient, type SupabaseClient, type User as SupabaseAuthUser } from '@supabase/supabase-js';

const supabaseUrl = (
  process.env.SUPABASE_URL ||
  process.env.VITE_SUPABASE_URL ||
  ''
).trim();

const supabaseServiceRoleKey = (
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  ''
).trim();

const supabaseAnonKey = (
  process.env.VITE_SUPABASE_ANON_KEY ||
  process.env.SUPABASE_ANON_KEY ||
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
  return {
    supabaseUrl: supabaseUrl || null,
    supabaseAnonKey: supabaseAnonKey || null,
    configuredForBrowser: Boolean(supabaseUrl && supabaseAnonKey),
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

function parseJsonSafe<T>(rawText: string): T | null {
  if (!rawText) return null;
  try {
    return JSON.parse(rawText) as T;
  } catch {
    return null;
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

  const rawText = await res.text().catch(() => '');
  const data = parseJsonSafe<SupabaseAuthTokenResponse>(rawText) || {};
  if (!res.ok || !data.access_token || !data.user) {
    const fallbackMsg =
      res.status === 403
        ? 'Authentication request rejected by upstream provider.'
        : res.status >= 500
        ? 'Authentication service is temporarily unavailable. Please try again.'
        : 'Invalid login credentials.';
    return {
      ok: false,
      status: res.status,
      errorCode: data.error_code || data.error,
      errorMessage: data.msg || data.error_description || data.message || fallbackMsg,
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
  emailRedirectTo?: string;
}): Promise<{
  ok: boolean;
  status: number;
  user?: SupabaseAuthUser;
  session?: { accessToken: string; refreshToken: string; expiresIn?: number };
  needsEmailVerification?: boolean;
  errorCode?: string;
  errorMessage?: string;
}> {
  const apiKey = getServerAuthApiKey();
  if (!supabaseUrl || !apiKey) {
    return {
      ok: false,
      status: 503,
      errorCode: 'supabase_unconfigured',
      errorMessage: 'Supabase authentication is not configured on the server.',
    };
  }

  const redirectQuery = payload.emailRedirectTo
    ? `?redirect_to=${encodeURIComponent(payload.emailRedirectTo)}`
    : '';

  const res = await fetch(`${supabaseUrl}/auth/v1/signup${redirectQuery}`, {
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

  const rawText = await res.text().catch(() => '');
  const data =
    parseJsonSafe<
      SupabaseAuthTokenResponse & {
        id?: string;
        email?: string;
      }
    >(rawText) || {};

  if (!res.ok) {
    return {
      ok: false,
      status: res.status,
      errorCode: data.error_code || data.error,
      errorMessage:
        data.msg ||
        data.error_description ||
        data.message ||
        (res.status >= 500
          ? 'Registration service is temporarily unavailable. Please try again.'
          : 'Registration failed.'),
    };
  }

  // GoTrue returns either { access_token, refresh_token, user } or a user object when confirmation is required
  const authUser = data.user || (data.id ? (data as unknown as SupabaseAuthUser) : undefined);

  if (data.access_token && authUser) {
    return {
      ok: true,
      status: res.status,
      user: authUser,
      session: {
        accessToken: data.access_token,
        refreshToken: data.refresh_token || '',
        expiresIn: data.expires_in,
      },
      needsEmailVerification: false,
    };
  }

  return {
    ok: true,
    status: res.status,
    user: authUser,
    needsEmailVerification: true,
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

  const rawText = await res.text().catch(() => '');
  const data = parseJsonSafe<SupabaseAuthTokenResponse>(rawText) || {};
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

export async function resendSupabaseSignupConfirmation(
  email: string,
  emailRedirectTo: string
): Promise<{ ok: boolean; errorMessage?: string }> {
  const admin = getSupabaseAdmin();
  if (!admin) {
    return { ok: false, errorMessage: 'Supabase authentication is not configured.' };
  }

  const { error } = await admin.auth.resend({
    type: 'signup',
    email,
    options: { emailRedirectTo },
  });
  if (error) {
    return { ok: false, errorMessage: error.message };
  }
  return { ok: true };
}
