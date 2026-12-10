import React, { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, ArrowRight, Landmark } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useObserveTranslate } from '../context/DynamicTranslationContext';
import { tEnum } from '../translations/i18n';
import type { Scheme } from '../types';

interface SchemeCardProps {
  scheme: Scheme;
}

export const SchemeCard: React.FC<SchemeCardProps> = ({ scheme }) => {
  const { t } = useTranslation();
  const [logoFailed, setLogoFailed] = useState(false);
  const cardRef = useRef<HTMLElement>(null);

  const department = scheme.eligibilityRules?.department || '';
  const status = scheme.eligibilityRules?.status || 'Active';
  const hasApplicationPortal = scheme.eligibilityRules?.applicationPortalAvailable !== false;

  const textsToTranslate = useMemo(
    () =>
      [
        scheme.shortName,
        scheme.name,
        scheme.overview,
        scheme.benefits,
        scheme.eligibilitySummary,
        department,
      ].filter(Boolean),
    [scheme.shortName, scheme.name, scheme.overview, scheme.benefits, scheme.eligibilitySummary, department]
  );

  const tr = useObserveTranslate(cardRef, textsToTranslate);
  const statusClass =
    status === 'Discontinued'
      ? 'text-red-700 bg-red-50 border-red-200'
      : status === 'Temporarily Closed'
        ? 'text-amber-800 bg-amber-50 border-amber-200'
        : 'text-[#17613A] bg-[#F5F8F5] border-[#207747]/30';

  return (
    <article
      ref={cardRef}
      className="min-w-0 bg-white border border-[#E5E7EB] rounded-xl p-4 sm:p-6 flex flex-col justify-between gap-4 min-h-[300px] hover:border-[#207747]/60 transition-colors"
    >
      <div>
        <div className="flex items-start gap-3.5 sm:gap-4">
          <div className="w-20 h-20 sm:w-[92px] sm:h-[92px] shrink-0 rounded-lg border border-[#E5E7EB] bg-white p-1.5 flex items-center justify-center shadow-[0_1px_2px_rgba(0,0,0,0.04)] overflow-hidden">
            {scheme.logoUrl && !logoFailed ? (
              <img
                src={scheme.logoUrl}
                alt={`${tr(scheme.shortName)} ${t('schemes.logoAltSuffix')}`}
                loading="lazy"
                referrerPolicy="no-referrer"
                onError={() => setLogoFailed(true)}
                className="max-w-full max-h-full w-auto h-auto object-contain"
              />
            ) : (
              <div className="w-full h-full rounded flex flex-col items-center justify-center p-1 text-center bg-gradient-to-br from-[#F5F8F5] to-[#E6EFE9]">
                <Landmark className="w-5 h-5 text-[#17613A] mb-1" aria-hidden="true" />
                <span className="text-[10px] font-bold text-[#17613A] leading-tight line-clamp-2">
                  {tr(scheme.shortName)}
                </span>
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs font-medium text-[#207747]">
              <span>
                {tEnum(t, 'govLevels', scheme.governmentLevel)} {t('schemes.govSuffix')}
              </span>
              <span aria-hidden="true">·</span>
              <span>{tEnum(t, 'schemeCategories', scheme.category)}</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#303030]/70">{tEnum(t, 'states', scheme.stateName)}</span>
              <span
                className={`ms-auto inline-flex items-center px-1.5 py-0.5 text-[10px] font-semibold rounded border ${statusClass}`}
              >
                {tEnum(t, 'schemeStatuses', status)}
              </span>
            </div>

            <h3 className="mt-1.5 text-base sm:text-lg font-bold text-[#17613A] leading-snug break-words">
              {tr(scheme.name)}
            </h3>

            {department && (
              <p className="mt-1 text-xs text-[#303030]/75 line-clamp-1 break-words">
                {tr(department)}
              </p>
            )}
          </div>
        </div>

        <p className="mt-3 text-sm text-[#303030] leading-relaxed line-clamp-3 break-words">
          {tr(scheme.overview)}
        </p>

        <div className="mt-3.5 pt-3.5 border-t border-[#E5E7EB] space-y-2 text-xs sm:text-sm break-words">
          <div>
            <span className="font-semibold text-[#17613A]">{t('schemes.benefitsLabel')} </span>
            <span className="text-[#303030]">{tr(scheme.benefits)}</span>
          </div>
          <div>
            <span className="font-semibold text-[#17613A]">{t('schemes.eligibilityLabel')} </span>
            <span className="text-[#303030]/90">{tr(scheme.eligibilitySummary)}</span>
          </div>
        </div>
      </div>

      <div className="pt-3.5 border-t border-[#E5E7EB] space-y-2.5">
        {!hasApplicationPortal && (
          <p className="text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded px-2.5 py-1">
            {t('schemeDetail.portalUnavailable')}
          </p>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to={`/schemes/${scheme.slug}`}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#17613A] hover:bg-[#207747] text-white text-xs sm:text-sm font-semibold rounded-lg transition-colors sm:whitespace-nowrap text-center"
          >
            <span>{t('home.viewDetails')}</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          </Link>

          <a
            href={scheme.officialUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#F47721] hover:underline sm:whitespace-nowrap"
          >
            <span>
              {hasApplicationPortal
                ? t('home.officialWebsite')
                : t('schemeDetail.officialInfoShort')}
            </span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          </a>
        </div>
      </div>
    </article>
  );
};
