import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getSupabaseClient } from '../lib/supabase';
import type { AuthUser, FarmerProfile } from '../types';

export interface RegisterResult {
  needsEmailVerification: boolean;
  message?: string;
}

export class AuthActionError extends Error {
  needsEmailVerification?: boolean;
  email?: string;

  constructor(message: string, opts?: { needsEmailVerification?: boolean; email?: string }) {
    super(message);
    this.name = 'AuthActionError';
    this.needsEmailVerification = opts?.needsEmailVerification;
    this.email = opts?.email;
  }
}

interface AuthContextValue {
  user: AuthUser | null;
  profile: FarmerProfile | null;
  token: string | null;
  loading: boolean;
  loginWithGoogle: (redirectTo?: string) => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (payload: {
    fullName: string;
    email: string;
    mobileNumber: string;
    password: string;
    confirmPassword: string;
  }) => Promise<RegisterResult>;
  requestPasswordReset: (email: string) => Promise<string>;
  resendVerification: (email: string) => Promise<string>;
  updatePassword: (newPassword: string) => Promise<void>;
  syncSupabaseSession: (accessToken: string, refreshToken?: string | null) => Promise<AuthUser | null>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  setProfileState: (profile: FarmerProfile | null) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function getSafeRedirect(raw?: string | null): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) {
    return '/dashboard';
  }
  return raw;
}

function looksLikeHtml(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;
  if (/^\s*<(?:!doctype|html|head|body|title|h1|pre|script|style)\b/i.test(trimmed)) {
    return true;
  }
  return /<(?:html|head|body|title|h1|div|p|pre)\b[^>]*>/i.test(trimmed);
}

function sanitizeErrorMessage(
  raw: string | undefined | null,
  status?: number,
  fallback = 'Authentication request failed. Please try again.'
): string {
  const cleaned = typeof raw === 'string' ? raw.trim() : '';
  if (!cleaned || looksLikeHtml(cleaned)) {
    if (status === 403) {
      return 'Access was rejected by the authentication gateway (403). Please refresh the page and try again, or use Continue with Google.';
    }
    if (status === 401) {
      return 'Invalid email or password.';
    }
    if (status === 429) {
      return 'Too many attempts. Please wait a moment and try again.';
    }
    if (status && status >= 500) {
      return 'Authentication service is temporarily unavailable. Please try again in a moment.';
    }
    return fallback;
  }
  return cleaned;
}

function extractReadableApiError(
  rawText: string,
  status: number,
  fallback: string
): { message: string; parsed: Record<string, any> } {
  let parsed: Record<string, any> = {};
  if (rawText) {
    try {
      const json = JSON.parse(rawText);
      if (json && typeof json === 'object') {
        parsed = json as Record<string, any>;
      }
    } catch {
      parsed = {};
    }
  }
  const candidate =
    typeof parsed.error === 'string'
      ? parsed.error
      : typeof parsed.message === 'string'
      ? parsed.message
      : rawText;
  return {
    message: sanitizeErrorMessage(candidate, status, fallback),
    parsed,
  };
}

function formatSupabaseAuthError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err || '');
  const msg = sanitizeErrorMessage(raw, undefined, 'Google Sign-In failed.');
  const lower = msg.toLowerCase();
  if (lower.includes('provider is not enabled')) {
    return 'Google OAuth provider is not enabled yet in Supabase Authentication settings.';
  }
  if (lower.includes('redirect') && lower.includes('not allowed')) {
    return 'This app callback URL (/auth/callback) must be added to Supabase Auth Redirect URLs.';
  }
  if (lower.includes('access_denied')) {
    return 'Google Sign-In was cancelled or denied.';
  }
  if (lower.includes('network') || lower.includes('fetch')) {
    return 'Network error while connecting to Supabase Authentication. Please check your connection.';
  }
  return msg;
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<FarmerProfile | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const syncWithBackend = useCallback(async (authToken: string) => {
    const res = await fetch('/api/profile', {
      headers: { Authorization: `Bearer ${authToken}` },
      credentials: 'same-origin',
    });
    if (!res.ok) {
      throw new Error('Session invalid');
    }
    const data = await res.json();
    setUser(data.user);
    setProfile(data.profile ?? null);
  }, []);

  const syncSupabaseSession = useCallback(
    async (accessToken: string, refreshToken?: string | null): Promise<AuthUser | null> => {
      const res = await fetch('/api/auth/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
          Authorization: `Bearer ${accessToken}`,
        },
        credentials: 'same-origin',
        body: JSON.stringify(refreshToken ? { refreshToken } : {}),
      });
      const rawText = await res.text().catch(() => '');
      const { message, parsed: data } = extractReadableApiError(
        rawText,
        res.status,
        'Failed to synchronize authenticated session.'
      );
      if (!res.ok) {
        throw new Error(message);
      }
      setToken(accessToken);
      setUser(data.user ?? null);
      setProfile(data.profile ?? null);
      return data.user ?? null;
    },
    []
  );

  const restoreCookieSession = useCallback(async (): Promise<boolean> => {
    try {
      const res = await fetch('/api/auth/session', {
        headers: { 'X-Requested-With': 'XMLHttpRequest' },
        credentials: 'same-origin',
      });
      if (!res.ok) {
        return false;
      }
      const data = await res.json();
      setToken(data.token ?? null);
      setUser(data.user ?? null);
      setProfile(data.profile ?? null);

      if (data.token && data.refreshToken) {
        const sb = await getSupabaseClient();
        if (sb) {
          await sb.auth
            .setSession({
              access_token: data.token,
              refresh_token: data.refreshToken,
            })
            .catch(() => {});
        }
      }
      return Boolean(data.user);
    } catch {
      return false;
    }
  }, []);

  useEffect(() => {
    let active = true;
    let subscription: { unsubscribe: () => void } | null = null;

    (async () => {
      try {
        const sb = await getSupabaseClient();
        if (sb && active) {
          const { data: sessionData } = await sb.auth.getSession();
          if (sessionData.session?.access_token && active) {
            await syncSupabaseSession(
              sessionData.session.access_token,
              sessionData.session.refresh_token
            ).catch(async () => {
              const restored = await restoreCookieSession();
              if (!restored && active) {
                setToken(null);
                setUser(null);
                setProfile(null);
              }
            });
          } else if (active) {
            const restored = await restoreCookieSession();
            if (!restored && active) {
              setToken(null);
              setUser(null);
              setProfile(null);
            }
          }

          const { data: listener } = sb.auth.onAuthStateChange(async (event, session) => {
            if (!active) return;
            if (event === 'SIGNED_OUT') {
              setToken(null);
              setUser(null);
              setProfile(null);
              return;
            }
            if (
              (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') &&
              session?.access_token
            ) {
              await syncSupabaseSession(session.access_token, session.refresh_token).catch(
                (err) => {
                  console.error('Supabase auth state sync error:', err);
                }
              );
            }
          });
          subscription = listener.subscription;
        } else if (active) {
          const restored = await restoreCookieSession();
          if (!restored && active) {
            setToken(null);
            setUser(null);
            setProfile(null);
          }
        }
      } catch (err) {
        console.error('Auth initialization error:', err);
        if (active) {
          setToken(null);
          setUser(null);
          setProfile(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
      subscription?.unsubscribe();
    };
  }, [restoreCookieSession, syncSupabaseSession]);

  const loginWithGoogle = async (redirectTo?: string) => {
    const safeNext = getSafeRedirect(redirectTo);
    try {
      sessionStorage.setItem('km_oauth_next', safeNext);
    } catch {
      // Ignore storage restriction
    }

    const inIframe = (() => {
      try {
        return window.self !== window.top;
      } catch {
        return true;
      }
    })();

    // Inside embedded iframes (like AI Studio Preview), Google OAuth blocks iframe navigation with 403.
    // Open the OAuth flow in a top-level popup synchronously on click and exchange the PKCE code here.
    let popup: Window | null = null;
    if (inIframe) {
      popup = window.open(
        'about:blank',
        'supabase_google_oauth',
        'width=520,height=680,menubar=no,toolbar=no,status=no'
      );
      if (!popup) {
        throw new Error(
          'Sign-in popup was blocked by your browser. Please allow popups for this site or open this app in a new browser tab to use Google Sign-In.'
        );
      }
    }

    try {
      const sb = await getSupabaseClient();
      if (!sb) {
        popup?.close();
        throw new Error(
          'Google Sign-In requires VITE_SUPABASE_ANON_KEY (or SUPABASE_ANON_KEY) and Google OAuth configured in Supabase Authentication settings.'
        );
      }

      const callbackUrl = `${window.location.origin}/auth/callback`;

      if (!inIframe) {
        const { error } = await sb.auth.signInWithOAuth({
          provider: 'google',
          options: {
            redirectTo: callbackUrl,
            queryParams: {
              prompt: 'select_account',
            },
          },
        });
        if (error) {
          throw error;
        }
        return;
      }

      const { data, error } = await sb.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: callbackUrl,
          skipBrowserRedirect: true,
          queryParams: {
            prompt: 'select_account',
          },
        },
      });

      if (error || !data?.url || !/^https?:\/\//i.test(data.url)) {
        popup?.close();
        throw error || new Error('Failed to start Google Sign-In.');
      }

      popup!.location.href = data.url;

      await new Promise<void>((resolve, reject) => {
        let settled = false;
        let closedTimer: number | null = null;

        const cleanup = () => {
          window.removeEventListener('message', onMessage);
          window.clearInterval(pollInterval);
          if (closedTimer !== null) {
            window.clearTimeout(closedTimer);
          }
        };

        const onMessage = async (event: MessageEvent) => {
          if (event.origin !== window.location.origin) return;
          const payload = event.data as {
            type?: string;
            code?: string | null;
            accessToken?: string | null;
            refreshToken?: string | null;
            error?: string | null;
          } | null;
          if (!payload || payload.type !== 'SUPABASE_OAUTH_CALLBACK') return;

          if (settled) return;
          settled = true;
          cleanup();
          try {
            popup?.close();
          } catch {
            // Ignore close errors
          }

          try {
            if (payload.error) {
              throw new Error(payload.error);
            }
            if (payload.code) {
              const { data: exchangeData, error: exchangeErr } =
                await sb.auth.exchangeCodeForSession(payload.code);
              if (exchangeErr || !exchangeData.session?.access_token) {
                throw exchangeErr || new Error('Unable to complete Google Sign-In session.');
              }
              await syncSupabaseSession(
                exchangeData.session.access_token,
                exchangeData.session.refresh_token
              );
            } else if (payload.accessToken) {
              const { data: setData, error: setErr } = await sb.auth.setSession({
                access_token: payload.accessToken,
                refresh_token: payload.refreshToken || '',
              });
              if (setErr || !setData.session?.access_token) {
                throw setErr || new Error('Unable to restore Google Sign-In session.');
              }
              await syncSupabaseSession(
                setData.session.access_token,
                setData.session.refresh_token
              );
            } else {
              throw new Error('No authentication code returned from Google.');
            }
            resolve();
          } catch (cbErr) {
            reject(cbErr);
          }
        };

        const pollInterval = window.setInterval(() => {
          if (!settled && popup && popup.closed) {
            if (closedTimer === null) {
              closedTimer = window.setTimeout(() => {
                if (!settled) {
                  settled = true;
                  cleanup();
                  reject(new Error('Google Sign-In window was closed before completing sign-in.'));
                }
              }, 500);
            }
          }
        }, 300);

        window.addEventListener('message', onMessage);
      });
    } catch (err) {
      try {
        popup?.close();
      } catch {
        // Ignore close errors
      }
      throw new Error(formatSupabaseAuthError(err));
    }
  };

  const loginWithEmail = async (email: string, password: string) => {
    const trimmedEmail = email.trim();
    const res = await fetch('/api/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      },
      credentials: 'same-origin',
      body: JSON.stringify({ email: trimmedEmail, password }),
    });
    const rawText = await res.text().catch(() => '');
    const { message: readableError, parsed: data } = extractReadableApiError(
      rawText,
      res.status,
      `Login failed (HTTP ${res.status}).`
    );

    // If an intermediate proxy/WAF intercepted /api/login with a non-JSON 403 HTML page,
    // authenticate directly with real Supabase Auth and sync the verified JWT via /api/auth/sync.
    if (!res.ok && res.status === 403 && !data.error) {
      const sb = await getSupabaseClient();
      if (sb) {
        const { data: sbData, error: sbErr } = await sb.auth.signInWithPassword({
          email: trimmedEmail.toLowerCase(),
          password,
        });
        if (sbErr) {
          const sbMsgLower = (sbErr.message || '').toLowerCase();
          if (sbErr.code === 'email_not_confirmed' || sbMsgLower.includes('email not confirmed')) {
            throw new AuthActionError(
              'Please verify your email address using the confirmation link sent to your inbox before signing in.',
              { needsEmailVerification: true, email: trimmedEmail.toLowerCase() }
            );
          }
          if (sbErr.code === 'invalid_credentials' || sbMsgLower.includes('invalid login credentials')) {
            throw new Error('Invalid email or password.');
          }
          throw new Error(
            sanitizeErrorMessage(sbErr.message, sbErr.status, 'Unable to sign in right now.')
          );
        }
        if (sbData.session?.access_token) {
          await syncSupabaseSession(sbData.session.access_token, sbData.session.refresh_token);
          return;
        }
      }
    }

    if (!res.ok) {
      throw new AuthActionError(readableError, {
        needsEmailVerification: Boolean(data.needsEmailVerification),
        email: typeof data.email === 'string' ? data.email : trimmedEmail,
      });
    }

    setToken(data.token);
    setUser(data.user);
    setProfile(data.profile ?? null);

    if (data.token && data.refreshToken) {
      const sb = await getSupabaseClient();
      if (sb) {
        await sb.auth
          .setSession({
            access_token: data.token,
            refresh_token: data.refreshToken,
          })
          .catch(() => {});
      }
    }
  };

  const registerWithEmail = async (payload: {
    fullName: string;
    email: string;
    mobileNumber: string;
    password: string;
    confirmPassword: string;
  }): Promise<RegisterResult> => {
    const res = await fetch('/api/register', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      },
      credentials: 'same-origin',
      body: JSON.stringify({
        ...payload,
        fullName: payload.fullName.trim(),
        email: payload.email.trim(),
        mobileNumber: payload.mobileNumber.trim(),
      }),
    });
    const rawText = await res.text().catch(() => '');
    const { message: readableError, parsed: data } = extractReadableApiError(
      rawText,
      res.status,
      `Registration failed (HTTP ${res.status}).`
    );
    if (!res.ok) {
      throw new Error(readableError);
    }

    if (data.needsEmailVerification || !data.token) {
      return {
        needsEmailVerification: true,
        message:
          data.message ||
          'Registration successful! Please check your email inbox and click the verification link before signing in.',
      };
    }

    setToken(data.token);
    setUser(data.user);
    setProfile(data.profile ?? null);

    if (data.refreshToken) {
      const sb = await getSupabaseClient();
      if (sb) {
        await sb.auth
          .setSession({
            access_token: data.token,
            refresh_token: data.refreshToken,
          })
          .catch(() => {});
      }
    }

    return { needsEmailVerification: false };
  };

  const requestPasswordReset = async (email: string): Promise<string> => {
    const res = await fetch('/api/forgot-password', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      },
      credentials: 'same-origin',
      body: JSON.stringify({ email: email.trim() }),
    });
    const rawText = await res.text().catch(() => '');
    const { message: readableError, parsed: data } = extractReadableApiError(
      rawText,
      res.status,
      'Unable to send password reset email.'
    );
    if (!res.ok) {
      throw new Error(readableError);
    }
    return (
      data.message ||
      'If an account matches that email address, a password reset link has been sent to your inbox.'
    );
  };

  const resendVerification = async (email: string): Promise<string> => {
    const res = await fetch('/api/auth/resend-verification', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      },
      credentials: 'same-origin',
      body: JSON.stringify({ email: email.trim() }),
    });
    const rawText = await res.text().catch(() => '');
    const { message: readableError, parsed: data } = extractReadableApiError(
      rawText,
      res.status,
      'Unable to resend verification email.'
    );
    if (!res.ok) {
      throw new Error(readableError);
    }
    return data.message || 'Verification email sent! Please check your inbox.';
  };

  const updatePassword = async (newPassword: string) => {
    const sb = await getSupabaseClient();
    if (!sb) {
      throw new Error(
        'Password update via recovery link requires VITE_SUPABASE_ANON_KEY (or SUPABASE_ANON_KEY).'
      );
    }
    const { error } = await sb.auth.updateUser({ password: newPassword });
    if (error) {
      throw new Error(error.message || 'Unable to update password.');
    }
  };

  const logout = async () => {
    await fetch('/api/logout', {
      method: 'POST',
      headers: { 'X-Requested-With': 'XMLHttpRequest' },
      credentials: 'same-origin',
    }).catch(() => {});
    const sb = await getSupabaseClient();
    if (sb) {
      await sb.auth.signOut().catch(() => {});
    }
    setToken(null);
    setUser(null);
    setProfile(null);
  };

  const refreshProfile = async () => {
    let activeToken = token;
    const sb = await getSupabaseClient();
    if (sb) {
      const { data } = await sb.auth.getSession();
      if (data.session?.access_token) {
        activeToken = data.session.access_token;
        setToken(activeToken);
      }
    }
    if (!activeToken) return;
    await syncWithBackend(activeToken);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        token,
        loading,
        loginWithGoogle,
        loginWithEmail,
        registerWithEmail,
        requestPasswordReset,
        resendVerification,
        updatePassword,
        syncSupabaseSession,
        logout,
        refreshProfile,
        setProfileState: setProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
