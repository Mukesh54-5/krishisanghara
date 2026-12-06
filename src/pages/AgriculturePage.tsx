import React, { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Sprout, Layers, PawPrint, Leaf, FlaskConical, Search } from 'lucide-react';
import { useDynamicTranslation } from '../context/DynamicTranslationContext';
import { fetchAgricultureItems } from '../services/api';
import { tEnum } from '../translations/i18n';
import { AgricultureCard } from '../components/AgricultureCard';
import type { AgricultureItem } from '../types';

export const FARMING_SECTIONS = [
  { key: 'crop', icon: Sprout },
  { key: 'soil', icon: Layers },
  { key: 'animal', icon: PawPrint },
  { key: 'organic', icon: Leaf },
  { key: 'inorganic', icon: FlaskConical },
] as const;

export const FARMING_SECTION_CATEGORIES: Record<string, string[]> = {
  crop: [
    'All',
    'Cereals & Millets',
    'Pulses',
    'Oilseeds',
    'Cash & Fibre',
    'Plantation & Spices',
    'Vegetables & Fruits',
  ],
  soil: [
    'All',
    'Major Upland & Plains Soils',
    'Coastal & Hill Soils',
    'Problem Soils & Reclamation',
    'Arid & Desert Soils',
  ],
  animal: [
    'All',
    'Dairy Livestock',
    'Small Ruminants',
    'Poultry & Avian',
    'Allied Livestock & Aquaculture',
  ],
  organic: [
    'All',
    'Organic Manures',
    'Biofertilizers & Green Manure',
    'Natural Farming',
    'Organic Pest & Crop Systems',
  ],
  inorganic: [
    'All',
    'Primary Macronutrients',
    'Secondary & Micronutrients',
    'INM & Safe Stewardship',
  ],
};

const LEGACY_TECH_FOCUS_TO_PATH: Record<string, string> = {
  irrigation: '/technologies/irrigation',
  protected: '/technologies/protected',
  machinery: '/technologies/machinery',
  precision: '/technologies/precision',
  foreign: '/technologies/foreign',
};

export const AgriculturePage: React.FC = () => {
  const { t } = useTranslation();
  const { lang: currentLang, tr, requestTranslation } = useDynamicTranslation();
  const { section = 'crop' } = useParams<{ section: string }>();
  const [searchParams] = useSearchParams();
  const focus = searchParams.get('focus');

  const isLegacyTechRoute = section === 'technology';
  const activeMeta = FARMING_SECTIONS.find((s) => s.key === section) || FARMING_SECTIONS[0];
  const categories = FARMING_SECTION_CATEGORIES[activeMeta.key] || ['All'];
  const ActiveIcon = activeMeta.icon;

  const activeLabel = t(`agriculture.sections.${activeMeta.key}.label`);
  const activeNoun = t(`agriculture.sections.${activeMeta.key}.noun`);
  const activePlaceholder = t(`agriculture.sections.${activeMeta.key}.placeholder`);
  const activeDesc = t(`agriculture.sections.${activeMeta.key}.desc`);

  const [items, setItems] = useState<AgricultureItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (isLegacyTechRoute) return;
    let active = true;
    setLoading(true);
    setSelectedCategory('All');
    setSearchQuery('');
    fetchAgricultureItems(activeMeta.key)
      .then((rows) => {
        if (active) setItems(rows);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activeMeta.key, isLegacyTechRoute]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const cat = item.details['Category'] || item.details['Crop Category'] || '';
      const matchesCat = selectedCategory === 'All' || cat === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      if (!q) return matchesCat;
      const detailHay = Object.entries(item.details || {})
        .map(([k, v]) => `${k} ${tr(k)} ${v} ${tr(v)}`)
        .join(' ');
      const highlightHay = (item.highlights || [])
        .map((h) => `${h} ${tr(h)}`)
        .join(' ');
      const hay = `${item.title} ${tr(item.title)} ${item.subtitle} ${tr(item.subtitle)} ${item.summary} ${tr(item.summary)} ${detailHay} ${highlightHay}`.toLowerCase();
      return matchesCat && hay.includes(q);
    });
  }, [items, selectedCategory, searchQuery, tr]);

  // Bulk-prefetch all detail keys + top visible items in parallel so cards update simultaneously
  useEffect(() => {
    if (isLegacyTechRoute || currentLang === 'en' || filteredItems.length === 0) return;
    const allDetailKeys = new Set<string>();
    for (const item of items) {
      for (const k of Object.keys(item.details || {})) {
        allDetailKeys.add(k);
      }
    }
    const visibleBatch = filteredItems.slice(0, 14).flatMap((item) => {
      const detailVals = Object.values(item.details || {});
      return [item.title, item.subtitle, item.summary, ...detailVals, ...(item.highlights || [])];
    });
    requestTranslation([...allDetailKeys, ...visibleBatch]);
  }, [currentLang, items, filteredItems, requestTranslation, isLegacyTechRoute]);

  if (isLegacyTechRoute) {
    const redirectTarget = (focus && LEGACY_TECH_FOCUS_TO_PATH[focus]) || '/technologies';
    return <Navigate to={redirectTarget} replace />;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-7 sm:py-8 flex flex-col gap-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#17613A]">
          {activeLabel}
        </h1>
        <p className="mt-2 text-sm sm:text-base text-[#303030]/85 max-w-3xl">
          {activeDesc}
        </p>
      </div>

      {/* Farming Information Section Tabs (Strictly Crops, Soil, Animals, Organic, Inorganic) */}
      <div className="flex flex-wrap gap-2.5 border-b border-[#E5E7EB] pb-6">
        {FARMING_SECTIONS.map((s) => {
          const Icon = s.icon;
          const isCurrent = s.key === activeMeta.key;
          return (
            <Link
              key={s.key}
              to={`/agriculture/${s.key}`}
              className={`inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg border transition-colors sm:whitespace-nowrap text-center max-w-full ${
                isCurrent
                  ? 'bg-[#17613A] text-white border-[#17613A]'
                  : 'bg-white text-[#303030] border-[#E5E7EB] hover:border-[#17613A]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t(`agriculture.sections.${s.key}.label`)}</span>
            </Link>
          );
        })}
      </div>

      {/* Category Filters & Search (independent per Farming Information section) */}
      <div className="bg-white border border-[#E5E7EB] rounded-xl p-4 sm:p-6 flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="relative flex-1 min-w-0 max-w-md">
            <Search
              className="w-4 h-4 text-[#303030]/50 absolute start-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={activePlaceholder}
              className="w-full ps-9 pe-3 py-2 text-sm border border-[#E5E7EB] rounded-lg focus:outline-none focus:border-[#17613A]"
            />
          </div>
          <span className="text-xs font-medium text-[#303030]/75 tabular-nums">
            {t('agriculture.showingCount', {
              filtered: filteredItems.length,
              total: items.length,
              noun: activeNoun,
            })}
          </span>
        </div>

        <div className="flex flex-wrap gap-2 sm:gap-2.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors sm:whitespace-nowrap text-center max-w-full ${
                selectedCategory === cat
                  ? 'bg-[#F47721] text-white border-[#F47721]'
                  : 'bg-[#F5F8F5] text-[#303030] border-[#E5E7EB] hover:border-[#17613A]'
              }`}
            >
              {cat === 'All'
                ? `${t('agriculture.allPrefix')} ${activeLabel}`
                : tEnum(t, 'agriCategories', cat)}
            </button>
          ))}
        </div>
      </div>

      {/* Cards */}
      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="min-h-[380px] bg-white border border-[#E5E7EB] rounded-xl animate-pulse" />
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-8 sm:p-10 text-center">
          <p className="text-base font-semibold text-[#17613A]">
            {t('agriculture.emptyText', { noun: activeNoun })}
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('All');
              setSearchQuery('');
            }}
            className="mt-4 px-5 py-2.5 bg-[#17613A] text-white text-sm font-semibold rounded-lg"
          >
            {t('agriculture.showAllBtn', { label: activeLabel })}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          {filteredItems.map((item) => (
            <AgricultureCard key={item.slug} item={item} FallbackIcon={ActiveIcon} />
          ))}
        </div>
      )}
    </div>
  );
};
