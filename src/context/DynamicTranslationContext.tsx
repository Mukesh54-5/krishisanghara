import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import {
  fetchDynamicTranslationBundle,
  getCachedDynamicBundleSync,
  translateBatchTexts,
} from '../services/api';
import { registerBeforeLanguageChange } from '../translations/i18n';
import {
  isExemptDynamicSourceText,
  isValidDynamicTranslation,
  localizePortalTermsInText,
  NON_ENGLISH_SCRIPT_RE,
  normalizePortalLangCode,
  SUPPORTED_LANG_CODES,
  type SupportedPortalLang,
} from '../translations/languages';

export { type SupportedPortalLang };

export function normalizePortalLang(raw?: string | null): SupportedPortalLang {
  return normalizePortalLangCode(raw);
}

const STORAGE_PREFIX = 'ks_dyn_tr_v4_';
const MAX_RETRY_ATTEMPTS = 4;
const RETRY_COOLDOWN_MS = 15000;
const MAX_LOCAL_CACHE_ENTRIES = 9500;
const BATCH_CHUNK_SIZE = 35;
const MAX_WORKERS = 3;
const COALESCE_DELAY_MS = 45;
const REMOVED_LEGACY_LANG_KEYS = ['ks_dyn_tr_v3_sd', 'ks_dyn_tr_v3_ne', 'ks_dyn_tr_v3_ur'];
const PRELOAD_LANG_PRIORITY: SupportedPortalLang[] = [
  'hi',
  'kn',
  'te',
  'ta',
  'ml',
  'mr',
  'gu',
  'bn',
  'pa',
  'or',
  'as',
  'sa',
  'kok',
  'ks',
  'mni',
  'brx',
  'doi',
  'sat',
  'mai',
];

function clearLegacyTranslationCaches() {
  try {
    if (typeof localStorage === 'undefined') return;
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (
        k &&
        ((k.startsWith('ks_dyn_tr_') && !k.startsWith(STORAGE_PREFIX)) ||
          REMOVED_LEGACY_LANG_KEYS.includes(k))
      ) {
        keysToRemove.push(k);
      }
    }
    for (const k of keysToRemove) {
      localStorage.removeItem(k);
    }
  } catch {
    // Ignore storage access errors
  }
}

clearLegacyTranslationCaches();

function loadStoredTranslations(lang: SupportedPortalLang): Record<string, string> {
  try {
    if (typeof localStorage === 'undefined') return {};
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${lang}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    const cleaned: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof v !== 'string' || !v.trim()) continue;
      const normalized = localizePortalTermsInText(v, lang);
      if (!isValidDynamicTranslation(k, normalized, lang)) continue;
      cleaned[k] = normalized;
    }
    return cleaned;
  } catch {
    return {};
  }
}

function saveStoredTranslations(lang: SupportedPortalLang, map: Record<string, string>) {
  try {
    if (typeof localStorage === 'undefined') return;
    const entries = Object.entries(map);
    const trimmed =
      entries.length > MAX_LOCAL_CACHE_ENTRIES
        ? Object.fromEntries(entries.slice(entries.length - MAX_LOCAL_CACHE_ENTRIES))
        : map;
    const payload = JSON.stringify(trimmed);
    try {
      localStorage.setItem(`${STORAGE_PREFIX}${lang}`, payload);
    } catch {
      // Evict other language dynamic caches on quota pressure, then retry once
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const k = localStorage.key(i);
        if (k && k.startsWith(STORAGE_PREFIX) && k !== `${STORAGE_PREFIX}${lang}`) {
          localStorage.removeItem(k);
        }
      }
      localStorage.setItem(`${STORAGE_PREFIX}${lang}`, payload);
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function prefetchDynamicBundleToStorage(lang: SupportedPortalLang): Promise<Record<string, string>> {
  if (lang === 'en') return Promise.resolve({});
  return fetchDynamicTranslationBundle(lang).then((bundleMap) => {
    const cleanEntries: Record<string, string> = {};
    for (const [k, v] of Object.entries(bundleMap)) {
      if (typeof v !== 'string' || !v.trim()) continue;
      const normalized = localizePortalTermsInText(v, lang);
      if (!isValidDynamicTranslation(k, normalized, lang)) continue;
      cleanEntries[k] = normalized;
    }
    if (Object.keys(cleanEntries).length > 0) {
      const existing = loadStoredTranslations(lang);
      saveStoredTranslations(lang, { ...existing, ...cleanEntries });
    }
    return cleanEntries;
  });
}

interface DynamicTranslationContextValue {
  lang: SupportedPortalLang;
  tr: (text?: string | null) => string;
  requestTranslation: (texts: Array<string | null | undefined>) => void;
  prefetchLanguageBundle: (targetLang: SupportedPortalLang) => Promise<void>;
  hasUncachedTexts: (texts: Array<string | null | undefined>) => boolean;
}

const DynamicTranslationContext = createContext<DynamicTranslationContextValue>({
  lang: 'en',
  tr: (text) => text || '',
  requestTranslation: () => {},
  prefetchLanguageBundle: async () => {},
  hasUncachedTexts: () => false,
});

export const DynamicTranslationProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { i18n } = useTranslation();
  const lang = normalizePortalLang(i18n.language);

  const [cacheByLang, setCacheByLang] = useState<Record<string, Record<string, string>>>(() => {
    const init: Record<string, Record<string, string>> = {};
    for (const code of SUPPORTED_LANG_CODES) {
      init[code] = {};
    }
    if (lang !== 'en') {
      init[lang] = loadStoredTranslations(lang);
    }
    return init;
  });

  const cacheRef = useRef(cacheByLang);
  cacheRef.current = cacheByLang;

  const hydratedLangsRef = useRef<Set<string>>(new Set(['en']));
  const hydratingPromisesRef = useRef<Map<string, Promise<void>>>(new Map());
  const backgroundPreloadStartedRef = useRef(false);

  const pendingRef = useRef<Record<string, Set<string>>>({});
  const inFlightRef = useRef<Record<string, Set<string>>>({});
  const failedCountRef = useRef<Record<string, Map<string, { count: number; nextRetryAt: number }>>>({});
  const flushTimersRef = useRef<Record<string, number | null>>({});
  const activeWorkersRef = useRef<Record<string, number>>({});
  const storageSaveTimerRef = useRef<Record<string, number | null>>({});

  const ensureLangBuckets = (code: string) => {
    if (!pendingRef.current[code]) pendingRef.current[code] = new Set();
    if (!inFlightRef.current[code]) inFlightRef.current[code] = new Set();
    if (!failedCountRef.current[code]) failedCountRef.current[code] = new Map();
    if (flushTimersRef.current[code] === undefined) flushTimersRef.current[code] = null;
    if (activeWorkersRef.current[code] === undefined) activeWorkersRef.current[code] = 0;
    if (storageSaveTimerRef.current[code] === undefined) storageSaveTimerRef.current[code] = null;
  };

  const scheduleStorageFlush = useCallback((targetLang: SupportedPortalLang) => {
    ensureLangBuckets(targetLang);
    if (storageSaveTimerRef.current[targetLang] !== null) return;
    storageSaveTimerRef.current[targetLang] = window.setTimeout(() => {
      storageSaveTimerRef.current[targetLang] = null;
      saveStoredTranslations(targetLang, cacheRef.current[targetLang] || {});
    }, 200);
  }, []);

  const prefetchLanguageBundle = useCallback(
    async (targetLang: SupportedPortalLang): Promise<void> => {
      if (targetLang === 'en' || hydratedLangsRef.current.has(targetLang)) return;
      const inFlight = hydratingPromisesRef.current.get(targetLang);
      if (inFlight) return inFlight;

      const applyBundle = (serverBundle: Record<string, string>) => {
        const stored = loadStoredTranslations(targetLang);
        const merged: Record<string, string> = { ...stored };
        let addedCount = 0;

        for (const [k, v] of Object.entries(serverBundle)) {
          if (typeof v !== 'string' || !v.trim()) continue;
          const normalizedVal = localizePortalTermsInText(v, targetLang);
          if (!isValidDynamicTranslation(k, normalizedVal, targetLang)) continue;
          if (merged[k] !== normalizedVal) {
            merged[k] = normalizedVal;
            addedCount += 1;
          }
        }

        const existingMem = cacheRef.current[targetLang] || {};
        const nextLangMap = { ...merged, ...existingMem };
        cacheRef.current[targetLang] = nextLangMap;

        if (
          Object.keys(nextLangMap).length > 0 &&
          (addedCount > 0 || Object.keys(existingMem).length === 0)
        ) {
          setCacheByLang((prev) => ({
            ...prev,
            [targetLang]: { ...(prev[targetLang] || {}), ...nextLangMap },
          }));
          saveStoredTranslations(targetLang, nextLangMap);
        }

        hydratedLangsRef.current.add(targetLang);
      };

      const syncBundle = getCachedDynamicBundleSync(targetLang);
      if (syncBundle) {
        applyBundle(syncBundle);
        return;
      }

      const p = (async () => {
        try {
          const serverBundle = await fetchDynamicTranslationBundle(targetLang);
          applyBundle(serverBundle);
        } finally {
          hydratingPromisesRef.current.delete(targetLang);
        }
      })();

      hydratingPromisesRef.current.set(targetLang, p);
      return p;
    },
    []
  );

  // Hydrate dynamic bundle BEFORE i18n triggers re-render on language change
  useEffect(() => {
    return registerBeforeLanguageChange(async (targetLang) => {
      if (targetLang !== 'en') {
        await prefetchLanguageBundle(targetLang);
      }
    });
  }, [prefetchLanguageBundle]);

  // Background idle preloader for remaining supported languages into JS bundleMemoryMap (no localStorage bloat)
  useEffect(() => {
    if (backgroundPreloadStartedRef.current || typeof window === 'undefined') return;
    backgroundPreloadStartedRef.current = true;

    const runBackgroundPreload = async () => {
      const queue = PRELOAD_LANG_PRIORITY.filter(
        (code) => code !== lang && !getCachedDynamicBundleSync(code)
      );
      const WAVE_SIZE = 3;
      for (let i = 0; i < queue.length; i += WAVE_SIZE) {
        const chunk = queue.slice(i, i + WAVE_SIZE);
        await Promise.all(
          chunk.map((code) => fetchDynamicTranslationBundle(code).catch(() => ({})))
        );
      }
    };

    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(() => {
        void runBackgroundPreload();
      }, { timeout: 1200 });
    } else {
      window.setTimeout(() => {
        void runBackgroundPreload();
      }, 350);
    }
  }, [lang]);

  // Immediately hydrate localStorage + server snapshot on mount & language switch
  useEffect(() => {
    ensureLangBuckets(lang);
    failedCountRef.current[lang].clear();
    if (lang === 'en') return;

    const syncBundle = getCachedDynamicBundleSync(lang);
    if (syncBundle && !hydratedLangsRef.current.has(lang)) {
      void prefetchLanguageBundle(lang);
      return;
    }

    const stored = loadStoredTranslations(lang);
    if (Object.keys(stored).length > 0 && Object.keys(cacheRef.current[lang] || {}).length === 0) {
      cacheRef.current[lang] = stored;
      setCacheByLang((prev) => {
        if (Object.keys(prev[lang] || {}).length > 0) return prev;
        return { ...prev, [lang]: stored };
      });
    }

    void prefetchLanguageBundle(lang);
  }, [lang, prefetchLanguageBundle]);

  const processQueue = useCallback(
    async (targetLang: SupportedPortalLang) => {
      ensureLangBuckets(targetLang);

      // Ensure server snapshot has finished hydrating before issuing live /api/translate calls
      if (targetLang !== 'en' && !hydratedLangsRef.current.has(targetLang)) {
        await prefetchLanguageBundle(targetLang);
      }

      if (activeWorkersRef.current[targetLang] >= MAX_WORKERS) return;
      const pendingSet = pendingRef.current[targetLang];
      if (pendingSet.size === 0) return;

      const currentCache = cacheRef.current[targetLang] || {};
      const batch: string[] = [];
      for (const item of pendingSet) {
        pendingSet.delete(item);
        const existingHit = currentCache[item];
        if (existingHit && isValidDynamicTranslation(item, existingHit, targetLang)) {
          continue;
        }
        batch.push(item);
        inFlightRef.current[targetLang].add(item);
        if (batch.length >= BATCH_CHUNK_SIZE) break;
      }

      if (batch.length === 0) {
        if (pendingSet.size > 0) {
          void processQueue(targetLang);
        }
        return;
      }

      activeWorkersRef.current[targetLang] += 1;
      try {
        const rawResult = await translateBatchTexts(targetLang, batch);
        const validResult: Record<string, string> = {};
        for (const [k, v] of Object.entries(rawResult)) {
          if (typeof v !== 'string' || !v.trim()) continue;
          const normalized = localizePortalTermsInText(v, targetLang);
          if (isValidDynamicTranslation(k, normalized, targetLang)) {
            validResult[k] = normalized;
          }
        }
        const entries = Object.entries(validResult);
        if (entries.length > 0) {
          cacheRef.current[targetLang] = {
            ...(cacheRef.current[targetLang] || {}),
            ...validResult,
          };
          setCacheByLang((prev) => ({
            ...prev,
            [targetLang]: { ...(prev[targetLang] || {}), ...validResult },
          }));
          scheduleStorageFlush(targetLang);
        }
        const now = Date.now();
        for (const s of batch) {
          if (!(s in validResult)) {
            const prev = failedCountRef.current[targetLang].get(s);
            const nextCount = (prev?.count ?? 0) + 1;
            failedCountRef.current[targetLang].set(s, {
              count: nextCount,
              nextRetryAt: now + RETRY_COOLDOWN_MS,
            });
          } else {
            failedCountRef.current[targetLang].delete(s);
          }
        }
      } catch {
        const now = Date.now();
        for (const s of batch) {
          const prev = failedCountRef.current[targetLang].get(s);
          const nextCount = (prev?.count ?? 0) + 1;
          failedCountRef.current[targetLang].set(s, {
            count: nextCount,
            nextRetryAt: now + RETRY_COOLDOWN_MS,
          });
        }
      } finally {
        for (const s of batch) {
          inFlightRef.current[targetLang].delete(s);
        }
        activeWorkersRef.current[targetLang] = Math.max(
          0,
          activeWorkersRef.current[targetLang] - 1
        );
        if (pendingRef.current[targetLang].size > 0) {
          void processQueue(targetLang);
        }
      }
    },
    [prefetchLanguageBundle, scheduleStorageFlush]
  );

  const requestTranslation = useCallback(
    (texts: Array<string | null | undefined>) => {
      const targetLang = lang;
      ensureLangBuckets(targetLang);
      const currentCache = cacheRef.current[targetLang] || {};
      const memBundle = getCachedDynamicBundleSync(targetLang);
      const now = Date.now();
      let added = false;

      for (const raw of texts) {
        if (typeof raw !== 'string') continue;
        const clean = raw.trim();
        if (!clean || /^[\d\s.,:%/°+-]+$/.test(clean)) continue;
        if (targetLang === 'en' && !NON_ENGLISH_SCRIPT_RE.test(clean)) continue;
        if (targetLang !== 'en' && isExemptDynamicSourceText(clean)) continue;
        const memHit = memBundle?.[raw];
        if (memHit && isValidDynamicTranslation(raw, memHit, targetLang)) {
          continue;
        }
        const existingHit = currentCache[raw];
        if (existingHit && isValidDynamicTranslation(raw, existingHit, targetLang)) {
          continue;
        }
        const failMeta = failedCountRef.current[targetLang].get(raw);
        const failBlocked =
          failMeta !== undefined &&
          (failMeta.count >= MAX_RETRY_ATTEMPTS || now < failMeta.nextRetryAt);
        if (
          inFlightRef.current[targetLang].has(raw) ||
          failBlocked ||
          pendingRef.current[targetLang].has(raw)
        ) {
          continue;
        }
        pendingRef.current[targetLang].add(raw);
        added = true;
      }

      if (added && flushTimersRef.current[targetLang] === null) {
        flushTimersRef.current[targetLang] = window.setTimeout(() => {
          flushTimersRef.current[targetLang] = null;
          const workerSpawns = Math.min(
            MAX_WORKERS,
            Math.max(1, Math.ceil(pendingRef.current[targetLang].size / BATCH_CHUNK_SIZE))
          );
          for (let w = 0; w < workerSpawns; w++) {
            void processQueue(targetLang);
          }
        }, COALESCE_DELAY_MS);
      }
    },
    [lang, processQueue]
  );

  useEffect(() => {
    const timers = flushTimersRef.current;
    const storageTimers = storageSaveTimerRef.current;
    return () => {
      for (const key of Object.keys(timers)) {
        if (timers[key] !== null) {
          window.clearTimeout(timers[key]!);
        }
      }
      for (const key of Object.keys(storageTimers)) {
        if (storageTimers[key] !== null) {
          window.clearTimeout(storageTimers[key]!);
        }
      }
    };
  }, []);

  const tr = useCallback(
    (text?: string | null): string => {
      if (!text) return '';
      if (lang === 'en' && !NON_ENGLISH_SCRIPT_RE.test(text)) return text;
      const hit =
        cacheByLang[lang]?.[text] ??
        cacheRef.current[lang]?.[text] ??
        getCachedDynamicBundleSync(lang)?.[text];
      if (hit) {
        const normalized = localizePortalTermsInText(hit, lang);
        if (isValidDynamicTranslation(text, normalized, lang)) {
          return normalized;
        }
      }
      return lang === 'en' ? text : localizePortalTermsInText(text, lang);
    },
    [lang, cacheByLang]
  );

  const hasUncachedTexts = useCallback(
    (texts: Array<string | null | undefined>): boolean => {
      const currentCache = cacheRef.current[lang] || {};
      const memBundle = getCachedDynamicBundleSync(lang);
      for (const raw of texts) {
        if (typeof raw !== 'string') continue;
        const clean = raw.trim();
        if (!clean || /^[\d\s.,:%/°+-]+$/.test(clean)) continue;
        if (lang === 'en' && !NON_ENGLISH_SCRIPT_RE.test(clean)) continue;
        if (lang !== 'en' && isExemptDynamicSourceText(clean)) continue;
        const cachedHit = currentCache[raw] ?? memBundle?.[raw];
        if (!cachedHit || !isValidDynamicTranslation(raw, cachedHit, lang)) {
          return true;
        }
      }
      return false;
    },
    [lang]
  );

  const value = useMemo(
    () => ({ lang, tr, requestTranslation, prefetchLanguageBundle, hasUncachedTexts }),
    [lang, tr, requestTranslation, prefetchLanguageBundle, hasUncachedTexts]
  );

  return (
    <DynamicTranslationContext.Provider value={value}>
      {children}
    </DynamicTranslationContext.Provider>
  );
};

export function useDynamicTranslation() {
  return useContext(DynamicTranslationContext);
}

export function useTranslatedText(text?: string | null): string {
  const { lang, tr, requestTranslation } = useDynamicTranslation();

  useEffect(() => {
    if (text && (lang !== 'en' || NON_ENGLISH_SCRIPT_RE.test(text))) {
      requestTranslation([text]);
    }
  }, [lang, text, requestTranslation]);

  return tr(text);
}

export function useTranslatedTexts(texts: Array<string | null | undefined>) {
  const { lang, tr, requestTranslation } = useDynamicTranslation();
  const signature = texts.filter(Boolean).join('\u0001');

  useEffect(() => {
    if (texts.length > 0) {
      requestTranslation(texts);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang, signature, requestTranslation]);

  return tr;
}

export function useObserveTranslate(
  ref: React.RefObject<HTMLElement | null>,
  texts: Array<string | null | undefined>
) {
  const { lang, tr, requestTranslation, hasUncachedTexts } = useDynamicTranslation();
  const signature = texts.filter(Boolean).join('\u0001');

  useEffect(() => {
    if (texts.length === 0) return;
    if (!hasUncachedTexts(texts)) return;

    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      requestTranslation(texts);
      return;
    }

    let triggered = false;
    const observer = new IntersectionObserver(
      (entries) => {
        if (triggered) return;
        for (const entry of entries) {
          if (entry.isIntersecting) {
            triggered = true;
            requestTranslation(texts);
            observer.disconnect();
            break;
          }
        }
      },
      { rootMargin: '800px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang, signature, requestTranslation, hasUncachedTexts]);

  return tr;
}

export const TranslatedText: React.FC<{ text?: string | null }> = ({ text }) => {
  const translated = useTranslatedText(text);
  return <>{translated}</>;
};
