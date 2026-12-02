import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CheckCircle2 } from 'lucide-react';
import { TranslatedText } from '../context/DynamicTranslationContext';
import { sendContactMessage } from '../services/api';

export const ContactPage: React.FC = () => {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [successToast, setSuccessToast] = useState<{ id: number; message: string } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!successToast) return;
    const timer = window.setTimeout(() => {
      setSuccessToast(null);
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [successToast]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSuccessToast(null);
    setErrorMsg(null);
    try {
      await sendContactMessage({ name, email, phone, subject, message });
      setSuccessToast({
        id: Date.now(),
        message: t('contactPage.successDefault'),
      });
      setName('');
      setEmail('');
      setPhone('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t('contactPage.errorFallback'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-7 sm:py-8">
      {successToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-20 end-4 sm:end-6 z-50 w-[calc(100vw-2rem)] max-w-md bg-white border-2 border-[#207747] shadow-xl rounded-xl p-4 pe-10 flex items-start gap-3"
        >
          <CheckCircle2 className="w-5 h-5 text-[#17613A] shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-sm font-semibold text-[#17613A] leading-snug">
            {successToast.message}
          </p>
          <button
            type="button"
            onClick={() => setSuccessToast(null)}
            aria-label={t('common.dismiss')}
            className="absolute top-2 end-2 w-7 h-7 inline-flex items-center justify-center rounded-md text-[#303030]/70 hover:text-[#17613A] hover:bg-[#F5F8F5] text-sm font-bold leading-none transition-colors"
          >
            ✕
          </button>
        </div>
      )}
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#17613A]">
          {t('contactPage.title')}
        </h1>
        <p className="mt-2 text-sm sm:text-base text-[#303030]/85 max-w-2xl">
          {t('contactPage.subtitle')}
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#E5E7EB] rounded-xl p-6 sm:p-7 space-y-5"
      >
        <h2 className="text-lg font-bold text-[#17613A]">{t('contactPage.formTitle')}</h2>

        {errorMsg && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded p-3">
            <TranslatedText text={errorMsg} />
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#17613A] mb-1">
              {t('contactPage.nameLabel')}
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#17613A] mb-1">
              {t('contactPage.emailLabel')}
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#17613A] mb-1">
              {t('contactPage.phoneLabel')}
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#17613A] mb-1">
              {t('contactPage.subjectLabel')}
            </label>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder={t('contactPage.subjectPlaceholder')}
              className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#17613A] mb-1">
            {t('contactPage.messageLabel')}
          </label>
          <textarea
            rows={4}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={t('contactPage.messagePlaceholder')}
            className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="px-6 py-2.5 bg-[#F47721] hover:bg-[#d96312] disabled:opacity-60 text-white text-sm font-semibold rounded transition-colors"
        >
          {submitting ? t('contactPage.sendingBtn') : t('contactPage.submitBtn')}
        </button>
      </form>
    </div>
  );
};
