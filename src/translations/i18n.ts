import i18n, { type TFunction } from 'i18next';
import { initReactI18next } from 'react-i18next';
import enTranslation from './locales/en.json';
import {
  isRtlLanguage,
  normalizePortalLangCode,
  SUPPORTED_LANG_CODES,
  type SupportedPortalLang,
} from './languages';

const localeModules = import.meta.glob('./locales/*.json') as Record<
  string,
  () => Promise<{ default?: Record<string, unknown> } & Record<string, unknown>>
>;

const pendingLocaleLoads = new Map<SupportedPortalLang, Promise<void>>();
const beforeLanguageChangeHooks = new Set<
  (targetLang: SupportedPortalLang) => Promise<void> | void
>();
let preloadStarted = false;

export function registerBeforeLanguageChange(
  hook: (targetLang: SupportedPortalLang) => Promise<void> | void
): () => void {
  beforeLanguageChangeHooks.add(hook);
  return () => {
    beforeLanguageChangeHooks.delete(hook);
  };
}

export function readInitialLang(): SupportedPortalLang {
  try {
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem('farmer_portal_lang');
      if (saved) {
        const normalized = normalizePortalLangCode(saved);
        if (normalized !== saved) {
          localStorage.setItem('farmer_portal_lang', normalized);
        }
        return normalized;
      }
    }
  } catch {
    // Ignore storage restriction
  }
  return 'en';
}

function applyDocumentDirection(lang: SupportedPortalLang) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('farmer_portal_lang', lang);
    }
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
      document.documentElement.dir = isRtlLanguage(lang) ? 'rtl' : 'ltr';
    }
  } catch {
    // Ignore storage/document restrictions
  }
}

export async function ensureLanguageLoaded(raw?: string): Promise<SupportedPortalLang> {
  const normalized = normalizePortalLangCode(raw);
  if (normalized === 'en' || i18n.hasResourceBundle(normalized, 'translation')) {
    return normalized;
  }

  const existingLoad = pendingLocaleLoads.get(normalized);
  if (existingLoad) {
    await existingLoad;
    return normalized;
  }

  const modulePath = `./locales/${normalized}.json`;
  const loader = localeModules[modulePath];
  if (!loader) {
    return 'en';
  }

  const loadPromise = (async () => {
    try {
      const mod = await loader();
      const bundle = mod?.default ?? mod;
      if (bundle && typeof bundle === 'object') {
        i18n.addResourceBundle(normalized, 'translation', bundle, true, true);
      }
    } finally {
      pendingLocaleLoads.delete(normalized);
    }
  })();

  pendingLocaleLoads.set(normalized, loadPromise);
  await loadPromise;
  return normalized;
}

export function preloadAllLocaleBundles(): void {
  if (preloadStarted || typeof window === 'undefined') return;
  preloadStarted = true;

  const remaining = SUPPORTED_LANG_CODES.filter(
    (code) => code !== 'en' && !i18n.hasResourceBundle(code, 'translation')
  );
  if (remaining.length === 0) return;

  const loadWave = async () => {
    const WAVE_SIZE = 10;
    for (let i = 0; i < remaining.length; i += WAVE_SIZE) {
      const chunk = remaining.slice(i, i + WAVE_SIZE);
      await Promise.all(chunk.map((code) => ensureLanguageLoaded(code).catch(() => 'en')));
    }
  };

  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(() => {
      void loadWave();
    }, { timeout: 250 });
  } else {
    window.setTimeout(() => {
      void loadWave();
    }, 40);
  }
}

const initialLang = readInitialLang();

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: enTranslation },
  },
  lng: initialLang,
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
});

applyDocumentDirection(initialLang);

i18n.on('languageChanged', (rawLang) => {
  const normalized = normalizePortalLangCode(rawLang);
  applyDocumentDirection(normalized);
});

let initPromise: Promise<SupportedPortalLang> | null = null;

export function initPortalI18n(): Promise<SupportedPortalLang> {
  if (!initPromise) {
    initPromise = (async () => {
      const target = readInitialLang();
      await ensureLanguageLoaded(target);
      applyDocumentDirection(target);
      if (i18n.language !== target) {
        await i18n.changeLanguage(target);
      }
      preloadAllLocaleBundles();
      return target;
    })();
  }
  return initPromise;
}

async function runBeforeLanguageChangeHooks(targetLang: SupportedPortalLang): Promise<void> {
  if (beforeLanguageChangeHooks.size === 0) return;
  const hooksPromise = Promise.all(
    Array.from(beforeLanguageChangeHooks).map((hook) =>
      Promise.resolve(hook(targetLang)).catch(() => {})
    )
  );
  await Promise.race([
    hooksPromise,
    new Promise<void>((resolve) => setTimeout(resolve, 1800)),
  ]);
}

export async function changePortalLanguage(raw: string): Promise<SupportedPortalLang> {
  const normalized = normalizePortalLangCode(raw);
  const loaded = await ensureLanguageLoaded(normalized);
  await runBeforeLanguageChangeHooks(loaded);
  applyDocumentDirection(loaded);
  if (i18n.language !== loaded) {
    await i18n.changeLanguage(loaded);
  }
  return loaded;
}

export function getNormalizedLang(raw?: string): SupportedPortalLang {
  return normalizePortalLangCode(raw || i18n.language || 'en');
}

export function tEnum(
  tFn: TFunction,
  namespace:
    | 'states'
    | 'govLevels'
    | 'farmerCategories'
    | 'farmingTypes'
    | 'irrigationTypes'
    | 'genders'
    | 'schemeCategories'
    | 'schemeStatuses'
    | 'agriCategories',
  value?: string | null
): string {
  if (!value) return '';
  return tFn(`${namespace}.${value}`, { defaultValue: value });
}

export default i18n;
