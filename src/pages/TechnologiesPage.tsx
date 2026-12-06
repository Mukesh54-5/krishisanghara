import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Cpu,
  Droplets,
  Globe,
  Search,
  Tractor,
  Warehouse,
  Workflow,
} from 'lucide-react';
import { useDynamicTranslation } from '../context/DynamicTranslationContext';
import { fetchAgricultureItems } from '../services/api';
import { tEnum } from '../translations/i18n';
import { AgricultureCard } from '../components/AgricultureCard';
import type { AgricultureItem } from '../types';

export interface TechCategoryMeta {
  slug: string;
  dataCategory: string;
  icon: React.ComponentType<{ className?: string }>;
  path: string;
}

export const TECH_CATEGORIES: readonly TechCategoryMeta[] = [
  {
    slug: 'all',
    dataCategory: 'All',
    icon: Cpu,
    path: '/technologies',
  },
  {
    slug: 'irrigation',
    dataCategory: 'Irrigation Technologies',
    icon: Droplets,
    path: '/technologies/irrigation',
  },
  {
    slug: 'protected',
    dataCategory: 'Protected Cultivation',
    icon: Warehouse,
    path: '/technologies/protected',
  },
  {
    slug: 'machinery',
    dataCategory: 'Agricultural Machinery',
    icon: Tractor,
    path: '/technologies/machinery',
  },
  {
    slug: 'precision',
    dataCategory: 'Precision & Digital Agriculture',
    icon: Workflow,
    path: '/technologies/precision',
  },
  {
    slug: 'foreign',
    dataCategory: 'Foreign & Global AgTech',
    icon: Globe,
    path: '/technologies/foreign',
  },
];

export const TechnologiesPage: React.FC = () => {
  const { t } = useTranslation();
  const { lang: currentLang, tr, requestTranslation } = useDynamicTranslation();
  const { category } = useParams<{ category?: string }>();
  const [searchParams] = useSearchParams();
  const focusParam = searchParams.get('focus');

  const resolvedSlug = category || focusParam || 'all';
  const activeCategory =
    TECH_CATEGORIES.find((c) => c.slug === resolvedSlug) || TECH_CATEGORIES[0];
  const ActiveIcon = activeCategory.icon;

  const techTitle = t('nav.technologies');
  const techNoun = t('agriculture.sections.technology.noun');
  const techPlaceholder = t('agriculture.sections.technology.placeholder');
  const techDesc = t('agriculture.sections.technology.desc');

  const [items, setItems] = useState<AgricultureItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchAgricultureItems('technology')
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
  }, []);

  useEffect(() => {
    setSearchQuery('');
  }, [activeCategory.slug]);

  const categoryItems = useMemo(() => {
    if (activeCategory.dataCategory === 'All') return items;
    return items.filter((item) => {
      const cat = item.details['Category'] || item.details['Crop Category'] || '';
      return cat === activeCategory.dataCategory;
    });
  }, [items, activeCategory.dataCategory]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return categoryItems;

    return categoryItems.filter((item) => {
      const detailEntries = Object.entries(item.details || {});
      const detailHay = detailEntries.map(([k, v]) => `${k} ${tr(k)} ${v} ${tr(v)}`).join(' ');
      const highlightHay = (item.highlights || []).map((h) => `${h} ${tr(h)}`).join(' ');
      const hay = `${item.title} ${tr(item.title)} ${item.subtitle} ${tr(item.subtitle)} ${item.summary} ${tr(
        item.summary
      )} ${detailHay} ${highlightHay}`.toLowerCase();

      return hay.includes(q);
    });
  }, [categoryItems, searchQuery, tr]);

  useEffect(() => {
    if (currentLang === 'en' || filteredItems.length === 0) return;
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
  }, [currentLang, items, filteredItems, requestTranslation]);

  const activeCategoryDisplay =
    activeCategory.dataCategory === 'All'
      ? techTitle
      : tEnum(t, 'agriCategories', activeCategory.dataCategory);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-7 sm:py-8 flex flex-col gap-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#17613A]">
          {activeCategoryDisplay}
        </h1>
        <p className="mt-2 text-sm sm:text-base text-[#303030]/85 max-w-3xl">
          {techDesc}
        </p>
      </div>

      {/* Independent Technology Category Navigation Tabs */}
      <div className="flex flex-wrap gap-2.5 border-b border-[#E5E7EB] pb-6">
        {TECH_CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          const isCurrent = cat.slug === activeCategory.slug;
          const label =
            cat.dataCategory === 'All'
              ? `${t('agriculture.allPrefix')} ${techTitle}`
              : tEnum(t, 'agriCategories', cat.dataCategory);
          return (
            <Link
              key={cat.slug}
              to={cat.path}
              className={`inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg border transition-colors sm:whitespace-nowrap text-center max-w-full ${
                isCurrent
                  ? 'bg-[#17613A] text-white border-[#17613A]'
                  : 'bg-white text-[#303030] border-[#E5E7EB] hover:border-[#17613A]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </Link>
          );
        })}
      </div>

      {/* Independent Technology Search */}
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
              placeholder={techPlaceholder}
              className="w-full ps-9 pe-3 py-2 text-sm border border-[#E5E7EB] rounded-lg focus:outline-none focus:border-[#17613A]"
            />
          </div>
          <span className="text-xs font-medium text-[#303030]/75 tabular-nums">
            {t('agriculture.showingCount', {
              filtered: filteredItems.length,
              total: categoryItems.length,
              noun: techNoun,
            })}
          </span>
        </div>
      </div>

      {/* Technology Cards */}
      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="min-h-[380px] bg-white border border-[#E5E7EB] rounded-xl animate-pulse" />
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-8 sm:p-10 text-center">
          <p className="text-base font-semibold text-[#17613A]">
            {t('agriculture.emptyText', { noun: techNoun })}
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
            }}
            className="mt-4 px-5 py-2.5 bg-[#17613A] text-white text-sm font-semibold rounded-lg"
          >
            {t('agriculture.showAllBtn', { label: activeCategoryDisplay })}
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
