import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AlertCircle, Check, Eye, EyeOff, X } from 'lucide-react';
import { AuthActionError, useAuth } from '../context/AuthContext';
import { TranslatedText } from '../context/DynamicTranslationContext';

function getSafeRedirect(raw: string | null): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) {
    return '/dashboard';
  }
  return raw;
}

interface LoginPopupState {
  type: 'error' | 'success';
  message: string;
  unverifiedEmail?: string | null;
}

export const LoginPage: React.FC = () => {
  const { t } = useTranslation();
  const {
    user,
    loading,
    loginWithEmail,
    loginWithGoogle,
    requestPasswordReset,
    resendVerification,
  } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const rawRedirect = searchParams.get('redirect');
  const redirectTarget = getSafeRedirect(rawRedirect);
  const isAdminIntent = redirectTarget.startsWith('/admin');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [forgotMode, setForgotMode] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [resendingVerification, setResendingVerification] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [popup, setPopup] = useState<LoginPopupState | null>(null);
  const [popupAnimatedOpen, setPopupAnimatedOpen] = useState(false);
  const autoDismissTimerRef = useRef<number | null>(null);
  const unmountTimerRef = useRef<number | null>(null);

  const clearPopupTimers = () => {
    if (autoDismissTimerRef.current !== null) {
      window.clearTimeout(autoDismissTimerRef.current);
      autoDismissTimerRef.current = null;
    }
    if (unmountTimerRef.current !== null) {
      window.clearTimeout(unmountTimerRef.current);
      unmountTimerRef.current = null;
    }
  };

  const dismissPopup = () => {
    clearPopupTimers();
    setPopupAnimatedOpen(false);
    unmountTimerRef.current = window.setTimeout(() => {
      setPopup(null);
    }, 300);
  };

  const showPopupNotification = (next: LoginPopupState) => {
    clearPopupTimers();
    setPopup(next);
    setPopupAnimatedOpen(false);
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        setPopupAnimatedOpen(true);
      });
    });
    const duration =
      next.type === 'success' ? 4000 : next.unverifiedEmail ? 8000 : 5500;
    autoDismissTimerRef.current = window.setTimeout(() => {
      dismissPopup();
    }, duration);
  };

  useEffect(() => {
    return () => {
      clearPopupTimers();
    };
  }, []);

  useEffect(() => {
    if (loading || !user) return;
    if (isAdminIntent && user.role !== 'admin') {
      return;
    }
    navigate(redirectTarget, { replace: true });
  }, [user, loading, isAdminIntent, redirectTarget, navigate]);

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    clearPopupTimers();
    setPopup(null);
    if (!email.trim() || !password) {
      showPopupNotification({
        type: 'error',
        message: t('auth.missingCredsError'),
      });
      return;
    }
    setSubmitting(true);
    try {
      await loginWithEmail(email, password);
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      const needsEmailVerification =
        err instanceof AuthActionError && Boolean(err.needsEmailVerification);
      const targetEmail =
        err instanceof AuthActionError && err.email ? err.email : email.trim();
      showPopupNotification({
        type: 'error',
        message: err instanceof Error ? err.message : t('auth.loginFailed'),
        unverifiedEmail: needsEmailVerification ? targetEmail : null,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendVerification = async () => {
    const targetEmail = popup?.unverifiedEmail;
    if (!targetEmail) return;
    setResendingVerification(true);
    try {
      const msg = await resendVerification(targetEmail);
      showPopupNotification({
        type: 'success',
        message: msg,
      });
    } catch (err) {
      showPopupNotification({
        type: 'error',
        message: err instanceof Error ? err.message : t('auth.resendFailed'),
        unverifiedEmail: targetEmail,
      });
    } finally {
      setResendingVerification(false);
    }
  };

  const handleGoogleSignIn = async () => {
    clearPopupTimers();
    setPopup(null);
    setSubmitting(true);
    try {
      await loginWithGoogle(redirectTarget);
    } catch (err) {
      showPopupNotification({
        type: 'error',
        message: err instanceof Error ? err.message : t('auth.googleFailed'),
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearPopupTimers();
    setPopup(null);
    try {
      const msg = await requestPasswordReset(forgotEmail);
      showPopupNotification({
        type: 'success',
        message: msg || t('auth.recoverySent'),
      });
    } catch (err) {
      showPopupNotification({
        type: 'error',
        message: err instanceof Error ? err.message : t('auth.recoveryFailed'),
      });
    }
  };

  const registerLink = rawRedirect
    ? `/register?redirect=${encodeURIComponent(redirectTarget)}`
    : '/register';

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      {popup && (
        <div
          role={popup.type === 'error' ? 'alert' : 'status'}
          aria-live={popup.type === 'error' ? 'assertive' : 'polite'}
          className={`fixed top-5 right-4 sm:right-6 z-50 w-[calc(100%-2rem)] max-w-md rounded-xl border text-white transition-all duration-300 ease-out ${
            popup.type === 'error'
              ? 'bg-[#B91C1C] border-[#DC2626] shadow-[0_14px_34px_rgba(185,28,28,0.28)]'
              : 'bg-[#17613A] border-[#207747] shadow-[0_14px_34px_rgba(23,97,58,0.32)]'
          } ${
            popupAnimatedOpen
              ? 'opacity-100 translate-y-0 scale-100'
              : 'opacity-0 -translate-y-3 scale-95 pointer-events-none'
          }`}
        >
          <div className="p-4 flex items-start gap-3">
            <span
              className="w-7 h-7 rounded-full bg-white/15 border border-white/25 flex items-center justify-center shrink-0 mt-0.5"
              aria-hidden="true"
            >
              {popup.type === 'error' ? (
                <AlertCircle className="w-4 h-4 text-white stroke-[2.5]" />
              ) : (
                <Check className="w-4 h-4 text-white stroke-[2.75]" />
              )}
            </span>

            <div className="flex-1 text-sm font-medium leading-relaxed text-white">
              <p>
                <TranslatedText text={popup.message} />
              </p>
              {popup.unverifiedEmail && (
                <button
                  type="button"
                  disabled={resendingVerification}
                  onClick={handleResendVerification}
                  className="mt-2 inline-block text-xs font-semibold text-white underline hover:text-white/90 disabled:opacity-60"
                >
                  {resendingVerification
                    ? t('auth.sendingVerification')
                    : t('auth.resendVerification')}
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={dismissPopup}
              aria-label={t('common.dismiss')}
              className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/15 transition-colors shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      <div className="bg-white border border-[#E5E7EB] rounded-md p-6 sm:p-8">
        <span className="text-xs font-bold uppercase tracking-wider text-[#F47721]">
          {isAdminIntent ? t('auth.protectedAdmin') : t('auth.farmerPortalAccess')}
        </span>
        <h1 className="mt-1 text-2xl font-extrabold text-[#17613A]">
          {forgotMode
            ? t('auth.forgotTitle')
            : isAdminIntent
            ? t('auth.adminSignInTitle')
            : t('auth.loginTitle')}
        </h1>
        <p className="mt-1.5 text-sm text-[#303030]/80">
          {forgotMode
            ? t('auth.forgotDesc')
            : isAdminIntent
            ? t('auth.adminSignInDesc')
            : t('auth.loginDesc')}
        </p>

        {isAdminIntent && user && user.role !== 'admin' && (
          <div className="mt-4 bg-amber-50 border border-amber-200 text-amber-900 text-xs rounded p-3">
            {t('auth.nonAdminNotice', { email: user.email })}
          </div>
        )}

        {forgotMode ? (
          <form onSubmit={handleForgotSubmit} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#17613A] mb-1">
                {t('auth.registeredEmailLabel')}
              </label>
              <input
                type="email"
                required
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                placeholder={t('auth.emailPlaceholder')}
                className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 bg-[#17613A] hover:bg-[#207747] text-white text-sm font-semibold rounded"
            >
              {t('auth.sendRecoveryBtn')}
            </button>
            <button
              type="button"
              onClick={() => setForgotMode(false)}
              className="w-full text-center text-xs font-semibold text-[#F47721] hover:underline"
            >
              {t('auth.backToLogin')}
            </button>
          </form>
        ) : (
          <>
            <button
              type="button"
              disabled={submitting}
              onClick={handleGoogleSignIn}
              className="mt-5 w-full py-2.5 px-4 border border-[#E5E7EB] hover:bg-[#F5F8F5] text-[#303030] text-sm font-semibold rounded flex items-center justify-center gap-2 transition-colors"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#EA4335"
                  d="M12 10.2v3.9h5.5c-.2 1.2-1.4 3.6-5.5 3.6-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.7-2.6C16.9 3 14.7 2 12 2 6.5 2 2 6.5 2 12s4.5 10 10 10c5.8 0 9.6-4.1 9.6-9.8 0-.7-.1-1.2-.2-2H12z"
                />
              </svg>
              <span>{t('auth.continueWithGoogle')}</span>
            </button>

            <div className="my-5 flex items-center gap-3 text-xs text-[#303030]/60">
              <div className="flex-1 h-px bg-[#E5E7EB]" />
              <span>{t('auth.orLoginWithEmail')}</span>
              <div className="flex-1 h-px bg-[#E5E7EB]" />
            </div>

            <form onSubmit={handleEmailLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#17613A] mb-1">
                  {t('auth.emailLabel')}
                </label>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t('auth.emailPlaceholder')}
                  className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded focus:outline-none focus:border-[#17613A]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-[#17613A]">
                    {t('auth.passwordLabel')}
                  </label>
                  <button
                    type="button"
                    onClick={() => setForgotMode(true)}
                    className="text-xs font-medium text-[#F47721] hover:underline"
                  >
                    {t('auth.forgotLink')}
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t('auth.passwordPlaceholder')}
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

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 bg-[#17613A] hover:bg-[#207747] disabled:opacity-60 text-white text-sm font-semibold rounded transition-colors"
              >
                {submitting ? t('auth.signingIn') : t('auth.loginBtn')}
              </button>
            </form>

            <p className="mt-5 text-center text-xs text-[#303030]/80">
              {t('auth.newFarmer')}{' '}
              <Link to={registerLink} className="font-bold text-[#F47721] hover:underline">
                {t('auth.registerHere')}
              </Link>
            </p>

            <div className="mt-5 pt-4 border-t border-[#E5E7EB] text-[11px] text-[#303030]/75">
              <span className="font-semibold text-[#17613A]">{t('auth.demoAdminLabel')}</span>{' '}
              <code>admin@farmerportal.edu</code> / <code>Admin@2026</code>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
