import React, { useMemo, useRef } from 'react';
import { useObserveTranslate } from '../context/DynamicTranslationContext';
import { balanceDetailColumns } from '../utils/agricultureDetailsLayout';
import { AgricultureImage } from './AgricultureImage';
import type { AgricultureItem } from '../types';

export interface AgricultureCardProps {
  item: AgricultureItem;
  FallbackIcon: React.ComponentType<{ className?: string }>;
}

export const AgricultureCard: React.FC<AgricultureCardProps> = ({ item, FallbackIcon }) => {
  const cardRef = useRef<HTMLElement | null>(null);
  const { left, right } = useMemo(() => balanceDetailColumns(item.details), [item.details]);

  const textsToTranslate = useMemo(() => {
    const detailTokens: string[] = [];
    for (const [k, v] of Object.entries(item.details || {})) {
      detailTokens.push(k, v);
    }
    return [item.title, item.subtitle, item.summary, ...detailTokens, ...(item.highlights || [])];
  }, [item]);

  const tr = useObserveTranslate(cardRef, textsToTranslate);

  return (
    <article
      ref={cardRef}
      className="min-w-0 h-full bg-white border border-[#E5E7EB] rounded-xl p-4 sm:p-6 flex flex-col justify-between gap-4 hover:border-[#207747]/60 transition-colors"
    >
      <div className="flex-1 flex flex-col gap-4 min-w-0">
        {/* Top Row: Padded Square Photo beside Title & Summary */}
        <div className="flex flex-col sm:flex-row items-start gap-4 sm:gap-5">
          <div className="w-full max-w-[260px] mx-auto sm:mx-0 sm:w-40 md:w-44 aspect-square shrink-0 bg-[#F5F8F5] border border-[#E5E7EB] rounded-lg overflow-hidden">
            <AgricultureImage
              src={item.imageUrl}
              section={item.section}
              alt={tr(item.title)}
              FallbackIcon={FallbackIcon}
              fallbackTitle={tr(item.title)}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="min-w-0 flex-1 flex flex-col">
            <p className="text-xs font-semibold text-[#F47721]">
              {tr(item.subtitle)}
            </p>
            <h2 className="mt-1 text-lg sm:text-xl font-bold text-[#17613A] leading-snug">
              {tr(item.title)}
            </h2>
            <p className="mt-2.5 text-sm text-[#303030] leading-relaxed">
              {tr(item.summary)}
            </p>
          </div>
        </div>

        {/* Balanced 2-Column Technical Specs (independent columns prevent empty row gaps) */}
        <dl className="pt-4 border-t border-[#E5E7EB] grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 items-start text-xs sm:text-sm">
          <div className="space-y-2.5">
            {left.map(([k, v]) => (
              <div key={k} className="leading-relaxed">
                <dt className="font-semibold text-[#17613A] inline">{tr(k)}: </dt>
                <dd className="text-[#303030] inline">{tr(v)}</dd>
              </div>
            ))}
          </div>
          {right.length > 0 && (
            <div className="space-y-2.5">
              {right.map(([k, v]) => (
                <div key={k} className="leading-relaxed">
                  <dt className="font-semibold text-[#17613A] inline">{tr(k)}: </dt>
                  <dd className="text-[#303030] inline">{tr(v)}</dd>
                </div>
              ))}
            </div>
          )}
        </dl>
      </div>

      {item.highlights && item.highlights.length > 0 && (
        <div className="pt-4 border-t border-[#E5E7EB] text-xs font-medium text-[#207747] leading-relaxed">
          {item.highlights.map((h) => tr(h)).join(' · ')}
        </div>
      )}
    </article>
  );
};
