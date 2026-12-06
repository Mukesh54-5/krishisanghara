import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Check, Eye, EyeOff, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { TranslatedText } from '../context/DynamicTranslationContext';

const REGISTRATION_SUCCESS_MESSAGE =
  'Registration Successful! Please check your email to verify your account before logging in.';

function getSafeRedirect(raw: string | null): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) {
    return '/dashboard';
  }
  return raw;
}

export const RegisterPage: React.FC = () => {
  const { t } = useTranslation();
  const { user, loading, registerWithEmail, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const rawRedirect = searchParams.get('redirect');
  const redirectTarget = getSafeRedirect(rawRedirect);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showSuccessPopup, setShowSuccessPopup] = useState(false);
  const [popupAnimatedOpen, setPopupAnimatedOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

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

  const dismissSuccessPopup = () => {
    clearPopupTimers();
    setPopupAnimatedOpen(false);
    unmountTimerRef.current = window.setTimeout(() => {
      setShowSuccessPopup(false);
    }, 300);
  };

  const triggerSuccessPopup = () => {
    clearPopupTimers();
    setShowSuccessPopup(true);
    setPopupAnimatedOpen(false);
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        setPopupAnimatedOpen(true);
      });
    });
    autoDismissTimerRef.current = window.setTimeout(() => {
      dismissSuccessPopup();
    }, 4000);
  };

  useEffect(() => {
    return () => {
      clearPopupTimers();
    };
  }, []);

  useEffect(() => {
    if (!loading && user) {
      navigate(redirectTarget, { replace: true });
    }
  }, [user, loading, redirectTarget, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (fullName.trim().length < 2) {
      setError(t('auth.nameLengthError'));
      return;
    }
    const mobileDigits = mobileNumber.replace(/\D/g, '');
    if (mobileDigits.length < 10 || mobileDigits.length > 15) {
      setError(t('auth.mobileError'));
      return;
    }
    if (password.length < 6) {
      setError(t('auth.passwordLengthError'));
      return;
    }
    if (password !== confirmPassword) {
      setError(t('auth.passwordMismatchError'));
      return;
    }

    setSubmitting(true);
    try {
      const res = await registerWithEmail({
        fullName,
        email,
        mobileNumber,
        password,
        confirmPassword,
      });
      if (res.needsEmailVerification) {
        triggerSuccessPopup();
      } else {
        navigate(redirectTarget, { replace: true });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t('auth.registerFailed'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignUp = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await loginWithGoogle(redirectTarget);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('auth.googleFailed'));
    } finally {
      setSubmitting(false);
    }
  };

  const loginLink = rawRedirect
    ? `/login?redirect=${encodeURIComponent(redirectTarget)}`
    : '/login';

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      {showSuccessPopup && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed top-5 right-4 sm:right-6 z-50 w-[calc(100%-2rem)] max-w-md rounded-xl bg-[#17613A] border border-[#207747] text-white shadow-[0_14px_34px_rgba(23,97,58,0.32)] transition-all duration-300 ease-out ${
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
              <Check className="w-4 h-4 text-white stroke-[2.75]" />
            </span>

            <p className="flex-1 text-sm font-medium leading-relaxed text-white">
              <TranslatedText text={REGISTRATION_SUCCESS_MESSAGE} />
            </p>

            <button
              type="button"
              onClick={dismissSuccessPopup}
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
          {t('auth.createAccountBadge')}
        </span>
        <h1 className="mt-1 text-2xl font-extrabold text-[#17613A]">
          {t('auth.registerTitle')}
        </h1>
        <p className="mt-1.5 text-sm text-[#303030]/80">
          {t('auth.registerDesc')}
        </p>

        {error && (
          <div className="mt-4 bg-red-50 border border-red-200 text-red-700 text-xs rounded p-3">
            <TranslatedText text={error} />
          </div>
        )}

        <button
          type="button"
          disabled={submitting}
          onClick={handleGoogleSignUp}
          className="mt-5 w-full py-2.5 px-4 border border-[#E5E7EB] hover:bg-[#F5F8F5] text-[#303030] text-sm font-semibold rounded flex items-center justify-center gap-2 transition-colors"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#EA4335"
              d="M12 10.2v3.9h5.5c-.2 1.2-1.4 3.6-5.5 3.6-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.7-2.6C16.9 3 14.7 2 12 2 6.5 2 2 6.5 2 12s4.5 10 10 10c5.8 0 9.6-4.1 9.6-9.8 0-.7-.1-1.2-.2-2H12z"
            />
          </svg>
          <span>{t('auth.signUpWithGoogle')}</span>
        </button>

        <div className="my-5 flex items-center gap-3 text-xs text-[#303030]/60">
          <div className="flex-1 h-px bg-[#E5E7EB]" />
          <span>{t('auth.orRegisterWithDetails')}</span>
          <div className="flex-1 h-px bg-[#E5E7EB]" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-[#17613A] mb-1">
              {t('auth.fullNameLabel')}
            </label>
            <input
              type="text"
              required
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder={t('auth.fullNamePlaceholder')}
              className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded focus:outline-none focus:border-[#17613A]"
            />
          </div>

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
            <label className="block text-xs font-semibold text-[#17613A] mb-1">
              {t('auth.mobileLabel')}
            </label>
            <input
              type="tel"
              required
              autoComplete="tel"
              value={mobileNumber}
              onChange={(e) => setMobileNumber(e.target.value)}
              placeholder={t('auth.mobilePlaceholder')}
              className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded focus:outline-none focus:border-[#17613A]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#17613A] mb-1">
              {t('auth.passwordLabel')}
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t('auth.newPasswordPlaceholder')}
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
              {t('auth.confirmPasswordLabel')}
            </label>
            <div className="relative">
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                required
                minLength={6}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder={t('auth.confirmPasswordPlaceholder')}
                className="w-full px-3 py-2 pr-10 text-sm border border-[#E5E7EB] rounded focus:outline-none focus:border-[#17613A]"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                aria-label={
                  showConfirmPassword ? t('auth.hideConfirmPassword') : t('auth.showConfirmPassword')
                }
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#303030]/60 hover:text-[#17613A]"
              >
                {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 bg-[#F47721] hover:bg-[#d96312] disabled:opacity-60 text-white text-sm font-semibold rounded transition-colors"
          >
            {submitting ? t('auth.creatingAccount') : t('auth.createAccountBtn')}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-[#303030]/80">
          {t('auth.alreadyRegistered')}{' '}
          <Link to={loginLink} className="font-bold text-[#17613A] hover:underline">
            {t('auth.loginHere')}
          </Link>
        </p>
      </div>
    </div>
  );
};
