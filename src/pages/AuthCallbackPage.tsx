import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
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
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { syncSupabaseSession, updatePassword } = useAuth();

  const [statusMessage, setStatusMessage] = useState('Completing authentication...');
  const [error, setError] = useState<string | null>(null);
  const [recoveryMode, setRecoveryMode] = useState(false);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [recoverySuccess, setRecoverySuccess] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    (async () => {
      const hashParams = parseHashParams(window.location.hash);
      const errMsg =
        searchParams.get('error_description') ||
        searchParams.get('error') ||
        hashParams.get('error_description') ||
        hashParams.get('error');

      if (errMsg) {
        if (active) setError(errMsg);
        return;
      }

      const flowType = searchParams.get('type') || hashParams.get('type') || '';
      let storedNext: string | null = null;
      try {
        storedNext = sessionStorage.getItem('km_oauth_next');
        if (storedNext) sessionStorage.removeItem('km_oauth_next');
      } catch {
        // Ignore storage error
      }
      const nextPath = getSafeRedirect(searchParams.get('next') || storedNext);
      const code = searchParams.get('code');
      const tokenHash = searchParams.get('token_hash');

      try {
        const sb = await getSupabaseClient();
        if (!sb) {
          if (active) {
            setError(
              'Supabase browser configuration is missing. Please verify VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'
            );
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
        } else if (!session) {
          const accessToken = hashParams.get('access_token');
          const refreshToken = hashParams.get('refresh_token');
          if (accessToken && refreshToken) {
            const { data, error: setErr } = await sb.auth.setSession({
              access_token: accessToken,
              refresh_token: refreshToken,
            });
            if (setErr) throw setErr;
            session = data.session;
          }
        }

        if (!session?.access_token) {
          if (active) {
            setError(
              'Authentication session could not be verified or has expired. Please try signing in again.'
            );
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
          setStatusMessage('Set a new password for your account.');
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
            err instanceof Error
              ? err.message
              : 'Unable to complete authentication callback.'
          );
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [navigate, searchParams, syncSupabaseSession]);

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Password and Confirm Password do not match.');
      return;
    }

    setUpdatingPassword(true);
    try {
      await updatePassword(newPassword);
      setRecoverySuccess('Your password has been updated successfully.');
      setTimeout(() => {
        navigate('/dashboard', { replace: true });
      }, 1200);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update password.');
    } finally {
      setUpdatingPassword(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="bg-white border border-[#E5E7EB] rounded-md p-6 sm:p-8">
        <span className="text-xs font-bold uppercase tracking-wider text-[#F47721]">
          Account Authentication
        </span>

        {error ? (
          <div className="mt-2 space-y-4">
            <h1 className="text-xl font-extrabold text-[#17613A]">
              Authentication Could Not Be Completed
            </h1>
            <div className="bg-red-50 border border-red-200 text-red-700 text-xs rounded p-3">
              <TranslatedText text={error} />
            </div>
            <Link
              to="/login"
              className="inline-flex w-full justify-center py-2.5 px-4 bg-[#17613A] hover:bg-[#207747] text-white text-sm font-semibold rounded transition-colors"
            >
              Return to Login
            </Link>
          </div>
        ) : recoveryMode ? (
          <div className="mt-2">
            <h1 className="text-2xl font-extrabold text-[#17613A]">Set New Password</h1>
            <p className="mt-1.5 text-sm text-[#303030]/80">
              Enter a new password for your KRISHI SANGRAH account.
            </p>

            {recoverySuccess && (
              <div className="mt-4 bg-[#F5F8F5] border border-[#207747]/40 text-[#17613A] text-xs rounded p-3">
                <TranslatedText text={recoverySuccess} />
              </div>
            )}

            <form onSubmit={handlePasswordUpdate} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#17613A] mb-1">
                  New Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full px-3 py-2 pr-10 text-sm border border-[#E5E7EB] rounded focus:outline-none focus:border-[#17613A]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#303030]/60 hover:text-[#17613A]"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#17613A] mb-1">
                  Confirm New Password
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded focus:outline-none focus:border-[#17613A]"
                />
              </div>

              <button
                type="submit"
                disabled={updatingPassword}
                className="w-full py-2.5 bg-[#17613A] hover:bg-[#207747] disabled:opacity-60 text-white text-sm font-semibold rounded transition-colors"
              >
                {updatingPassword ? 'Updating Password...' : 'Update Password'}
              </button>
            </form>
          </div>
        ) : (
          <div className="mt-3 flex flex-col items-center text-center py-6 space-y-3">
            <Loader2 className="w-7 h-7 text-[#17613A] animate-spin" />
            <h1 className="text-lg font-bold text-[#17613A]">
              <TranslatedText text={statusMessage} />
            </h1>
            <p className="text-xs text-[#303030]/75">
              Synchronizing your farmer profile with Supabase...
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
