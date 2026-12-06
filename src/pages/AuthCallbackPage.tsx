import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getSupabaseClient } from '../lib/supabase';
import { TranslatedText } from '../context/DynamicTranslationContext';

function getSafeRedirect(raw: string | null): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) {
    return '/dashboard';
  }
  return raw;
}

function parseHashParams(hash: string): URLSearchParams {
  const cleaned = hash.startsWith('#') ? hash.slice(1) : hash;
  return new URLSearchParams(cleaned);
}

export const AuthCallbackPage: React.FC = () => {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { syncSupabaseSession, updatePassword } = useAuth();

  const [statusKey, setStatusKey] = useState<'authCallback.completingAuth' | 'authCallback.setNewPasswordPrompt'>(
    'authCallback.completingAuth'
  );
  const [error, setError] = useState<string | null>(null);
  const [recoveryMode, setRecoveryMode] = useState(false);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [recoverySuccess, setRecoverySuccess] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const sanitizeCallbackError = (raw: string | null | undefined, fallback: string) => {
      const text = typeof raw === 'string' ? raw.trim() : '';
      if (!text || /<(?:!doctype|html|head|body|title|h1|div|p|pre)\b/i.test(text)) {
        return fallback;
      }
      return text;
    };

    (async () => {
      const hashParams = parseHashParams(window.location.hash);
      const errMsg =
        searchParams.get('error_description') ||
        searchParams.get('error') ||
        hashParams.get('error_description') ||
        hashParams.get('error');

      const flowType = searchParams.get('type') || hashParams.get('type') || '';
      const code = searchParams.get('code');
      const tokenHash = searchParams.get('token_hash');
      const accessToken = hashParams.get('access_token');
      const refreshToken = hashParams.get('refresh_token');

      const isOAuthPopup =
        flowType !== 'recovery' &&
        Boolean(window.opener && window.opener !== window && !window.opener.closed);

      if (isOAuthPopup) {
        if (errMsg) {
          const cleanErr = sanitizeCallbackError(
            errMsg,
            t('authCallback.callbackErrorFallback')
          );
          window.opener.postMessage(
            { type: 'SUPABASE_OAUTH_CALLBACK', error: cleanErr },
            window.location.origin
          );
          if (active) setError(cleanErr);
          window.setTimeout(() => {
            try {
              window.close();
            } catch {
              // Ignore close errors
            }
          }, 150);
          return;
        }

        if (code) {
          window.opener.postMessage(
            { type: 'SUPABASE_OAUTH_CALLBACK', code },
            window.location.origin
          );
          window.setTimeout(() => {
            try {
              window.close();
            } catch {
              // Ignore close errors
            }
          }, 1200);
          return;
        }

        if (accessToken) {
          window.opener.postMessage(
            {
              type: 'SUPABASE_OAUTH_CALLBACK',
              accessToken,
              refreshToken: refreshToken || '',
            },
            window.location.origin
          );
          window.setTimeout(() => {
            try {
              window.close();
            } catch {
              // Ignore close errors
            }
          }, 1200);
          return;
        }
      }

      if (errMsg) {
        if (active) {
          setError(sanitizeCallbackError(errMsg, t('authCallback.callbackErrorFallback')));
        }
        return;
      }

      let storedNext: string | null = null;
      try {
        storedNext = sessionStorage.getItem('km_oauth_next');
        if (storedNext) sessionStorage.removeItem('km_oauth_next');
      } catch {
        // Ignore storage error
      }
      const nextPath = getSafeRedirect(searchParams.get('next') || storedNext);

      try {
        const sb = await getSupabaseClient();
        if (!sb) {
          if (active) {
            setError(t('authCallback.missingSupabaseConfig'));
          }
          return;
        }

        let {
          data: { session },
        } = await sb.auth.getSession();

        if (!session && code) {
          const { data, error: exchangeErr } = await sb.auth.exchangeCodeForSession(code);
          if (exchangeErr) throw exchangeErr;
          session = data.session;
        } else if (!session && tokenHash && flowType) {
          const { data, error: otpErr } = await sb.auth.verifyOtp({
            token_hash: tokenHash,
            type: flowType as 'signup' | 'recovery' | 'email',
          });
          if (otpErr) throw otpErr;
          session = data.session;
        } else if (!session && accessToken && refreshToken) {
          const { data, error: setErr } = await sb.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });
          if (setErr) throw setErr;
          session = data.session;
        }

        if (!session?.access_token) {
          if (active) {
            setError(t('authCallback.sessionExpired'));
          }
          return;
        }

        const syncedUser = await syncSupabaseSession(
          session.access_token,
          session.refresh_token
        );

        if (!active) return;

        if (flowType === 'recovery') {
          setRecoveryMode(true);
          setStatusKey('authCallback.setNewPasswordPrompt');
          return;
        }

        if (nextPath.startsWith('/admin') && syncedUser?.role !== 'admin') {
          navigate('/dashboard', { replace: true });
          return;
        }

        navigate(nextPath, { replace: true });
      } catch (err) {
        if (active) {
          setError(
            sanitizeCallbackError(
              err instanceof Error ? err.message : null,
              t('authCallback.callbackErrorFallback')
            )
          );
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [navigate, searchParams, syncSupabaseSession, t]);

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (newPassword.length < 6) {
      setError(t('authCallback.passwordLengthError'));
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(t('authCallback.passwordMismatchError'));
      return;
    }

    setUpdatingPassword(true);
    try {
      await updatePassword(newPassword);
      setRecoverySuccess(t('authCallback.passwordUpdated'));
      setTimeout(() => {
        navigate('/dashboard', { replace: true });
      }, 1200);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('authCallback.passwordUpdateError'));
    } finally {
      setUpdatingPassword(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="bg-white border border-[#E5E7EB] rounded-md p-6 sm:p-8">
        <span className="text-xs font-bold uppercase tracking-wider text-[#F47721]">
          {t('authCallback.badge')}
        </span>

        {error ? (
          <div className="mt-2 space-y-4">
            <h1 className="text-xl font-extrabold text-[#17613A]">
              {t('authCallback.errorTitle')}
            </h1>
            <div className="bg-red-50 border border-red-200 text-red-700 text-xs rounded p-3">
              <TranslatedText text={error} />
            </div>
            <Link
              to="/login"
              className="inline-flex w-full justify-center py-2.5 px-4 bg-[#17613A] hover:bg-[#207747] text-white text-sm font-semibold rounded transition-colors"
            >
              {t('authCallback.returnToLogin')}
            </Link>
          </div>
        ) : recoveryMode ? (
          <div className="mt-2">
            <h1 className="text-2xl font-extrabold text-[#17613A]">
              {t('authCallback.setNewPasswordTitle')}
            </h1>
            <p className="mt-1.5 text-sm text-[#303030]/80">
              {t('authCallback.setNewPasswordDesc')}
            </p>

            {recoverySuccess && (
              <div className="mt-4 bg-[#F5F8F5] border border-[#207747]/40 text-[#17613A] text-xs rounded p-3">
                {recoverySuccess}
              </div>
            )}

            <form onSubmit={handlePasswordUpdate} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#17613A] mb-1">
                  {t('authCallback.newPasswordLabel')}
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder={t('authCallback.newPasswordPlaceholder')}
                    className="w-full px-3 py-2 pr-10 text-sm border border-[#E5E7EB] rounded focus:outline-none focus:border-[#17613A]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#303030]/60 hover:text-[#17613A]"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#17613A] mb-1">
                  {t('authCallback.confirmPasswordLabel')}
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder={t('authCallback.confirmPasswordPlaceholder')}
                  className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded focus:outline-none focus:border-[#17613A]"
                />
              </div>

              <button
                type="submit"
                disabled={updatingPassword}
                className="w-full py-2.5 bg-[#17613A] hover:bg-[#207747] disabled:opacity-60 text-white text-sm font-semibold rounded transition-colors"
              >
                {updatingPassword
                  ? t('authCallback.updatingPassword')
                  : t('authCallback.updatePasswordBtn')}
              </button>
            </form>
          </div>
        ) : (
          <div className="mt-3 flex flex-col items-center text-center py-6 space-y-3">
            <Loader2 className="w-7 h-7 text-[#17613A] animate-spin" />
            <h1 className="text-lg font-bold text-[#17613A]">{t(statusKey)}</h1>
            <p className="text-xs text-[#303030]/75">
              {t('authCallback.syncingProfile')}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
