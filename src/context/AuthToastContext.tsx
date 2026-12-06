import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Check, X } from 'lucide-react';
import { TranslatedText } from './DynamicTranslationContext';

interface ToastState {
  id: number;
  message: string;
  durationMs: number;
}

interface AuthToastContextValue {
  showSuccessToast: (message: string, durationMs?: number) => void;
  dismissToast: () => void;
}

const AuthToastContext = createContext<AuthToastContextValue | null>(null);

export const AuthToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toast, setToast] = useState<ToastState | null>(null);
  const [visible, setVisible] = useState(false);

  const autoDismissTimerRef = useRef<number | null>(null);
  const exitTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const nextIdRef = useRef(1);

  const clearTimers = useCallback(() => {
    if (autoDismissTimerRef.current !== null) {
      window.clearTimeout(autoDismissTimerRef.current);
      autoDismissTimerRef.current = null;
    }
    if (exitTimerRef.current !== null) {
      window.clearTimeout(exitTimerRef.current);
      exitTimerRef.current = null;
    }
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const dismissToast = useCallback(() => {
    if (autoDismissTimerRef.current !== null) {
      window.clearTimeout(autoDismissTimerRef.current);
      autoDismissTimerRef.current = null;
    }
    if (exitTimerRef.current !== null) {
      window.clearTimeout(exitTimerRef.current);
    }
    setVisible(false);
    exitTimerRef.current = window.setTimeout(() => {
      setToast(null);
      exitTimerRef.current = null;
    }, 220);
  }, []);

  const showSuccessToast = useCallback(
    (message: string, durationMs = 4000) => {
      clearTimers();
      const id = nextIdRef.current++;
      setVisible(false);
      setToast({ id, message, durationMs });

      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = window.requestAnimationFrame(() => {
          setVisible(true);
          rafRef.current = null;
        });
      });

      autoDismissTimerRef.current = window.setTimeout(() => {
        dismissToast();
      }, durationMs);
    },
    [clearTimers, dismissToast]
  );

  useEffect(() => {
    return () => {
      clearTimers();
    };
  }, [clearTimers]);

  return (
    <AuthToastContext.Provider value={{ showSuccessToast, dismissToast }}>
      {children}

      {toast && (
        <div
          className="fixed top-4 right-4 z-[100] w-[calc(100%-2rem)] max-w-md pointer-events-none"
          aria-live="polite"
          role="status"
        >
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 rounded-lg bg-[#17613A] text-white border border-[#2a8c57] shadow-xl px-4 py-3.5 transition-all duration-200 ease-out ${
              visible
                ? 'opacity-100 translate-y-0 scale-100'
                : 'opacity-0 -translate-y-2 scale-95'
            }`}
          >
            <span
              className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/20 text-white"
              aria-hidden="true"
            >
              <Check className="h-4 w-4 stroke-[2.75]" />
            </span>

            <p className="flex-1 text-sm font-medium leading-snug text-white">
              <TranslatedText text={toast.message} />
            </p>

            <button
              type="button"
              onClick={dismissToast}
              aria-label="Close notification"
              className="shrink-0 rounded p-1 -m-1 text-white/80 hover:bg-white/15 hover:text-white transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </AuthToastContext.Provider>
  );
};

export function useAuthToast(): AuthToastContextValue {
  const ctx = useContext(AuthToastContext);
  if (!ctx) {
    throw new Error('useAuthToast must be used inside AuthToastProvider');
  }
  return ctx;
}
