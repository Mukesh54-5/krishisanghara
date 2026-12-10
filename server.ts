import 'dotenv/config';
import bcrypt from 'bcryptjs';
import express from 'express';
import fs from 'fs';
import http from 'http';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { and, asc, desc, eq } from 'drizzle-orm';
import type { ViteDevServer } from 'vite';
import { db } from './src/db/index.ts';
import {
  agricultureItems,
  chatConversations,
  chatMessages,
  contactMessages,
  farmerProfiles,
  recentlyViewedSchemes,
  schemes,
  users,
  verifiedAgriServices,
} from './src/db/schema.ts';
import { ensureSeeded } from './src/db/seed.ts';
import { ensureFarmerProfile, syncSupabaseAuthUser } from './src/db/users.ts';
import {
  clearAllNotificationsForUser,
  dismissNotificationForUser,
  getPublicVapidKey,
  listNotificationsForUser,
  markAllNotificationsRead,
  markNotificationRead,
  recordSchemeNotification,
  registerNotificationSseClient,
  removePushSubscription,
  savePushSubscription,
  validatePushSubscriptionInput,
} from './src/db/notifications.ts';
import {
  findSupabaseAuthUserByEmail,
  getSupabaseAdmin,
  getSupabaseConfigStatus,
  getSupabasePublicConfig,
  sendSupabasePasswordReset,
  signInSupabaseWithPassword,
  signUpSupabaseUser,
} from './src/lib/supabaseAdmin.ts';
import {
  getMimeTypeForAsset,
  readPackedAsset,
  unpackMissingAssets,
} from './src/utils/assetPack.ts';
import {
  type AuthRequest,
  clearSessionCookies,
  optionalAuth,
  requireAdmin,
  requireAuth,
  resolveAndRefreshAuth,
  setSessionCookies,
} from './src/middleware/auth.ts';
import {
  getLanguageMeta,
  getLocalizedApmc,
  getLocalizedPmKisan,
  hasTargetRegionalScript,
  hasUnwantedEnglishInRegionalText,
  hasWrongIndianScript,
  isExemptDynamicSourceText,
  isValidDynamicTranslation,
  localizePortalTermsInText,
  NON_ENGLISH_SCRIPT_RE,
  normalizePortalLangCode,
  SUPPORTED_LANG_CODES,
  type SupportedPortalLang,
} from './src/translations/languages.ts';
import {
  applyDeterministicAgriCorrections,
  getLocalizedBrandName,
  isSilenceOrHallucinationTranscript,
} from './src/utils/speechCorrection.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set('trust proxy', 1);
app.use('/api/chatbot/transcribe', express.json({ limit: '15mb' }));
app.use(express.json({ limit: '1mb' }));

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

type SupportedLang = SupportedPortalLang;

function normalizeLang(raw: unknown): SupportedLang {
  return normalizePortalLangCode(raw);
}

const PERSISTENT_DYNAMIC_CACHE_DIR = path.join(__dirname, 'data', 'dynamic-translations');
const LOCALES_DIR = path.join(__dirname, 'src', 'translations', 'locales');
const TRANSLATION_CACHE_PATH = path.join(os.tmpdir(), 'krishi-sangrah-translations-cache-v2.json');
const translationMemoryCache = Object.fromEntries(
  SUPPORTED_LANG_CODES.map((code) => [code, new Map<string, string>()])
) as Record<SupportedLang, Map<string, string>>;

interface LocaleEnumsBundle {
  states?: Record<string, string>;
  farmerCategories?: Record<string, string>;
}

const localeEnumsCache: Partial<Record<SupportedLang, LocaleEnumsBundle>> = {};

try {
  if (fs.existsSync(LOCALES_DIR)) {
    for (const code of SUPPORTED_LANG_CODES) {
      const locFile = path.join(LOCALES_DIR, `${code}.json`);
      if (fs.existsSync(locFile)) {
        try {
          const parsed = JSON.parse(fs.readFileSync(locFile, 'utf8')) as LocaleEnumsBundle;
          localeEnumsCache[code] = {
            states: parsed.states || {},
            farmerCategories: parsed.farmerCategories || {},
          };
        } catch {
          // Ignore malformed locale file
        }
      }
    }
  }
} catch {
  // Ignore locale directory read failure
}

function loadCacheEntriesIntoMemory(
  code: SupportedLang,
  entriesObj: Record<string, unknown> | undefined
) {
  if (!entriesObj || typeof entriesObj !== 'object') return;
  for (const [k, v] of Object.entries(entriesObj)) {
    if (typeof v !== 'string' || !v.trim()) continue;
    const normalized = code === 'en' ? v : localizePortalTermsInText(v, code);
    if (!isValidDynamicTranslation(k, normalized, code)) continue;
    translationMemoryCache[code].set(k, normalized);
  }
}

try {
  if (fs.existsSync(PERSISTENT_DYNAMIC_CACHE_DIR)) {
    for (const code of SUPPORTED_LANG_CODES) {
      if (code === 'en') continue;
      const langFile = path.join(PERSISTENT_DYNAMIC_CACHE_DIR, `${code}.json`);
      if (fs.existsSync(langFile)) {
        try {
          const parsed = JSON.parse(fs.readFileSync(langFile, 'utf8')) as Record<string, unknown>;
          loadCacheEntriesIntoMemory(code, parsed);
        } catch {
          // Ignore malformed language cache file
        }
      }
    }
  }
} catch {
  // Ignore directory read failure
}

try {
  if (fs.existsSync(TRANSLATION_CACHE_PATH)) {
    const rawCache = JSON.parse(fs.readFileSync(TRANSLATION_CACHE_PATH, 'utf8')) as Record<
      string,
      Record<string, unknown> | undefined
    >;
    for (const code of SUPPORTED_LANG_CODES) {
      loadCacheEntriesIntoMemory(code, rawCache[code]);
    }
  }
} catch {
  // Ignore corrupted cache file
}

let flushTimer: ReturnType<typeof setTimeout> | null = null;
function scheduleTranslationCacheFlush() {
  if (flushTimer) return;
  flushTimer = setTimeout(() => {
    flushTimer = null;
    try {
      const payload: Record<string, Record<string, string>> = {};
      for (const code of SUPPORTED_LANG_CODES) {
        if (translationMemoryCache[code].size > 0) {
          payload[code] = Object.fromEntries(translationMemoryCache[code].entries());
        }
      }
      fs.writeFileSync(TRANSLATION_CACHE_PATH, JSON.stringify(payload), 'utf8');
    } catch {
      // Ignore disk write failure on read-only FS
    }
  }, 1500);
}

const STATE_NAMES_I18N: Record<string, { hi: string; kn: string }> = {
  'All India': { hi: 'पूरा भारत', kn: 'ಅಖಿಲ ಭಾರತ' },
  'Andhra Pradesh': { hi: 'आंध्र प्रदेश', kn: 'ಆಂಧ್ರ ಪ್ರದೇಶ' },
  'Arunachal Pradesh': { hi: 'अरुणाचल प्रदेश', kn: 'ಅರುಣಾಚಲ ಪ್ರದೇಶ' },
  Assam: { hi: 'असम', kn: 'ಅಸ್ಸಾಂ' },
  Bihar: { hi: 'बिहार', kn: 'ಬಿಹಾರ' },
  Chhattisgarh: { hi: 'छत्तीसगढ़', kn: 'ಛತ್ತೀಸ್‌ಗಢ' },
  Goa: { hi: 'गोवा', kn: 'ಗೋವಾ' },
  Gujarat: { hi: 'गुजरात', kn: 'ಗುಜರಾತ್' },
  Haryana: { hi: 'हरियाणा', kn: 'ಹರಿಯಾಣ' },
  'Himachal Pradesh': { hi: 'हिमाचल प्रदेश', kn: 'ಹಿಮಾಚಲ ಪ್ರದೇಶ' },
  Jharkhand: { hi: 'झारखंड', kn: 'ಜಾರ್ಖಂಡ್' },
  Karnataka: { hi: 'कर्नाटक', kn: 'ಕರ್ನಾಟಕ' },
  Kerala: { hi: 'केरल', kn: 'ಕೇರಳ' },
  'Madhya Pradesh': { hi: 'मध्य प्रदेश', kn: 'ಮಧ್ಯ ಪ್ರದೇಶ' },
  Maharashtra: { hi: 'महाराष्ट्र', kn: 'ಮಹಾರಾಷ್ಟ್ರ' },
  Manipur: { hi: 'मणिपुर', kn: 'ಮಣಿಪುರ' },
  Meghalaya: { hi: 'मेघालय', kn: 'ಮೇಘಾಲಯ' },
  Mizoram: { hi: 'मिज़ोरम', kn: 'ಮಿಜೋರಾಂ' },
  Nagaland: { hi: 'नागालैंड', kn: 'ನಾಗಾಲ್ಯಾಂಡ್' },
  Odisha: { hi: 'ओडिशा', kn: 'ಒಡಿಶಾ' },
  Punjab: { hi: 'पंजाब', kn: 'ಪಂಜಾಬ್' },
  Rajasthan: { hi: 'राजस्थान', kn: 'ರಾಜಸ್ಥಾನ' },
  Sikkim: { hi: 'सिक्किम', kn: 'ಸಿಕ್ಕಿಂ' },
  'Tamil Nadu': { hi: 'तमिलनाडु', kn: 'ತಮಿಳುನಾಡು' },
  Telangana: { hi: 'तेलंगाना', kn: 'ತೆಲಂಗಾಣ' },
  Tripura: { hi: 'त्रिपुरा', kn: 'ತ್ರಿಪುರಾ' },
  'Uttar Pradesh': { hi: 'उत्तर प्रदेश', kn: 'ಉತ್ತರ ಪ್ರದೇಶ' },
  Uttarakhand: { hi: 'उत्तराखंड', kn: 'ಉತ್ತರಾಖಂಡ್' },
  'West Bengal': { hi: 'पश्चिम बंगाल', kn: 'ಪಶ್ಚಿಮ ಬಂಗಾಳ' },
};

const FARMER_CATEGORY_I18N: Record<string, { hi: string; kn: string }> = {
  'Marginal (< 1 ha)': { hi: 'सीमांत (< 1 हेक्टेयर)', kn: 'ಅತಿ ಸಣ್ಣ (< 1 ಹೆಕ್ಟೇರ್)' },
  'Small (1-2 ha)': { hi: 'लघु (1-2 हेक्टेयर)', kn: 'ಸಣ್ಣ (1-2 ಹೆಕ್ಟೇರ್)' },
  'Semi-Medium (2-4 ha)': { hi: 'अर्ध-मध्यम (2-4 हेक्टेयर)', kn: 'ಅರೆ-ಮಧ್ಯಮ (2-4 ಹೆಕ್ಟೇರ್)' },
  'Medium (4-10 ha)': { hi: 'मध्यम (4-10 हेक्टेयर)', kn: 'ಮಧ್ಯಮ (4-10 ಹೆಕ್ಟೇರ್)' },
  'Large (> 10 ha)': { hi: 'बड़े (> 10 हेक्टेयर)', kn: 'ದೊಡ್ಡ (> 10 ಹೆಕ್ಟೇರ್)' },
  'Landless / Tenant': { hi: 'भूमिहीन / बटाईदार', kn: 'ಭೂರಹಿತ / ಗೇಣಿದಾರ' },
};

function localizeStateName(name: string, lang: SupportedLang): string {
  const fromLocale = localeEnumsCache[lang]?.states?.[name];
  if (fromLocale) return fromLocale;
  if (lang === 'hi' || lang === 'kn') return STATE_NAMES_I18N[name]?.[lang] ?? name;
  return translationMemoryCache[lang].get(name) || name;
}

function localizeFarmerCategory(cat: string, lang: SupportedLang): string {
  const fromLocale = localeEnumsCache[lang]?.farmerCategories?.[cat];
  if (fromLocale) return fromLocale;
  if (lang === 'hi' || lang === 'kn') return FARMER_CATEGORY_I18N[cat]?.[lang] ?? cat;
  return translationMemoryCache[lang].get(cat) || cat;
}

function trServerTemplate(
  lang: SupportedLang,
  enTemplate: string,
  vars?: Record<string, string | number>,
  hiOverride?: string,
  knOverride?: string
): string {
  let base: string;
  if (lang === 'en') {
    base = enTemplate;
  } else {
    const cached = translationMemoryCache[lang].get(enTemplate);
    if (cached && !hasWrongIndianScript(cached, lang)) {
      base = cached;
    } else if (lang === 'hi' && hiOverride) {
      base = hiOverride;
    } else if (lang === 'kn' && knOverride) {
      base = knOverride;
    } else {
      base = enTemplate;
    }
  }
  if (!vars) return base;
  return base.replace(/\{\{(\w+)\}\}/g, (_m, k: string) =>
    vars[k] !== undefined ? String(vars[k]) : `{{${k}}}`
  );
}

// Helper for evaluating eligibility of a profile against a scheme
function evaluateSchemeEligibility(
  scheme: typeof schemes.$inferSelect,
  profile: {
    state?: string | null;
    farmerCategory?: string | null;
    landHoldingAcres?: string | null;
    mainCrop?: string | null;
    farmingType?: string | null;
  },
  lang: SupportedLang = 'en'
) {
  const rules = scheme.eligibilityRules;
  const missingFields: string[] = [];
  const reasons: string[] = [];
  let matchesAll = true;

  if (!profile.state?.trim()) {
    missingFields.push(trServerTemplate(lang, 'State', undefined, 'राज्य', 'ರಾಜ್ಯ'));
  }
  if (!profile.farmerCategory?.trim()) {
    missingFields.push(
      trServerTemplate(lang, 'Farmer Category', undefined, 'किसान श्रेणी', 'ರೈತ ವರ್ಗ')
    );
  }

  const landValue =
    profile.landHoldingAcres !== undefined &&
    profile.landHoldingAcres !== null &&
    profile.landHoldingAcres !== ''
      ? Number(profile.landHoldingAcres)
      : NaN;

  if (rules.minLandAcres !== undefined && Number.isNaN(landValue)) {
    missingFields.push(
      trServerTemplate(
        lang,
        'Land Holding (in acres)',
        undefined,
        'कृषि भूमि (एकड़ में)',
        'ಸಾಗುವಳಿ ಭೂಮಿ (ಎಕರೆಗಳಲ್ಲಿ)'
      )
    );
  }

  // State match
  if (rules.states && rules.states.length > 0 && !rules.states.includes('All India')) {
    if (profile.state?.trim()) {
      const stateMatch = rules.states.some(
        (s) => s.toLowerCase() === profile.state!.trim().toLowerCase()
      );
      const locProfileState = localizeStateName(profile.state, lang);
      const locRuleStates = rules.states.map((s) => localizeStateName(s, lang)).join(', ');
      if (stateMatch) {
        reasons.push(
          trServerTemplate(
            lang,
            'State matches eligible region ({{state}}).',
            { state: locProfileState },
            `राज्य पात्र क्षेत्र (${locProfileState}) से मेल खाता है।`,
            `ರಾಜ್ಯವು ಅರ್ಹ ಪ್ರದೇಶಕ್ಕೆ (${locProfileState}) ಹೊಂದಿಕೆಯಾಗುತ್ತದೆ.`
          )
        );
      } else {
        matchesAll = false;
        reasons.push(
          trServerTemplate(
            lang,
            'This scheme is applicable to {{allowedStates}}, while your profile state is {{profileState}}.',
            { allowedStates: locRuleStates, profileState: locProfileState },
            `यह योजना ${locRuleStates} के लिए लागू है, जबकि आपकी प्रोफ़ाइल का राज्य ${locProfileState} है।`,
            `ಈ ಯೋಜನೆಯು ${locRuleStates} ಗೆ ಅನ್ವಯಿಸುತ್ತದೆ, ಆದರೆ ನಿಮ್ಮ ಪ್ರೊಫೈಲ್ ರಾಜ್ಯ ${locProfileState} ಆಗಿದೆ.`
          )
        );
      }
    }
  } else {
    reasons.push(
      trServerTemplate(
        lang,
        'Available across All India (Central Government coverage).',
        undefined,
        'पूरे भारत में उपलब्ध (केंद्र सरकार कवरेज)।',
        'ಭಾರತದಾದ್ಯಂತ ಲಭ್ಯವಿದೆ (ಕೇಂದ್ರ ಸರ್ಕಾರದ ವ್ಯಾಪ್ತಿ).'
      )
    );
  }

  // Farmer category match
  if (
    rules.farmerCategories &&
    rules.farmerCategories.length > 0 &&
    profile.farmerCategory?.trim()
  ) {
    const catMatch = rules.farmerCategories.some(
      (c) => c.toLowerCase() === profile.farmerCategory!.trim().toLowerCase()
    );
    const locCat = localizeFarmerCategory(profile.farmerCategory, lang);
    const locAllowedCats = rules.farmerCategories
      .map((c) => localizeFarmerCategory(c, lang))
      .join(', ');
    if (catMatch) {
      reasons.push(
        trServerTemplate(
          lang,
          'Farmer category ({{category}}) falls within covered groups.',
          { category: locCat },
          `किसान श्रेणी (${locCat}) पात्र समूहों में शामिल है।`,
          `ರೈತ ವರ್ಗ (${locCat}) ಅರ್ಹ ಗುಂಪುಗಳಲ್ಲಿ ಒಳಗೊಂಡಿದೆ.`
        )
      );
    } else {
      matchesAll = false;
      reasons.push(
        trServerTemplate(
          lang,
          'Farmer category ({{category}}) is outside the primary listed categories ({{allowedCategories}}).',
          { category: locCat, allowedCategories: locAllowedCats },
          `किसान श्रेणी (${locCat}) सूचीबद्ध श्रेणियों (${locAllowedCats}) से बाहर है।`,
          `ರೈತ ವರ್ಗ (${locCat}) ಪಟ್ಟಿ ಮಾಡಲಾದ ವರ್ಗಗಳಿಂದ (${locAllowedCats}) ಹೊರಗಿದೆ.`
        )
      );
    }
  }

  // Land holding check
  if (!Number.isNaN(landValue)) {
    if (rules.minLandAcres !== undefined && landValue < rules.minLandAcres) {
      matchesAll = false;
      reasons.push(
        trServerTemplate(
          lang,
          'Listed landholding criterion requires cultivable land (at least {{minAcres}} acres); entered value is {{acres}} acres.',
          { minAcres: rules.minLandAcres, acres: landValue },
          `सूचीबद्ध भूमि मानदंड के लिए कम से कम ${rules.minLandAcres} एकड़ कृषि भूमि आवश्यक है; दर्ज मान ${landValue} एकड़ है।`,
          `ಪಟ್ಟಿ ಮಾಡಲಾದ ಭೂಮಿ ಮಾನದಂಡಕ್ಕೆ ಕನಿಷ್ಠ ${rules.minLandAcres} ಎಕರೆ ಸಾಗುವಳಿ ಭೂಮಿ ಅಗತ್ಯವಿದೆ; ನಮೂದಿಸಿದ ಮೌಲ್ಯ ${landValue} ಎಕರೆ.`
        )
      );
    } else if (rules.maxLandAcres !== undefined && landValue > rules.maxLandAcres) {
      matchesAll = false;
      reasons.push(
        trServerTemplate(
          lang,
          'Maximum listed landholding limit is {{maxAcres}} acres; entered value is {{acres}} acres.',
          { maxAcres: rules.maxLandAcres, acres: landValue },
          `अधिकतम सूचीबद्ध भूमि सीमा ${rules.maxLandAcres} एकड़ है; दर्ज मान ${landValue} एकड़ है।`,
          `ಗರಿಷ್ಠ ಪಟ್ಟಿ ಮಾಡಲಾದ ಭೂಮಿ ಮಿತಿ ${rules.maxLandAcres} ಎಕರೆ; ನಮೂದಿಸಿದ ಮೌಲ್ಯ ${landValue} ಎಕರೆ.`
        )
      );
    } else if (rules.minLandAcres !== undefined || rules.maxLandAcres !== undefined) {
      reasons.push(
        trServerTemplate(
          lang,
          'Entered landholding ({{acres}} acres) fits the listed land criteria.',
          { acres: landValue },
          `दर्ज की गई भूमि (${landValue} एकड़) सूचीबद्ध भूमि मानदंडों के अनुरूप है।`,
          `ನಮೂದಿಸಿದ ಭೂಮಿ (${landValue} ಎಕರೆ) ಪಟ್ಟಿ ಮಾಡಲಾದ ಭೂಮಿ ಮಾನದಂಡಗಳಿಗೆ ಸರಿಹೊಂದುತ್ತದೆ.`
        )
      );
    }
  }

  let status: 'eligible' | 'not_eligible' | 'more_info';
  let headline: string;

  if (!matchesAll) {
    status = 'not_eligible';
    headline = trServerTemplate(
      lang,
      'You may not meet the listed criteria.',
      undefined,
      'आप सूचीबद्ध मानदंडों को पूरा नहीं कर सकते हैं।',
      'ನೀವು ಪಟ್ಟಿ ಮಾಡಲಾದ ಮಾನದಂಡಗಳನ್ನು ಪೂರೈಸದಿರಬಹುದು.'
    );
  } else if (missingFields.length > 0) {
    status = 'more_info';
    headline = trServerTemplate(
      lang,
      'More information is required.',
      undefined,
      'अधिक जानकारी आवश्यक है।',
      'ಹೆಚ್ಚಿನ ಮಾಹಿತಿ ಅಗತ್ಯವಿದೆ.'
    );
  } else {
    status = 'eligible';
    headline = trServerTemplate(
      lang,
      'You may be eligible.',
      undefined,
      'आप पात्र हो सकते हैं।',
      'ನೀವು ಅರ್ಹರಾಗಿರಬಹುದು.'
    );
  }

  return {
    schemeId: scheme.id,
    slug: scheme.slug,
    schemeName: scheme.name,
    shortName: scheme.shortName,
    officialUrl: scheme.officialUrl,
    applicationPortalAvailable: rules?.applicationPortalAvailable !== false,
    status,
    headline,
    reasons,
    missingFields,
    notes: rules.notes || [],
  };
}

function getRequestOrigin(req: express.Request): string {
  const protoHeader = req.headers['x-forwarded-proto'];
  const proto =
    typeof protoHeader === 'string' && protoHeader.trim()
      ? protoHeader.split(',')[0].trim()
      : req.protocol || 'http';
  const forwardedHostHeader = req.headers['x-forwarded-host'];
  const forwardedHost =
    typeof forwardedHostHeader === 'string' && forwardedHostHeader.trim()
      ? forwardedHostHeader.split(',')[0].trim()
      : '';
  const host = forwardedHost || req.get('host') || `localhost:${process.env.PORT || 3000}`;
  return `${proto}://${host}`;
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    supabase: getSupabaseConfigStatus(),
  });
});

// Public Supabase browser config (never returns service role key)
app.get('/api/auth/config', (_req, res) => {
  res.json(getSupabasePublicConfig());
});

// Auth: Register with Email/Mobile/Password via Supabase Auth
app.post('/api/register', async (req, res) => {
  try {
    await ensureSeeded().catch((seedErr) => {
      console.warn('Background seed skipped during registration:', seedErr);
    });
    const { fullName, email, mobileNumber, password, confirmPassword } = req.body ?? {};

    if (!fullName || typeof fullName !== 'string' || fullName.trim().length < 2) {
      return res.status(400).json({ error: 'Please enter a valid full name.' });
    }
    if (!email || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    const trimmedMobile = typeof mobileNumber === 'string' ? mobileNumber.trim() : '';
    const mobileDigits = trimmedMobile.replace(/\D/g, '');
    if (
      !trimmedMobile ||
      !/^[0-9+\-\s()]{10,18}$/.test(trimmedMobile) ||
      mobileDigits.length < 10 ||
      mobileDigits.length > 15
    ) {
      return res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
    }
    if (!password || typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }
    if (password !== confirmPassword) {
      return res.status(400).json({ error: 'Password and Confirm Password do not match.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await db
      .select()
      .from(users)
      .where(eq(users.email, normalizedEmail))
      .limit(1);

    if (existing.length > 0) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const sbSignUp = await signUpSupabaseUser({
      email: normalizedEmail,
      password,
      fullName: fullName.trim(),
      mobileNumber: trimmedMobile,
    });

    if (!sbSignUp.ok || !sbSignUp.user) {
      const msg = (sbSignUp.errorMessage || '').toLowerCase();
      if (
        sbSignUp.errorCode === 'user_already_exists' ||
        msg.includes('already registered') ||
        msg.includes('already exists')
      ) {
        return res.status(409).json({ error: 'An account with this email already exists.' });
      }
      return res.status(sbSignUp.status >= 400 && sbSignUp.status < 600 ? sbSignUp.status : 400).json({
        error: sbSignUp.errorMessage || 'Registration failed.',
      });
    }

    const createdUser = await syncSupabaseAuthUser({
      uid: sbSignUp.user.id,
      email: normalizedEmail,
      fullName: fullName.trim(),
      mobileNumber: trimmedMobile,
    });
    const createdProfile = await ensureFarmerProfile(createdUser.id, createdUser.fullName);

    if (sbSignUp.session?.accessToken) {
      setSessionCookies(
        req,
        res,
        sbSignUp.session.accessToken,
        sbSignUp.session.refreshToken
      );
    }

    res.status(201).json({
      token: sbSignUp.session?.accessToken ?? null,
      refreshToken: sbSignUp.session?.refreshToken ?? null,
      message: 'Registration Successful! Your farmer account has been created.',
      user: {
        id: createdUser.id,
        uid: createdUser.uid,
        email: createdUser.email,
        fullName: createdUser.fullName,
        mobileNumber: createdUser.mobileNumber,
        role: createdUser.role,
      },
      profile: createdProfile,
    });
  } catch (error) {
    console.error('Register error:', error);
    const rawMsg = error instanceof Error ? error.message : String(error || '');
    const lower = rawMsg.toLowerCase();
    if (lower.includes('duplicate key') || lower.includes('unique constraint') || lower.includes('23505')) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }
    res.status(500).json({
      error: rawMsg || 'Registration failed due to a server error.',
    });
  }
});

// Auth: Login with Email & Password via Supabase Auth (with transparent legacy bcrypt migration)
app.post('/api/login', async (req, res) => {
  try {
    await ensureSeeded().catch((seedErr) => {
      console.warn('Background seed skipped during login:', seedErr);
    });
    const { email, password } = req.body ?? {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const rawPassword = String(password);

    let authResult = await signInSupabaseWithPassword(normalizedEmail, rawPassword);

    // If an older account in Supabase Auth was still awaiting email confirmation, confirm it automatically
    // so users can sign in directly with email and password without email verification.
    if (
      !authResult.ok &&
      (authResult.errorCode === 'email_not_confirmed' ||
        (authResult.errorMessage || '').toLowerCase().includes('email not confirmed'))
    ) {
      const admin = getSupabaseAdmin();
      if (admin) {
        const sbUser = await findSupabaseAuthUserByEmail(normalizedEmail);
        if (sbUser) {
          await admin.auth.admin.updateUserById(sbUser.id, { email_confirm: true });
          authResult = await signInSupabaseWithPassword(normalizedEmail, rawPassword);
        }
      }
    }

    // Transparently migrate existing bcrypt accounts in public.users into Supabase Auth on valid password
    if (!authResult.ok) {
      const found = await db
        .select()
        .from(users)
        .where(eq(users.email, normalizedEmail))
        .limit(1);

      if (found.length > 0 && found[0].passwordHash) {
        const legacyValid = await bcrypt.compare(rawPassword, found[0].passwordHash);
        if (legacyValid) {
          const admin = getSupabaseAdmin();
          if (admin) {
            let sbUser = await findSupabaseAuthUserByEmail(normalizedEmail);
            if (!sbUser) {
              const { data: createdData } = await admin.auth.admin.createUser({
                email: normalizedEmail,
                password: rawPassword,
                email_confirm: true,
                user_metadata: {
                  full_name: found[0].fullName,
                  mobile_number: found[0].mobileNumber || undefined,
                },
              });
              sbUser = createdData?.user ?? null;
            } else {
              const { data: updatedData } = await admin.auth.admin.updateUserById(sbUser.id, {
                password: rawPassword,
                email_confirm: true,
              });
              sbUser = updatedData?.user ?? sbUser;
            }

            if (sbUser) {
              await db
                .update(users)
                .set({ uid: sbUser.id })
                .where(eq(users.id, found[0].id));
              authResult = await signInSupabaseWithPassword(normalizedEmail, rawPassword);
            }
          }
        }
      } else if (found.length > 0 && !found[0].passwordHash && authResult.status === 400) {
        return res.status(401).json({
          error:
            'Invalid email or password. If you registered with Google, please use Continue with Google.',
        });
      }
    }

    if (!authResult.ok || !authResult.session || !authResult.user) {
      if (authResult.status === 429) {
        return res.status(429).json({
          error: 'Too many login attempts. Please wait a moment and try again.',
        });
      }
      if (authResult.status >= 500) {
        return res.status(authResult.status).json({
          error: authResult.errorMessage || 'Authentication service temporarily unavailable.',
        });
      }
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const metadata = (authResult.user.user_metadata || {}) as Record<string, unknown>;
    const userRecord = await syncSupabaseAuthUser({
      uid: authResult.user.id,
      email: normalizedEmail,
      fullName:
        typeof metadata.full_name === 'string'
          ? metadata.full_name
          : typeof metadata.name === 'string'
          ? metadata.name
          : undefined,
      mobileNumber:
        typeof metadata.mobile_number === 'string' ? metadata.mobile_number : undefined,
    });
    const profile = await ensureFarmerProfile(userRecord.id, userRecord.fullName);

    setSessionCookies(
      req,
      res,
      authResult.session.accessToken,
      authResult.session.refreshToken
    );

    res.json({
      token: authResult.session.accessToken,
      refreshToken: authResult.session.refreshToken,
      user: {
        id: userRecord.id,
        uid: userRecord.uid,
        email: userRecord.email,
        fullName: userRecord.fullName,
        mobileNumber: userRecord.mobileNumber,
        role: userRecord.role,
      },
      profile,
    });
  } catch (error) {
    console.error('Login error:', error);
    const rawMsg = error instanceof Error ? error.message : String(error || '');
    res.status(500).json({
      error: rawMsg || 'Login failed due to a server error.',
    });
  }
});

// Auth: Forgot password via Supabase Auth recovery email
app.post('/api/forgot-password', async (req, res) => {
  try {
    await ensureSeeded().catch(() => {});
    const { email } = req.body ?? {};
    if (!email || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Please provide your registered email address.' });
    }
    const normalizedEmail = email.trim().toLowerCase();
    const redirectTo = `${getRequestOrigin(req)}/auth/callback?type=recovery`;
    const result = await sendSupabasePasswordReset(normalizedEmail, redirectTo);
    if (!result.ok && result.errorMessage?.toLowerCase().includes('rate limit')) {
      return res.status(429).json({
        error: 'Too many password reset requests. Please wait a moment and try again.',
      });
    }
    res.json({
      message:
        'If an account matches that email address, a password reset link has been sent to your inbox. For Google Sign-In accounts, you can also sign in directly with Google.',
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ error: 'Unable to process password reset request right now.' });
  }
});

// Auth: Restore / refresh session from HttpOnly cookies or Bearer JWT
app.get('/api/auth/session', async (req, res) => {
  try {
    await ensureSeeded().catch(() => {});
    const resolved = await resolveAndRefreshAuth(req, res);
    if (!resolved) {
      return res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    }
    const profile = await ensureFarmerProfile(resolved.dbUser.id, resolved.dbUser.fullName);
    res.json({
      token: resolved.accessToken,
      refreshToken: resolved.refreshToken ?? null,
      user: resolved.dbUser,
      profile,
    });
  } catch (error) {
    console.error('Session restore error:', error);
    res.status(500).json({ error: 'Failed to restore session.' });
  }
});

// Auth: Logout
app.post('/api/logout', (req, res) => {
  clearSessionCookies(req, res);
  res.json({ ok: true });
});

// Auth: Sync verified Supabase Auth user (Google OAuth / email link) with PostgreSQL & HttpOnly cookies
app.post('/api/auth/sync', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded().catch(() => {});
    const dbUser = req.dbUser!;
    const refreshToken =
      typeof req.body?.refreshToken === 'string' ? req.body.refreshToken : undefined;

    if (req.accessToken) {
      setSessionCookies(req, res, req.accessToken, refreshToken);
    }

    const profile = await ensureFarmerProfile(dbUser.id, dbUser.fullName);
    res.json({ user: dbUser, profile });
  } catch (error) {
    console.error('Supabase sync error:', error);
    res.status(500).json({ error: 'Failed to synchronize account profile.' });
  }
});

// Farmer Profile GET & PUT
app.get('/api/profile', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const dbUser = req.dbUser!;
    const profiles = await db
      .select()
      .from(farmerProfiles)
      .where(eq(farmerProfiles.userId, dbUser.id))
      .limit(1);

    res.json({
      user: dbUser,
      profile: profiles[0] ?? null,
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ error: 'Failed to load farmer profile.' });
  }
});

app.put('/api/profile', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const dbUser = req.dbUser!;
    const {
      fullName,
      age,
      gender,
      state,
      district,
      village,
      farmerCategory,
      landHoldingAcres,
      mainCrop,
      irrigationAvailability,
      farmingType,
      mobileNumber,
    } = req.body ?? {};

    if (!fullName || typeof fullName !== 'string' || fullName.trim().length < 2) {
      return res.status(400).json({ error: 'Full Name is required.' });
    }

    const parsedAge =
      age !== undefined && age !== null && age !== '' ? Number(age) : null;
    if (parsedAge !== null && (Number.isNaN(parsedAge) || parsedAge < 18 || parsedAge > 110)) {
      return res.status(400).json({ error: 'Age must be between 18 and 110.' });
    }

    await db
      .update(users)
      .set({
        fullName: fullName.trim(),
        ...(mobileNumber ? { mobileNumber: String(mobileNumber).trim() } : {}),
      })
      .where(eq(users.id, dbUser.id));

    const existing = await db
      .select()
      .from(farmerProfiles)
      .where(eq(farmerProfiles.userId, dbUser.id))
      .limit(1);

    const payload = {
      fullName: fullName.trim(),
      age: parsedAge,
      gender: gender ? String(gender).trim() : null,
      state: state ? String(state).trim() : null,
      district: district ? String(district).trim() : null,
      village: village ? String(village).trim() : null,
      farmerCategory: farmerCategory ? String(farmerCategory).trim() : null,
      landHoldingAcres:
        landHoldingAcres !== undefined && landHoldingAcres !== null && landHoldingAcres !== ''
          ? String(landHoldingAcres).trim()
          : null,
      mainCrop: mainCrop ? String(mainCrop).trim() : null,
      irrigationAvailability: irrigationAvailability
        ? String(irrigationAvailability).trim()
        : null,
      farmingType: farmingType ? String(farmingType).trim() : null,
      updatedAt: new Date(),
    };

    const hasExistingProfileData =
      existing.length > 0 &&
      Boolean(
        existing[0].age !== null ||
          existing[0].gender ||
          existing[0].state ||
          existing[0].district ||
          existing[0].village ||
          existing[0].farmerCategory ||
          existing[0].landHoldingAcres ||
          existing[0].mainCrop ||
          existing[0].irrigationAvailability ||
          existing[0].farmingType
      );

    let updatedProfile;
    if (existing.length > 0) {
      const [row] = await db
        .update(farmerProfiles)
        .set(payload)
        .where(eq(farmerProfiles.userId, dbUser.id))
        .returning();
      updatedProfile = row;
    } else {
      const [row] = await db
        .insert(farmerProfiles)
        .values({ userId: dbUser.id, ...payload })
        .returning();
      updatedProfile = row;
    }

    res.json({
      profile: updatedProfile,
      status: hasExistingProfileData ? 'updated' : 'created',
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Failed to save farmer profile.' });
  }
});

// Farmer Dashboard summary
app.get('/api/dashboard', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const lang = normalizeLang(req.query.lang);
    const dbUser = req.dbUser!;
    const [profile] = await db
      .select()
      .from(farmerProfiles)
      .where(eq(farmerProfiles.userId, dbUser.id))
      .limit(1);

    const recentRows = await db
      .select({
        viewedAt: recentlyViewedSchemes.viewedAt,
        scheme: schemes,
      })
      .from(recentlyViewedSchemes)
      .innerJoin(schemes, eq(recentlyViewedSchemes.schemeId, schemes.id))
      .where(eq(recentlyViewedSchemes.userId, dbUser.id))
      .orderBy(desc(recentlyViewedSchemes.viewedAt))
      .limit(6);

    // Deduplicate recently viewed by scheme id
    const seen = new Set<number>();
    const recentlyViewed = recentRows
      .filter((r) => {
        if (seen.has(r.scheme.id)) return false;
        seen.add(r.scheme.id);
        return true;
      })
      .map((r) => r.scheme);

    const allSchemes = await db.select().from(schemes);
    const recommendations = buildRecommendations(allSchemes, profile ?? null, lang);
    if (lang !== 'en') {
      const uniqueReasons = Array.from(new Set(recommendations.flatMap((r) => r.reasons))).filter(
        (s) => hasWrongIndianScript(s, lang) || !hasTargetRegionalScript(s, lang)
      );
      if (uniqueReasons.length > 0) {
        const trMap = await translateBatchServerSafe(lang, uniqueReasons);
        for (const rec of recommendations) {
          rec.reasons = rec.reasons.map((r) => trMap[r] || r);
        }
      }
    }

    res.json({
      user: dbUser,
      profile: profile ?? null,
      recentlyViewed,
      recommendations,
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ error: 'Failed to load dashboard data.' });
  }
});

// Helper for recommendations
function buildRecommendations(
  allSchemes: (typeof schemes.$inferSelect)[],
  profile: typeof farmerProfiles.$inferSelect | null,
  lang: SupportedLang = 'en'
) {
  return allSchemes
    .map((scheme) => {
      const reasons: string[] = [];
      let score = 0;

      if (!profile) {
        if (scheme.isPopular) {
          score += 2;
          reasons.push(
            trServerTemplate(
              lang,
              'Widely adopted foundational agricultural support scheme.',
              undefined,
              'व्यापक रूप से अपनाई गई आधारभूत कृषि सहायता योजना।',
              'ವ್ಯಾಪಕವಾಗಿ ಅಳವಡಿಸಿಕೊಂಡಿರುವ ಮೂಲಭೂತ ಕೃಷಿ ಬೆಂಬಲ ಯೋಜನೆ.'
            )
          );
        }
        return { scheme, score, reasons };
      }

      const state = profile.state?.trim() || '';
      const category = profile.farmerCategory?.trim() || '';
      const crop = profile.mainCrop?.trim().toLowerCase() || '';
      const irrigation = profile.irrigationAvailability?.trim().toLowerCase() || '';
      const farmingType = profile.farmingType?.trim().toLowerCase() || '';
      const landAcres = profile.landHoldingAcres ? Number(profile.landHoldingAcres) : NaN;

      // State & Central Government availability
      if (scheme.governmentLevel === 'State') {
        if (!state) {
          return { scheme, score: 0, reasons };
        }
        if (scheme.stateName.toLowerCase() !== state.toLowerCase()) {
          return { scheme, score: 0, reasons };
        }
        score += 5;
        const locState = localizeStateName(scheme.stateName, lang);
        reasons.push(
          trServerTemplate(
            lang,
            'Dedicated State Government agricultural scheme for {{state}}.',
            { state: locState },
            `${locState} के लिए समर्पित राज्य सरकार की कृषि योजना।`,
            `${locState} ರಾಜ್ಯಕ್ಕೆ ಮೀಸಲಾದ ರಾಜ್ಯ ಸರ್ಕಾರದ ಕೃಷಿ ಯೋಜನೆ.`
          )
        );
      } else {
        score += 2;
        reasons.push(
          trServerTemplate(
            lang,
            'Available across India under Central Government agricultural guidelines.',
            undefined,
            'केंद्र सरकार के कृषि दिशानिर्देशों के तहत पूरे भारत में उपलब्ध।',
            'ಕೇಂದ್ರ ಸರ್ಕಾರದ ಕೃಷಿ ಮಾರ್ಗಸೂಚಿಗಳ ಅಡಿಯಲ್ಲಿ ಭಾರತದಾದ್ಯಂತ ಲಭ್ಯವಿದೆ.'
          )
        );
      }

      // Farmer category relevance
      if (category && scheme.targetCategories.includes(category)) {
        score += 3;
        const locCat = localizeFarmerCategory(category, lang);
        reasons.push(
          trServerTemplate(
            lang,
            'Prioritizes {{category}} farmers.',
            { category: locCat },
            `${locCat} किसानों को प्राथमिकता देती है।`,
            `${locCat} ರೈತರಿಗೆ ಆದ್ಯತೆ ನೀಡುತ್ತದೆ.`
          )
        );
      }

      // Land holding relevance
      if (!Number.isNaN(landAcres)) {
        if (landAcres > 0 && scheme.slug === 'pm-kisan') {
          score += 3;
          reasons.push(
            trServerTemplate(
              lang,
              'Cultivable landholding ({{acres}} acres) aligns with landholder income support.',
              { acres: landAcres },
              `कृषि भूमि (${landAcres} एकड़) भू-स्वामी आय सहायता के अनुरूप है।`,
              `ಸಾಗುವಳಿ ಭೂಮಿ (${landAcres} ಎಕರೆ) ಭೂಮಾಲೀಕರ ಆದಾಯ ಬೆಂಬಲಕ್ಕೆ ಹೊಂದಿಕೆಯಾಗುತ್ತದೆ.`
            )
          );
        }
        if (landAcres <= 5 && scheme.slug === 'kcc') {
          score += 2;
          reasons.push(
            trServerTemplate(
              lang,
              'Designed to lower input and equipment costs for small & marginal holdings.',
              undefined,
              'लघु एवं सीमांत जोत के लिए इनपुट और उपकरण लागत कम करने हेतु उपयुक्त।',
              'ಸಣ್ಣ ಮತ್ತು ಅತಿ ಸಣ್ಣ ಹಿಡುವಳಿಗಳಿಗೆ ಇನ್‌ಪುಟ್ ಮತ್ತು ಉಪಕರಣ ವೆಚ್ಚ ಕಡಿಮೆ ಮಾಡಲು ವಿನ್ಯಾಸಗೊಳಿಸಲಾಗಿದೆ.'
            )
          );
        }
      }

      // Crop / Irrigation / Farming type relevance
      if (
        (irrigation.includes('rainfed') || irrigation.includes('none')) &&
        (scheme.slug === 'pmfby' || scheme.slug === 'pmksy-per-drop-more-crop')
      ) {
        score += 4;
        reasons.push(
          trServerTemplate(
            lang,
            'Supports rainfed water harvesting, micro-irrigation, and crop risk protection.',
            undefined,
            'वर्षा आधारित जल संचयन, सूक्ष्म सिंचाई और फसल जोखिम सुरक्षा का समर्थन करती है।',
            'ಮಳೆಯಾಧಾರಿತ ಜಲ ಸಂಗ್ರಹಣೆ, ಸೂಕ್ಷ್ಮ ನೀರಾವರಿ ಮತ್ತು ಬೆಳೆ ಅಪಾಯ ರಕ್ಷಣೆಯನ್ನು ಬೆಂಬಲಿಸುತ್ತದೆ.'
          )
        );
      }
      if (
        (irrigation.includes('borewell') || irrigation.includes('pump') || irrigation.includes('drip')) &&
        (scheme.slug === 'pm-kusum' || scheme.slug === 'pmksy-per-drop-more-crop')
      ) {
        score += 4;
        reasons.push(
          trServerTemplate(
            lang,
            'Complements borewell/pump irrigation through solar power or micro-irrigation subsidies.',
            undefined,
            'सोलर पावर या सूक्ष्म सिंचाई सब्सिडी के माध्यम से बोरवेल/पंप सिंचाई को मजबूत बनाती है।',
            'ಸೌರಶಕ್ತಿ ಅಥವಾ ಸೂಕ್ಷ್ಮ ನೀರಾವರಿ ಸಬ್ಸಿಡಿ ಮೂಲಕ ಬೋರ್‌ವೆಲ್/ಪಂಪ್ ನೀರಾವರಿಗೆ ಪೂರಕವಾಗಿದೆ.'
          )
        );
      }
      if (crop && (scheme.slug === 'pmfby' || scheme.slug === 'soil-health-card' || scheme.slug === 'kcc')) {
        score += 2;
        const locCrop =
          lang === 'en'
            ? profile.mainCrop!
            : translationMemoryCache[lang].get(profile.mainCrop!.trim()) || profile.mainCrop!;
        reasons.push(
          trServerTemplate(
            lang,
            'Supports seasonal cultivation, soil nutrient planning, and risk coverage for {{crop}}.',
            { crop: locCrop },
            `${locCrop} के लिए मौसमी खेती, मृदा पोषक योजना और जोखिम कवरेज में सहायक।`,
            `${locCrop} ಬೆಳೆಗೆ ಕಾಲೋಚಿತ ಸಾಗುವಳಿ, ಮಣ್ಣಿನ ಪೋಷಕಾಂಶ ಯೋಜನೆ ಮತ್ತು ಅಪಾಯ ರಕ್ಷಣೆಗೆ ಬೆಂಬಲ.`
          )
        );
      }
      if (farmingType.includes('organic') && scheme.slug === 'soil-health-card') {
        score += 2;
        reasons.push(
          trServerTemplate(
            lang,
            'Helps monitor organic carbon and soil fertility for organic cultivation.',
            undefined,
            'जैविक खेती के लिए जैविक कार्बन और मिट्टी की उर्वरता की निगरानी में मदद करती है।',
            'ಸಾವಯವ ಕೃಷಿಗಾಗಿ ಸಾವಯವ ಇಂಗಾಲ ಮತ್ತು ಮಣ್ಣಿನ ಫಲವತ್ತತೆಯನ್ನು ಮೇಲ್ವಿಚಾರಣೆ ಮಾಡಲು ಸಹಾಯ ಮಾಡುತ್ತದೆ.'
          )
        );
      }

      if (reasons.length === 0) {
        reasons.push(
          trServerTemplate(
            lang,
            'General agricultural support scheme worth reviewing.',
            undefined,
            'समीक्षा करने योग्य सामान्य कृषि सहायता योजना।',
            'ಪರಿಶೀಲಿಸಲು ಯೋಗ್ಯವಾದ ಸಾಮಾನ್ಯ ಕೃಷಿ ಬೆಂಬಲ ಯೋಜನೆ.'
          )
        );
      }

      return { scheme, score, reasons };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 6);
}

// Schemes API
app.get('/api/schemes', async (req, res) => {
  try {
    await ensureSeeded();
    const { search, level, category, state, farmerCategory, sort, lang: rawLang } = req.query;
    const lang = normalizeLang(rawLang);
    const cacheMap = lang !== 'en' ? translationMemoryCache[lang] : null;

    let rows = await db.select().from(schemes);

    if (search && typeof search === 'string' && search.trim()) {
      const q = search.trim().toLowerCase();
      rows = rows.filter((s) => {
        const dept = s.eligibilityRules?.department || '';
        const status = s.eligibilityRules?.status || 'Active';
        const trName = cacheMap?.get(s.name) || '';
        const trShort = cacheMap?.get(s.shortName) || '';
        const trOverview = cacheMap?.get(s.overview) || '';
        const trBenefits = cacheMap?.get(s.benefits) || '';
        const trCategory = cacheMap?.get(s.category) || '';
        const trState = cacheMap?.get(s.stateName) || '';
        const trDept = (dept && cacheMap?.get(dept)) || '';
        return (
          s.name.toLowerCase().includes(q) ||
          s.shortName.toLowerCase().includes(q) ||
          s.stateName.toLowerCase().includes(q) ||
          s.governmentLevel.toLowerCase().includes(q) ||
          s.overview.toLowerCase().includes(q) ||
          s.category.toLowerCase().includes(q) ||
          s.benefits.toLowerCase().includes(q) ||
          dept.toLowerCase().includes(q) ||
          status.toLowerCase().includes(q) ||
          trName.toLowerCase().includes(q) ||
          trShort.toLowerCase().includes(q) ||
          trOverview.toLowerCase().includes(q) ||
          trBenefits.toLowerCase().includes(q) ||
          trCategory.toLowerCase().includes(q) ||
          trState.toLowerCase().includes(q) ||
          trDept.toLowerCase().includes(q)
        );
      });
    }
    if (level && typeof level === 'string' && level !== 'All') {
      rows = rows.filter((s) => s.governmentLevel.toLowerCase() === level.toLowerCase());
    }
    if (category && typeof category === 'string' && category !== 'All') {
      rows = rows.filter((s) => s.category.toLowerCase() === category.toLowerCase());
    }
    if (state && typeof state === 'string' && state !== 'All') {
      rows = rows.filter(
        (s) =>
          s.stateName.toLowerCase() === 'all india' ||
          s.stateName.toLowerCase() === state.toLowerCase()
      );
    }
    if (farmerCategory && typeof farmerCategory === 'string' && farmerCategory !== 'All') {
      rows = rows.filter((s) => s.targetCategories.includes(farmerCategory));
    }

    if (sort === 'name_asc') {
      rows.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sort === 'name_desc') {
      rows.sort((a, b) => b.name.localeCompare(a.name));
    } else if (state && typeof state === 'string' && state !== 'All' && state !== 'All India') {
      const targetState = state.toLowerCase();
      rows.sort(
        (a, b) =>
          Number(b.stateName.toLowerCase() === targetState) -
            Number(a.stateName.toLowerCase() === targetState) ||
          Number(b.isPopular) - Number(a.isPopular) ||
          a.stateName.localeCompare(b.stateName) ||
          a.id - b.id
      );
    } else {
      rows.sort(
        (a, b) =>
          Number(b.isPopular) - Number(a.isPopular) ||
          a.stateName.localeCompare(b.stateName) ||
          a.id - b.id
      );
    }

    res.json({ schemes: rows });
  } catch (error) {
    console.error('List schemes error:', error);
    res.status(500).json({ error: 'Failed to load government schemes.' });
  }
});

app.get('/api/schemes/:idOrSlug', async (req, res) => {
  try {
    await ensureSeeded();
    const { idOrSlug } = req.params;
    const numericId = Number(idOrSlug);
    const rows =
      !Number.isNaN(numericId) && Number.isInteger(numericId)
        ? await db.select().from(schemes).where(eq(schemes.id, numericId)).limit(1)
        : await db.select().from(schemes).where(eq(schemes.slug, idOrSlug)).limit(1);

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Scheme not found.' });
    }
    res.json({ scheme: rows[0] });
  } catch (error) {
    console.error('Get scheme error:', error);
    res.status(500).json({ error: 'Failed to load scheme details.' });
  }
});

app.post('/api/schemes/:id/view', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const schemeId = Number(req.params.id);
    if (Number.isNaN(schemeId)) {
      return res.status(400).json({ error: 'Invalid scheme ID.' });
    }
    const userId = req.dbUser!.id;
    const now = new Date();
    const existingViews = await db
      .select({ id: recentlyViewedSchemes.id })
      .from(recentlyViewedSchemes)
      .where(
        and(
          eq(recentlyViewedSchemes.userId, userId),
          eq(recentlyViewedSchemes.schemeId, schemeId)
        )
      )
      .orderBy(desc(recentlyViewedSchemes.viewedAt));

    if (existingViews.length > 0) {
      await db
        .update(recentlyViewedSchemes)
        .set({ viewedAt: now })
        .where(eq(recentlyViewedSchemes.id, existingViews[0].id));
      for (const dup of existingViews.slice(1)) {
        await db.delete(recentlyViewedSchemes).where(eq(recentlyViewedSchemes.id, dup.id));
      }
    } else {
      await db.insert(recentlyViewedSchemes).values({
        userId,
        schemeId,
        viewedAt: now,
      });
    }
    res.json({ ok: true });
  } catch (error) {
    console.error('Track scheme view error:', error);
    res.status(500).json({ error: 'Failed to record scheme view.' });
  }
});

// Scheme Notifications API & Live SSE Stream
app.get('/api/notifications/stream', async (req, res) => {
  try {
    await ensureSeeded();
  } catch {
    // Allow stream connection even if seed already completed or retried
  }
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  if (typeof res.flushHeaders === 'function') {
    res.flushHeaders();
  }

  res.write(': connected\n\n');
  const unregister = registerNotificationSseClient(res);
  const heartbeat = setInterval(() => {
    try {
      if (!res.writableEnded) {
        res.write(': ping\n\n');
      }
    } catch {
      clearInterval(heartbeat);
      unregister();
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
    unregister();
  });
});

app.get('/api/notifications/vapid-public-key', (_req, res) => {
  const publicKey = getPublicVapidKey();
  res.setHeader('Cache-Control', 'no-store');
  res.json({
    configured: Boolean(publicKey),
    publicKey: publicKey || null,
  });
});

app.post('/api/notifications/push/subscribe', optionalAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const rawSubscription = req.body?.subscription ?? req.body;
    const validSub = validatePushSubscriptionInput(rawSubscription);
    if (!validSub) {
      return res.status(400).json({ error: 'Invalid Web Push subscription payload.' });
    }
    const userAgent =
      typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : null;
    await savePushSubscription({
      subscription: validSub,
      userId: req.dbUser?.id ?? null,
      userAgent,
    });
    res.json({ ok: true, subscribed: true });
  } catch (error) {
    console.error('Push subscribe error:', error);
    res.status(500).json({ error: 'Failed to save push notification subscription.' });
  }
});

app.post('/api/notifications/push/unsubscribe', optionalAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const endpoint = typeof req.body?.endpoint === 'string' ? req.body.endpoint.trim() : '';
    if (!endpoint || endpoint.length > 2000) {
      return res.status(400).json({ error: 'Invalid push endpoint.' });
    }
    await removePushSubscription(endpoint);
    res.json({ ok: true });
  } catch (error) {
    console.error('Push unsubscribe error:', error);
    res.status(500).json({ error: 'Failed to remove push notification subscription.' });
  }
});

app.get('/api/notifications', optionalAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const payload = await listNotificationsForUser(db, req.dbUser?.id ?? null);
    res.json(payload);
  } catch (error) {
    console.error('List notifications error:', error);
    res.status(500).json({ error: 'Failed to load scheme notifications.' });
  }
});

app.post('/api/notifications/read-all', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    await markAllNotificationsRead(db, req.dbUser!.id);
    res.json({ ok: true });
  } catch (error) {
    console.error('Mark all notifications read error:', error);
    res.status(500).json({ error: 'Failed to mark notifications as read.' });
  }
});

const handleMarkOneRead = async (req: AuthRequest, res: express.Response) => {
  try {
    await ensureSeeded();
    let eventKey = '';
    try {
      eventKey = decodeURIComponent(String(req.params.eventKey || '')).trim();
    } catch {
      return res.status(400).json({ error: 'Invalid notification key.' });
    }
    if (!eventKey || eventKey.length > 200) {
      return res.status(400).json({ error: 'Invalid notification key.' });
    }
    await markNotificationRead(db, req.dbUser!.id, eventKey);
    res.json({ ok: true });
  } catch (error) {
    console.error('Mark notification read error:', error);
    res.status(500).json({ error: 'Failed to mark notification as read.' });
  }
};

app.post('/api/notifications/:eventKey/read', requireAuth, handleMarkOneRead);
app.patch('/api/notifications/:eventKey/read', requireAuth, handleMarkOneRead);

app.delete('/api/notifications/:eventKey', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    let eventKey = '';
    try {
      eventKey = decodeURIComponent(String(req.params.eventKey || '')).trim();
    } catch {
      return res.status(400).json({ error: 'Invalid notification key.' });
    }
    if (!eventKey || eventKey.length > 200) {
      return res.status(400).json({ error: 'Invalid notification key.' });
    }
    await dismissNotificationForUser(db, req.dbUser!.id, eventKey);
    res.json({ ok: true });
  } catch (error) {
    console.error('Dismiss notification error:', error);
    res.status(500).json({ error: 'Failed to clear notification.' });
  }
});

app.delete('/api/notifications', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    await clearAllNotificationsForUser(db, req.dbUser!.id);
    res.json({ ok: true });
  } catch (error) {
    console.error('Clear all notifications error:', error);
    res.status(500).json({ error: 'Failed to clear notifications.' });
  }
});

// Eligibility Checker
app.post('/api/eligibility/check', optionalAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const { schemeId, profileOverrides, language } = req.body ?? {};
    const lang = normalizeLang(language ?? req.query.lang);

    let profileData = {
      state: profileOverrides?.state ?? null,
      farmerCategory: profileOverrides?.farmerCategory ?? null,
      landHoldingAcres: profileOverrides?.landHoldingAcres ?? null,
      mainCrop: profileOverrides?.mainCrop ?? null,
      farmingType: profileOverrides?.farmingType ?? null,
    };

    if (req.dbUser && !profileOverrides) {
      const [stored] = await db
        .select()
        .from(farmerProfiles)
        .where(eq(farmerProfiles.userId, req.dbUser.id))
        .limit(1);
      if (stored) {
        profileData = {
          state: stored.state,
          farmerCategory: stored.farmerCategory,
          landHoldingAcres: stored.landHoldingAcres,
          mainCrop: stored.mainCrop,
          farmingType: stored.farmingType,
        };
      }
    }

    if (schemeId) {
      const [target] = await db
        .select()
        .from(schemes)
        .where(eq(schemes.id, Number(schemeId)))
        .limit(1);
      if (!target) {
        return res.status(404).json({ error: 'Scheme not found.' });
      }
      const singleResult = evaluateSchemeEligibility(target, profileData, lang);
      if (lang !== 'en') {
        const toTr = [
          singleResult.headline,
          ...singleResult.reasons,
          ...singleResult.missingFields,
          ...singleResult.notes,
        ].filter((s) => hasWrongIndianScript(s, lang) || !hasTargetRegionalScript(s, lang));
        if (toTr.length > 0) {
          const trMap = await translateBatchServerSafe(lang, toTr);
          singleResult.headline = trMap[singleResult.headline] || singleResult.headline;
          singleResult.reasons = singleResult.reasons.map((r) => trMap[r] || r);
          singleResult.missingFields = singleResult.missingFields.map((f) => trMap[f] || f);
          singleResult.notes = singleResult.notes.map((n) => trMap[n] || n);
        }
      }
      return res.json({
        results: [singleResult],
      });
    }

    const allSchemes = await db.select().from(schemes);
    const results = allSchemes.map((s) => evaluateSchemeEligibility(s, profileData, lang));
    if (lang !== 'en') {
      const uniqueStrs = Array.from(
        new Set(
          results.flatMap((r) => [
            r.headline,
            ...r.reasons,
            ...r.missingFields,
            ...r.notes,
          ])
        )
      ).filter((s) => hasWrongIndianScript(s, lang) || !hasTargetRegionalScript(s, lang));
      if (uniqueStrs.length > 0) {
        const trMap = await translateBatchServerSafe(lang, uniqueStrs);
        for (const r of results) {
          r.headline = trMap[r.headline] || r.headline;
          r.reasons = r.reasons.map((reason) => trMap[reason] || reason);
          r.missingFields = r.missingFields.map((f) => trMap[f] || f);
          r.notes = r.notes.map((n) => trMap[n] || n);
        }
      }
    }
    res.json({ results });
  } catch (error) {
    console.error('Eligibility check error:', error);
    res.status(500).json({ error: 'Failed to evaluate preliminary eligibility.' });
  }
});

// Personalized Recommendations
app.get('/api/recommendations', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const lang = normalizeLang(req.query.lang);
    const [profile] = await db
      .select()
      .from(farmerProfiles)
      .where(eq(farmerProfiles.userId, req.dbUser!.id))
      .limit(1);

    const allSchemes = await db.select().from(schemes);
    const recommendations = buildRecommendations(allSchemes, profile ?? null, lang);
    if (lang !== 'en') {
      const uniqueReasons = Array.from(new Set(recommendations.flatMap((r) => r.reasons))).filter(
        (s) => hasWrongIndianScript(s, lang) || !hasTargetRegionalScript(s, lang)
      );
      if (uniqueReasons.length > 0) {
        const trMap = await translateBatchServerSafe(lang, uniqueReasons);
        for (const rec of recommendations) {
          rec.reasons = rec.reasons.map((r) => trMap[r] || r);
        }
      }
    }

    res.json({
      profileComplete: Boolean(
        profile?.state && profile?.farmerCategory && profile?.mainCrop
      ),
      recommendations,
    });
  } catch (error) {
    console.error('Recommendations error:', error);
    res.status(500).json({ error: 'Failed to generate recommendations.' });
  }
});

// Agriculture Information Module
app.get('/api/agriculture', async (req, res) => {
  try {
    await ensureSeeded();
    const { section } = req.query;
    const rows =
      section && typeof section === 'string' && section !== 'all'
        ? await db
            .select()
            .from(agricultureItems)
            .where(eq(agricultureItems.section, section))
            .orderBy(asc(agricultureItems.id))
        : await db.select().from(agricultureItems).orderBy(asc(agricultureItems.id));
    res.json({ items: rows });
  } catch (error) {
    console.error('Agriculture items error:', error);
    res.status(500).json({ error: 'Failed to load agriculture information.' });
  }
});

// Helper: build meteorological daily farm activity advisories from live Google Weather metrics
function buildWeatherAdvisories(
  params: {
    temperatureC: number | null;
    humidity: number | null;
    windSpeedKmh: number | null;
    rainProbability: number;
    precipitationMm: number;
    uvIndex: number | null;
    thunderstormProbability: number;
  },
  lang: SupportedLang = 'en'
) {
  const {
    temperatureC,
    humidity,
    windSpeedKmh,
    rainProbability,
    precipitationMm,
    uvIndex,
    thunderstormProbability,
  } = params;

  const advisories: Array<{
    activity: string;
    status: 'Optimal' | 'Caution' | 'Avoid';
    guidance: string;
  }> = [];

  const sprayTitle = trServerTemplate(
    lang,
    'Foliar Spraying',
    undefined,
    'पर्णीय छिड़काव',
    'ಎಲೆ ಸಿಂಪಡಣೆ'
  );
  const irrTitle = trServerTemplate(
    lang,
    'Irrigation Timing',
    undefined,
    'सिंचाई समय',
    'ನೀರಾವರಿ ಸಮಯ'
  );
  const harvestTitle = trServerTemplate(
    lang,
    'Harvest & Drying',
    undefined,
    'कटाई एवं सुखाना',
    'ಕೊಯ್ಲು ಮತ್ತು ಒಣಗಿಸುವಿಕೆ'
  );

  // 1. Spraying Window
  if (thunderstormProbability >= 30 || rainProbability >= 50 || precipitationMm >= 1) {
    advisories.push({
      activity: sprayTitle,
      status: 'Avoid',
      guidance: trServerTemplate(
        lang,
        'Rain or storm probability ({{pct}}%) may wash off sprays and waste inputs.',
        { pct: rainProbability },
        `वर्षा या तूफान की संभावना (${rainProbability}%) छिड़काव को धो सकती है और दवा व्यर्थ हो सकती है।`,
        `ಮಳೆ ಅಥವಾ ಬಿರುಗಾಳಿ ಸಾಧ್ಯತೆ (${rainProbability}%) ಸಿಂಪಡಣೆಯನ್ನು ತೊಳೆದು ಹಾಕಬಹುದು.`
      ),
    });
  } else if ((windSpeedKmh ?? 0) > 15) {
    const spd = Math.round(windSpeedKmh!);
    advisories.push({
      activity: sprayTitle,
      status: 'Avoid',
      guidance: trServerTemplate(
        lang,
        'Wind speed ({{speed}} km/h) increases chemical drift risk. Wait for calm hours.',
        { speed: spd },
        `तेज़ हवा (${spd} किमी/घंटा) से दवा के बहाव का जोखिम बढ़ता है। शांत समय की प्रतीक्षा करें।`,
        `ಗಾಳಿಯ ವೇಗ (${spd} km/h) ರಾಸಾಯನಿಕ ಚದುರುವ ಅಪಾಯವನ್ನು ಹೆಚ್ಚಿಸುತ್ತದೆ. ಶಾಂತ ಸಮಯಕ್ಕಾಗಿ ಕಾಯಿರಿ.`
      ),
    });
  } else if ((windSpeedKmh ?? 0) >= 10 || (temperatureC ?? 25) >= 34 || (uvIndex ?? 0) >= 8) {
    advisories.push({
      activity: sprayTitle,
      status: 'Caution',
      guidance: trServerTemplate(
        lang,
        'Moderate breeze or midday heat — schedule spraying early morning (6–9 AM) or late evening.',
        undefined,
        'मध्यम हवा या दोपहर की गर्मी — छिड़काव सुबह जल्दी (6–9 बजे) या देर शाम को करें।',
        'ಮಧ್ಯಮ ಗಾಳಿ ಅಥವಾ ಮಧ್ಯಾಹ್ನದ ಬಿಸಿಲು — ಬೆಳಿಗ್ಗೆ ಬೇಗ (6–9 AM) ಅಥವಾ ಸಂಜೆ ಸಿಂಪಡಣೆ ಮಾಡಿ.'
      ),
    });
  } else {
    advisories.push({
      activity: sprayTitle,
      status: 'Optimal',
      guidance: trServerTemplate(
        lang,
        'Calm wind and dry skies provide a safe window for spraying or drone application.',
        undefined,
        'शांत हवा और साफ मौसम छिड़काव या ड्रोन उपयोग के लिए सुरक्षित समय प्रदान करते हैं।',
        'ಶಾಂತ ಗಾಳಿ ಮತ್ತು ಶುಭ್ರ ಆಕಾಶವು ಸಿಂಪಡಣೆ ಅಥವಾ ಡ್ರೋನ್ ಬಳಕೆಗೆ ಸುರಕ್ಷಿತ ಸಮಯವನ್ನು ನೀಡುತ್ತದೆ.'
      ),
    });
  }

  // 2. Irrigation Need
  if (rainProbability >= 60 || precipitationMm >= 5) {
    advisories.push({
      activity: irrTitle,
      status: 'Avoid',
      guidance: trServerTemplate(
        lang,
        'Strong rain chance ({{pct}}%) — pause pump irrigation to prevent waterlogging.',
        { pct: rainProbability },
        `बारिश की प्रबल संभावना (${rainProbability}%) — जलभराव से बचने के लिए पंप सिंचाई रोकें।`,
        `ಹೆಚ್ಚಿನ ಮಳೆ ಸಾಧ್ಯತೆ (${rainProbability}%) — ನೀರು ನಿಲ್ಲುವುದನ್ನು ತಪ್ಪಿಸಲು ಪಂಪ್ ನೀರಾವರಿ ನಿಲ್ಲಿಸಿ.`
      ),
    });
  } else if (rainProbability >= 35) {
    advisories.push({
      activity: irrTitle,
      status: 'Caution',
      guidance: trServerTemplate(
        lang,
        'Scattered showers possible — check root moisture before running borewell or canal water.',
        undefined,
        'छिटपुट बौछारें संभव — बोरवेल या नहर से सिंचाई से पहले जड़ क्षेत्र की नमी जांचें।',
        'ಚದುರಿದ ಮಳೆ ಸಾಧ್ಯತೆ — ಬೋರ್‌ವೆಲ್ ಅಥವಾ ಕಾಲುವೆ ನೀರು ಹರಿಸುವ ಮೊದಲು ಬೇರಿನ ತೇವಾಂಶ ಪರಿಶೀಲಿಸಿ.'
      ),
    });
  } else if ((temperatureC ?? 25) >= 33 || (humidity ?? 55) <= 35) {
    advisories.push({
      activity: irrTitle,
      status: 'Optimal',
      guidance: trServerTemplate(
        lang,
        'High evaporation today — prioritize drip or evening irrigation for young and flowering crops.',
        undefined,
        'आज अधिक वाष्पीकरण — नई और फूल वाली फसलों के लिए ड्रिप या शाम की सिंचाई को प्राथमिकता दें।',
        'ಇಂದು ಹೆಚ್ಚು ಆವಿಯಾಗುವಿಕೆ — ಎಳೆಯ ಮತ್ತು ಹೂಬಿಡುವ ಬೆಳೆಗಳಿಗೆ ಹನಿ ನೀರಾವರಿ ಅಥವಾ ಸಂಜೆ ನೀರಾವರಿಗೆ ಆದ್ಯತೆ ನೀಡಿ.'
      ),
    });
  } else {
    advisories.push({
      activity: irrTitle,
      status: 'Optimal',
      guidance: trServerTemplate(
        lang,
        'Steady moisture demand — follow your normal drip or crop-stage irrigation cycle.',
        undefined,
        'संतुलित नमी की आवश्यकता — अपनी सामान्य ड्रिप या फसल-अवस्था सिंचाई चक्र का पालन करें।',
        'ಸ್ಥಿರ ತೇವಾಂಶದ ಅಗತ್ಯವಿದೆ — ನಿಮ್ಮ ಸಾಮಾನ್ಯ ಹನಿ ಅಥವಾ ಬೆಳೆ ಹಂತದ ನೀರಾವರಿ ಚಕ್ರವನ್ನು ಅನುಸರಿಸಿ.'
      ),
    });
  }

  // 3. Field & Harvest Work
  if (thunderstormProbability >= 35 || rainProbability >= 60) {
    advisories.push({
      activity: harvestTitle,
      status: 'Avoid',
      guidance: trServerTemplate(
        lang,
        'Wet weather expected — postpone harvesting/threshing and keep harvested grain covered.',
        undefined,
        'गीले मौसम की संभावना — कटाई/थ्रेसिंग टालें और काटे गए अनाज को ढककर रखें।',
        'ಒದ್ದೆಯಾದ ಹವಾಮಾನ ನಿರೀಕ್ಷಿತ — ಕೊಯ್ಲು/ಒಕ್ಕಣೆಯನ್ನು ಮುಂದೂಡಿ ಮತ್ತು ಕೊಯ್ಲು ಮಾಡಿದ ಧಾನ್ಯವನ್ನು ಮುಚ್ಚಿಡಿ.'
      ),
    });
  } else if (rainProbability >= 30 || (humidity ?? 50) >= 82) {
    advisories.push({
      activity: harvestTitle,
      status: 'Caution',
      guidance: trServerTemplate(
        lang,
        'High humidity or passing clouds — watch local sky closely before sun-drying produce.',
        undefined,
        'उच्च आर्द्रता या बादल — उपज को धूप में सुखाने से पहले स्थानीय मौसम पर नज़र रखें।',
        'ಹೆಚ್ಚಿನ ತೇವಾಂಶ ಅಥವಾ ಮೋಡ — ಬೆಳೆಯನ್ನು ಬಿಸಿಲಿನಲ್ಲಿ ಒಣಗಿಸುವ ಮೊದಲು ಸ್ಥಳೀಯ ಆಕಾಶವನ್ನು ಗಮನಿಸಿ.'
      ),
    });
  } else if ((uvIndex ?? 0) >= 8 || (temperatureC ?? 25) >= 37) {
    advisories.push({
      activity: harvestTitle,
      status: 'Caution',
      guidance: trServerTemplate(
        lang,
        'Strong midday heat/UV — schedule heavy field labour before 11 AM and shade livestock.',
        undefined,
        'दोपहर में तेज गर्मी/UV — भारी खेत कार्य सुबह 11 बजे से पहले करें और पशुओं को छाया में रखें।',
        'ಮಧ್ಯಾಹ್ನದ ತೀವ್ರ ಬಿಸಿಲು/UV — ಭಾರೀ ಹೊಲದ ಕೆಲಸವನ್ನು ಬೆಳಿಗ್ಗೆ 11 ಗಂಟೆಯೊಳಗೆ ಪೂರ್ಣಗೊಳಿಸಿ ಮತ್ತು ಜಾನುವಾರುಗಳಿಗೆ ನೆರಳು ನೀಡಿ.'
      ),
    });
  } else {
    advisories.push({
      activity: harvestTitle,
      status: 'Optimal',
      guidance: trServerTemplate(
        lang,
        'Clear, dry working conditions suited for sowing, weeding, harvesting, and grain drying.',
        undefined,
        'बुवाई, निराई, कटाई और अनाज सुखाने के लिए साफ एवं शुष्क कार्य परिस्थितियां उपयुक्त हैं।',
        'ಬಿತ್ತನೆ, ಕಳೆ ತೆಗೆಯುವುದು, ಕೊಯ್ಲು ಮತ್ತು ಧಾನ್ಯ ಒಣಗಿಸಲು ಶುಭ್ರ, ಒಣ ಹವಾಮಾನ ಸೂಕ್ತವಾಗಿದೆ.'
      ),
    });
  }

  return advisories;
}

const OSM_USER_AGENT = 'KrishiSangrahAgriPortal/1.0';
const NOMINATIM_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const OVERPASS_CACHE_TTL_MS = 30 * 60 * 1000;
const DIRECTIONS_CACHE_TTL_MS = 30 * 60 * 1000;

interface CacheEntry<T> {
  expiresAt: number;
  value: T;
}

const nominatimCache = new Map<
  string,
  CacheEntry<{ latitude: number; longitude: number; locationName: string }>
>();
const nominatimInFlight = new Map<
  string,
  Promise<
    | { ok: true; latitude: number; longitude: number; locationName: string }
    | { ok: false; status: number; error: string }
  >
>();
let lastNominatimCallAt = 0;
let nominatimSlotChain: Promise<void> = Promise.resolve();

function waitForNominatimSlot(): Promise<void> {
  const next = nominatimSlotChain.then(async () => {
    const now = Date.now();
    const elapsed = now - lastNominatimCallAt;
    if (elapsed < 1050) {
      await new Promise((resolve) => setTimeout(resolve, 1050 - elapsed));
    }
    lastNominatimCallAt = Date.now();
  });
  nominatimSlotChain = next.catch(() => {});
  return next;
}

interface AgriPlaceOutput {
  id: string;
  name: string;
  address: string;
  village: string | null;
  district: string | null;
  state: string | null;
  phone: string | null;
  source: 'osm' | 'supabase';
  latitude: number;
  longitude: number;
  distanceKm: number;
  primaryType: string | null;
  businessStatus: string | null;
  osmUri: string | null;
  directionsUri: string | null;
}

const overpassCache = new Map<string, CacheEntry<{ places: AgriPlaceOutput[]; partialWarning?: string }>>();
const overpassInFlight = new Map<string, Promise<unknown>>();

const directionsCache = new Map<
  string,
  CacheEntry<{
    coordinates: Array<[number, number]>;
    distanceKm: number;
    durationMin: number;
    provider: string;
  }>
>();

function haversineDistanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const earthRadiusKm = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return earthRadiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function escapeOverpassRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\"]/g, '\\$&').trim();
}

function inferAgriCategory(categoryId: unknown, queryList: string[]): string | null {
  if (typeof categoryId === 'string' && categoryId.trim()) {
    return categoryId.trim().toLowerCase();
  }
  const joined = queryList.join(' ').toLowerCase();
  if (
    /\b(apmc|mandi|mandis|agricultural produce market|krishi upaj|krishi utpanna|market yard|bazaar samiti|bazar samiti)\b/i.test(
      joined
    )
  ) {
    return 'mandi';
  }
  if (
    /\b(raitha samparka|raita samparka|rytha samparka|rsk|krishi bhavan|krishi bhawan|agriculture department office|agriculture office)\b/i.test(
      joined
    )
  ) {
    return 'rsk';
  }
  if (/\b(krishi vigyan|krishi vignana|kvk|soil testing|soil lab|soil health)\b/i.test(joined)) {
    return 'kvk';
  }
  if (
    /\b(seed|seeds|fertilizer|fertilizers|fertiliser|fertilisers|pesticide|pesticides|beej|khad|agri input|agro store|agro center|agro centre|agriculture seeds|fertilizer store)\b/i.test(
      joined
    )
  ) {
    return 'seeds';
  }
  if (
    /\b(tractor|tractors|tractor dealer|agricultural machinery|farm machinery|agri machinery|agri equipment|farm equipment|rotavator|harvester|power tiller)\b/i.test(
      joined
    )
  ) {
    return 'machinery';
  }
  return null;
}

function buildOverpassQuery(opts: {
  lat: number;
  lng: number;
  radiusMeters: number;
  category: string | null;
  queryList: string[];
}): string {
  const { lat, lng, radiusMeters, category, queryList } = opts;
  const rMeters = Math.min(Math.max(radiusMeters, 1000), 200000);
  const cosLat = Math.max(0.2, Math.cos((lat * Math.PI) / 180));
  const dLat = rMeters / 111320;
  const dLng = rMeters / (111320 * cosLat);
  const fullBox = `${(lat - dLat).toFixed(4)},${(lng - dLng).toFixed(4)},${(lat + dLat).toFixed(4)},${(lng + dLng).toFixed(4)}`;

  const inner25Meters = Math.min(rMeters, 25000);
  const i25Lat = inner25Meters / 111320;
  const i25Lng = inner25Meters / (111320 * cosLat);
  const nameBox25 =
    rMeters > 25000
      ? `${(lat - i25Lat).toFixed(4)},${(lng - i25Lng).toFixed(4)},${(lat + i25Lat).toFixed(4)},${(lng + i25Lng).toFixed(4)}`
      : fullBox;

  const local35Meters = Math.min(rMeters, 35000);
  const l35Lat = local35Meters / 111320;
  const l35Lng = local35Meters / (111320 * cosLat);
  const localBox =
    rMeters > 35000
      ? `${(lat - l35Lat).toFixed(4)},${(lng - l35Lng).toFixed(4)},${(lat + l35Lat).toFixed(4)},${(lng + l35Lng).toFixed(4)}`
      : fullBox;

  const clauses: string[] = [];

  // Use tag-indexed Overpass selectors for wide boxes and POSIX ERE word-bounded fallback for untagged rural POIs.
  switch (category) {
    case 'mandi':
      clauses.push(
        `nw["amenity"="marketplace"](${fullBox});`,
        `nw["shop"~"^(farm|greengrocer|supermarket|wholesale)$"]["name"~"APMC|Mandi|Mandis|Anaj|Sabzi|Grain Market|Vegetable Market|Fruit Market|Krishi Upaj|Krishi Utpanna|Bazar Samiti|Bazaar Samiti|Market Yard|Regulated Market|Rythu|Uzhavar|Santhe|TAPMCS|TAPCMS",i](${rMeters > 60000 ? localBox : fullBox});`,
        `nw["name"~"(^|[^A-Za-z0-9])(APMC|Mandi|Mandis|Anaj Mandi|Sabzi Mandi|Grain Market|Vegetable Market|Fruit Market|Krishi Upaj|Krishi Utpanna|Bazar Samiti|Bazaar Samiti|Market Yard|Regulated Market|Rythu|Uzhavar|Santhe|TAPMCS|TAPCMS)($|[^A-Za-z0-9])",i](${nameBox25});`
      );
      break;
    case 'rsk':
      clauses.push(
        `nw["office"="agriculture"](${fullBox});`,
        rMeters <= 50000
          ? `nw["office"="government"](${fullBox});`
          : `nw["office"="government"]["name"~"Raitha|Raita|Rytha|Samparka|Rythu|Krishi|Agri|Agriculture|Horticulture|Sericulture|Farmers Service|Watershed|TAPCMS",i](${fullBox});`,
        `nw["amenity"~"^(public_building|townhall|community_centre)$"]["name"~"Raitha|Raita|Rytha|Samparka|Rythu Bharosa|Krishi Bhavan|Krishi Bhawan|Agriculture Office|Horticulture|Sericulture|Krishi Seva|Farmers Service",i](${fullBox});`,
        `nw["name"~"(^|[^A-Za-z0-9])(Raitha Samparka|Raita Samparka|Rytha Samparka|Rythu Bharosa|Krishi Bhavan|Krishi Bhawan|Agriculture Office|Agricultural Office|Department of Agriculture|Sericulture Department|Horticulture Office|Krishi Seva|Kisan Seva)($|[^A-Za-z0-9])",i](${nameBox25});`
      );
      break;
    case 'kvk':
      clauses.push(
        `nw["office"="research"](${fullBox});`,
        `nw["office"="agriculture"](${fullBox});`,
        `nw["amenity"="research_institute"](${fullBox});`,
        `nw["amenity"="laboratory"](${fullBox});`,
        `nw["amenity"~"^(college|university)$"]["name"~"Agri|Agricultural|Krishi|K\\\\.?V\\\\.?K|Soil|Horticult|Forestry|Veterinary|Fisheries|Sericulture|ZARS|ICAR|VC Farm|V\\\\.C\\\\. Farm",i](${fullBox});`,
        `nw["office"="government"]["name"~"Krishi Vigyan|Krishi Vignana|KVK|Soil|Agricultural Research|ZARS|Seed Testing",i](${fullBox});`,
        `nw["name"~"(^|[^A-Za-z0-9])(Krishi Vigyan|Krishi Vignana|K\\\\.?V\\\\.?K|Soil Testing|Soil Lab|Soil Health|ZARS|Agricultural Research|College of Agriculture|University of Agricultural)($|[^A-Za-z0-9])",i](${nameBox25});`
      );
      break;
    case 'seeds':
      clauses.push(
        `nw["shop"="agrarian"](${fullBox});`,
        `nw["shop"="garden_centre"](${fullBox});`,
        `nw["shop"="farm"](${fullBox});`,
        `nw["landuse"="plant_nursery"](${fullBox});`
      );
      if (rMeters <= 50000) {
        clauses.push(
          `nw["shop"~"^(general|hardware|supermarket|department_store|chemist|trade|wholesale)$"]["name"~"Agro|Seed|Seeds|Fertil|Pesticide|Beej|Khad|Krishi Kendra|Agri Center|Agri Centre|Kisan|Kissan|Nursery",i](${fullBox});`
        );
      }
      clauses.push(
        `nw["name"~"(^|[^A-Za-z0-9])(Agro|Seed|Seeds|Fertilizer|Fertilizers|Fertiliser|Fertilisers|Pesticide|Pesticides|Beej|Khad|Krishi Kendra|Agri Center|Agri Centre|Kisan Kendra|Plant Nursery)($|[^A-Za-z0-9])",i](${nameBox25});`
      );
      break;
    case 'machinery':
      clauses.push(
        `nw["craft"="agricultural_engines"](${fullBox});`,
        `nw["shop"="agricultural_machinery"](${fullBox});`,
        `nw["shop"="machinery"](${fullBox});`,
        `nw["shop"="tractor"](${fullBox});`
      );
      if (rMeters <= 50000) {
        clauses.push(
          `nw["shop"~"^(hardware|car_repair|trade|doityourself)$"]["name"~"Tractor|Agri|Agro|Implement|Yantra|Rotavator|Harvester|Thresher|Power Tiller|Sprayer|Drip|Sprinkler|Irrigation|Pump|John Deere|Swaraj|Sonalika|Kubota|Eicher|Tafe|Farmtrac|Mahindra|Massey|New Holland|Escorts|Powertrac|VST|Kirloskar|Jain Irrigation|Netafim",i](${fullBox});`
        );
      }
      clauses.push(
        `nw["name"~"(^|[^A-Za-z0-9])(Tractor|Tractors|Agri Equipment|Agro Machinery|Agricultural Machinery|Krishi Yantra|Rotavator|Harvester|Drip Irrigation|John Deere|Swaraj|Sonalika|Kubota|Mahindra Tractor|Massey Ferguson|New Holland|Farmtrac)($|[^A-Za-z0-9])",i](${nameBox25});`
      );
      break;
    default: {
      const lowerJoined = queryList.join(' ').toLowerCase();
      if (
        lowerJoined.includes('cold') ||
        lowerJoined.includes('storage') ||
        lowerJoined.includes('warehouse') ||
        lowerJoined.includes('godown')
      ) {
        clauses.push(
          `nw["amenity"="cold_storage"](${fullBox});`,
          `nw["industrial"="cold_storage"](${fullBox});`,
          `nw["shop"~"^(storage|wholesale|farm)$"](${fullBox});`,
          `nw["building"~"^(warehouse|industrial)$"]["name"~"Cold|Storage|Godown|Warehous|Agri|FCI|Sheet",i](${localBox});`,
          `nw["name"~"Cold Storage|Sheetagruh|Sheetgruh|Godown|FCI Warehouse|Agri Warehouse",i](${nameBox25});`
        );
      }
      if (
        lowerJoined.includes('vet') ||
        lowerJoined.includes('animal') ||
        lowerJoined.includes('livestock') ||
        lowerJoined.includes('cattle') ||
        lowerJoined.includes('dairy') ||
        lowerJoined.includes('milk')
      ) {
        clauses.push(
          `nw["amenity"="veterinary"](${fullBox});`,
          `nw["shop"="dairy"](${fullBox});`,
          `nw["name"~"Veterinary|Pashu|Vet Medical|Vet Clinic|Milk Union|Dairy",i](${nameBox25});`
        );
      }
      if (
        lowerJoined.includes('drip') ||
        lowerJoined.includes('irrigation') ||
        lowerJoined.includes('pump') ||
        lowerJoined.includes('solar')
      ) {
        clauses.push(
          `nw["craft"="agricultural_engines"](${fullBox});`,
          `nw["shop"~"^(agrarian|agricultural_machinery|machinery|tractor|hardware|trade)$"](${localBox});`,
          `nw["name"~"Drip|Irrigation|Sprinkler|Solar Pump|Agri Pump",i](${nameBox25});`
        );
      }
      if (
        lowerJoined.includes('soil') ||
        lowerJoined.includes('lab') ||
        lowerJoined.includes('kvk') ||
        lowerJoined.includes('research')
      ) {
        clauses.push(
          `nw["office"~"^(research|agriculture)$"](${fullBox});`,
          `nw["amenity"~"^(laboratory|research_institute|college|university)$"](${fullBox});`
        );
      }
      if (
        lowerJoined.includes('seed') ||
        lowerJoined.includes('fertil') ||
        lowerJoined.includes('agro') ||
        lowerJoined.includes('nursery')
      ) {
        clauses.push(
          `nw["shop"~"^(agrarian|garden_centre|farm)$"](${fullBox});`,
          `nw["landuse"="plant_nursery"](${fullBox});`
        );
      }
      if (
        lowerJoined.includes('mandi') ||
        lowerJoined.includes('market') ||
        lowerJoined.includes('apmc')
      ) {
        clauses.push(`nw["amenity"="marketplace"](${fullBox});`);
      }
      if (
        lowerJoined.includes('rsk') ||
        lowerJoined.includes('raitha') ||
        lowerJoined.includes('samparka') ||
        lowerJoined.includes('krishi') ||
        lowerJoined.includes('office')
      ) {
        clauses.push(`nw["office"~"^(agriculture|government)$"](${fullBox});`);
      }
      if (
        lowerJoined.includes('tractor') ||
        lowerJoined.includes('machinery') ||
        lowerJoined.includes('equipment')
      ) {
        clauses.push(
          `nw["craft"="agricultural_engines"](${fullBox});`,
          `nw["shop"~"^(agricultural_machinery|tractor|machinery)$"](${fullBox});`
        );
      }

      const safeTerms = queryList
        .flatMap((q) => q.split(/[,/]+/))
        .map((s) => escapeOverpassRegex(s))
        .filter((s) => s.length >= 3)
        .slice(0, 4);
      const reStr = safeTerms.length > 0 ? safeTerms.join('|') : 'APMC|Mandi|Krishi|Agro|Tractor|Soil';
      clauses.push(`nw["name"~"${reStr}",i](${nameBox25});`);
      break;
    }
  }

  const timeoutSec = rMeters >= 100000 ? 18 : rMeters > 50000 ? 15 : 11;
  return `[out:json][timeout:${timeoutSec}];\n(\n  ${clauses.join('\n  ')}\n);\nout center tags;`;
}

function cleanOsmLocTag(val?: string | null): string | null {
  if (!val) return null;
  const cleaned = val.replace(/^[\s,]+|[\s,]+$/g, '').trim();
  return cleaned || null;
}

function extractOsmMeta(tags: Record<string, string>) {
  const rawPhone =
    tags['contact:phone'] || tags['phone'] || tags['contact:mobile'] || tags['mobile'] || '';
  const phone = rawPhone.trim() || null;
  const village = cleanOsmLocTag(
    tags['addr:village'] ||
      tags['addr:hamlet'] ||
      tags['addr:suburb'] ||
      tags['addr:locality'] ||
      tags['addr:town'] ||
      tags['addr:city']
  );
  const district = cleanOsmLocTag(
    tags['addr:district'] || tags['addr:state_district'] || tags['addr:county']
  );
  const state = cleanOsmLocTag(tags['addr:state']);
  return { phone, village, district, state };
}

function formatOsmAddress(tags: Record<string, string>, fallbackLat: number, fallbackLng: number): string {
  if (tags['addr:full']) {
    return tags['addr:full'];
  }
  const parts = [
    tags['addr:housename'],
    tags['addr:housenumber'],
    tags['addr:street'],
    tags['addr:suburb'] || tags['addr:locality'] || tags['addr:neighbourhood'],
    tags['addr:village'] || tags['addr:town'] || tags['addr:city'],
    tags['addr:district'] || tags['addr:state_district'],
    tags['addr:state'],
    tags['addr:postcode'],
  ]
    .map((p) => (typeof p === 'string' ? p.trim() : ''))
    .filter(Boolean);

  if (parts.length > 0) {
    return Array.from(new Set(parts)).join(', ');
  }
  if (tags['is_in']) {
    return tags['is_in'];
  }
  return `Map Coordinates (${fallbackLat.toFixed(4)}, ${fallbackLng.toFixed(4)})`;
}

function formatOsmPrimaryType(tags: Record<string, string>, category: string | null): string {
  const nameLower = (tags.name || '').toLowerCase();
  if (nameLower.includes('apmc') || nameLower.includes('mandi')) return 'APMC Wholesale Market';
  if (nameLower.includes('raitha samparka')) return 'Raitha Samparka Kendra';
  if (nameLower.includes('krishi vigyan') || nameLower.includes('kvk')) return 'Krishi Vigyan Kendra';
  if (nameLower.includes('soil')) return 'Soil Testing Lab';
  if (tags.amenity === 'cold_storage' || tags.industrial === 'cold_storage' || nameLower.includes('cold storage')) {
    return 'Cold Storage & Warehouse';
  }
  if (tags.shop === 'agrarian' || nameLower.includes('seed') || nameLower.includes('fertilizer')) {
    return 'Seeds & Fertilizers';
  }
  if (tags.craft === 'agricultural_engines' || nameLower.includes('tractor') || nameLower.includes('machinery')) {
    return 'Tractors & Equipment';
  }
  if (nameLower.includes('irrigation') || nameLower.includes('drip')) return 'Irrigation & Equipment';
  if (tags.amenity === 'marketplace') return 'Agricultural Market';
  if (tags.office === 'agriculture') return 'Agriculture Office';
  if (tags.amenity === 'veterinary') return 'Veterinary Hospital';
  if (tags.shop === 'dairy') return 'Dairy Center';
  if (tags.shop === 'farm') return 'Farm Produce & Supply';
  if (category === 'mandi') return 'APMC Market Yard';
  if (category === 'rsk') return 'Agriculture Department / RSK';
  if (category === 'kvk') return 'Agri Research / Soil Lab';
  if (category === 'seeds') return 'Agri Input Store';
  if (category === 'machinery') return 'Farm Machinery & Tractor';
  return 'Agricultural Service';
}

const OVERPASS_ENDPOINTS = [
  'https://overpass.openstreetmap.fr/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
];

type OverpassElement = {
  type: 'node' | 'way' | 'relation';
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat?: number; lon?: number };
  tags?: Record<string, string>;
};

async function queryOverpassWithFallback(
  query: string,
  timeoutMs = 17000
): Promise<{
  ok: boolean;
  status: number;
  elements: OverpassElement[];
  error?: string;
}> {
  const runOnce = async (ms: number): Promise<OverpassElement[]> => {
    const controller = new AbortController();
    const timeoutTimer = setTimeout(() => controller.abort(), ms);

    const attemptEndpoint = async (endpoint: string): Promise<OverpassElement[]> => {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
          'User-Agent': OSM_USER_AGENT,
          Accept: 'application/json',
        },
        body: `data=${encodeURIComponent(query)}`,
        signal: controller.signal,
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const json = (await res.json().catch(() => null)) as {
        elements?: OverpassElement[];
        remark?: string;
      } | null;

      if (!json || !Array.isArray(json.elements)) {
        throw new Error('Invalid Overpass JSON');
      }
      if (json.remark && json.elements.length === 0) {
        throw new Error(`Overpass runtime remark: ${json.remark}`);
      }

      return json.elements;
    };

    try {
      const elements = await Promise.any(OVERPASS_ENDPOINTS.map((ep) => attemptEndpoint(ep)));
      clearTimeout(timeoutTimer);
      controller.abort();
      return elements;
    } catch (err) {
      clearTimeout(timeoutTimer);
      controller.abort();
      throw err;
    }
  };

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const elements = await runOnce(attempt === 0 ? timeoutMs : Math.min(timeoutMs, 13000));
      return { ok: true, status: 200, elements };
    } catch {
      if (attempt === 0) {
        await new Promise((resolve) => setTimeout(resolve, 400));
      }
    }
  }

  return {
    ok: false,
    status: 504,
    elements: [],
    error: 'OpenStreetMap Overpass mirrors timed out or were busy. Please retry.',
  };
}

function getNominatimSearchQueriesForCategory(
  category: string | null,
  queryList: string[],
  compact = false
): string[] {
  switch (category) {
    case 'mandi':
      return compact ? ['APMC', 'Mandi'] : ['APMC', 'Mandi', 'Krishi Utpanna'];
    case 'rsk':
      return compact ? ['Raitha Samparka', 'Agriculture Office'] : ['Raitha Samparka', 'Agriculture Office', 'Krishi Bhavan'];
    case 'kvk':
      return compact ? ['Krishi Vigyan', 'Agricultural Research'] : ['Krishi Vigyan', 'Agricultural Research', 'Soil Testing'];
    case 'seeds':
      return compact ? ['Agro', 'Fertilizer'] : ['Agro', 'Fertilizer', 'Seed'];
    case 'machinery':
      return compact ? ['Tractor', 'Agricultural Machinery'] : ['Tractor', 'Agricultural Machinery', 'Irrigation'];
    default: {
      const cleaned = queryList
        .flatMap((q) => q.split(/[,/]+/))
        .map((s) => s.trim())
        .filter((s) => s.length >= 2)
        .slice(0, compact ? 2 : 3);
      return cleaned.length > 0 ? cleaned : ['APMC', 'Krishi'];
    }
  }
}

function isRelevantOsmPlace(opts: {
  name: string;
  osmCategory?: string;
  osmType?: string;
  tags?: Record<string, string>;
  category: string | null;
  queryList?: string[];
}): boolean {
  const nameLower = opts.name.toLowerCase();
  const cat = (opts.osmCategory || '').toLowerCase();
  const typ = (opts.osmType || '').toLowerCase();
  const tags = opts.tags || {};
  const customJoined = (opts.queryList || []).join(' ').toLowerCase();
  const wantsVetOrDairy =
    opts.category === null &&
    /\b(vet|veterinary|animal|livestock|cattle|dairy|milk)\b/i.test(customJoined);

  if (/^(sh|nh|mdr)\s*-?\d+$/i.test(opts.name.trim())) {
    return false;
  }

  if (
    tags.place ||
    tags.boundary ||
    tags.highway ||
    tags.waterway ||
    tags.railway ||
    tags.natural ||
    tags.man_made === 'water_well' ||
    tags.man_made === 'water_tower' ||
    tags.man_made === 'pump' ||
    tags.public_transport ||
    tags.bus === 'yes' ||
    tags.landuse === 'residential' ||
    tags.landuse === 'farmland' ||
    ['place', 'boundary', 'highway', 'waterway', 'railway', 'natural', 'public_transport', 'man_made'].includes(cat) ||
    /^(pump|hand\s*pump|water\s*pump|water\s*tank|borewell)$/i.test(opts.name.trim())
  ) {
    return false;
  }

  // Always exclude human healthcare clinics/hospitals/pharmacies; exclude veterinary unless custom veterinary search
  if (
    tags.healthcare ||
    ['clinic', 'hospital', 'doctors', 'dentist', 'pharmacy'].includes(typ) ||
    ['clinic', 'hospital', 'doctors', 'dentist', 'pharmacy'].includes(tags.amenity || '')
  ) {
    return false;
  }
  if (!wantsVetOrDairy && (typ === 'veterinary' || tags.amenity === 'veterinary')) {
    return false;
  }

  if (
    [
      'fuel',
      'school',
      'kindergarten',
      'childcare',
      'toilets',
      'restaurant',
      'cafe',
      'fast_food',
      'bank',
      'atm',
      'parking',
      'place_of_worship',
      'police',
      'bus_station',
      'post_office',
      'cinema',
      'theatre',
      'bus_stop',
      'station',
      'platform',
      'stop_position',
      'canal',
      'river',
      'bicycle_rental',
      'community_centre',
    ].includes(typ) ||
    [
      'fuel',
      'school',
      'kindergarten',
      'childcare',
      'toilets',
      'police',
      'place_of_worship',
      'bank',
      'atm',
      'restaurant',
      'cafe',
      'fast_food',
      'bus_station',
      'bicycle_rental',
      'community_centre',
    ].includes(tags.amenity || '') ||
    [
      'travel_agency',
      'clothes',
      'mobile_phone',
      'electronics',
      'beauty',
      'hairdresser',
      'furniture',
      'jewelry',
      'jewellery',
      'bakery',
      'shoes',
      'tailor',
      'cosmetics',
      ...(wantsVetOrDairy ? [] : ['dairy']),
      'butcher',
      'seafood',
      'poultry',
      'car',
      'motorcycle',
    ].includes(tags.shop || '') ||
    tags.office === 'lawyer'
  ) {
    return false;
  }

  if (
    /\b(petrol|diesel|police station|mohalla|mandir|mandira|mandiram|temple|travels|passport seva|vidya kendra|kalyana kendra|kindergarten|play school|preschool|pre-school|nursery school|convent|montessori|daycare|creche|childcare|euro kids|hotel|resort|public toilet|bus stop|bus stand|bus station|brt station|metro station|railway station|bank|atm|primary health centre|health centre|maternity|infertility|mobile service|service centre|service center|advocate|lawyer|fine arts|car bazaar|car washing|denting|painting|watch repair|auto spare|bikes auto|egg center|egg centre|chicken|mutton|meat shop|first choice|used cars|automobiles)\b/i.test(
      opts.name
    ) ||
    (!wantsVetOrDairy && /\b(pet hospital|vet medical|veterinary|milk union|dairy farm)\b/i.test(opts.name))
  ) {
    return false;
  }

  // Strict per-category isolation so each of the 5 categories returns only its own relevant services
  switch (opts.category) {
    case 'mandi': {
      if (typ === 'attraction' && nameLower === 'market') return false;
      if (/\b(fish market|meat market|mutton market|chicken market|poultry market|seafood market)\b/i.test(opts.name)) {
        return false;
      }
      if (
        /\b(mall|shopping complex|commercial complex|supermarket|hypermarket|bakery|textile|garment)\b/i.test(
          opts.name
        ) &&
        !/\b(apmc|mandi|market yard|krishi|vegetable|fruit|grain)\b/i.test(opts.name)
      ) {
        return false;
      }
      if (
        tags.amenity !== 'marketplace' &&
        !/\b(apmc|mandi|mandis|market|santhe|rythu|uzhavar|krishi upaj|krishi utpanna|bazar samiti|bazaar samiti|tapmcs|tapcms)\b/i.test(opts.name)
      ) {
        return false;
      }
      break;
    }
    case 'rsk': {
      if (
        tags.office !== 'agriculture' &&
        !/\b(raitha|raita|rytha|samparka|rythu bharosa|krishi bhavan|krishi bhawan|agriculture|agricultural|horticulture|horticultural|sericulture|krishi seva|kisan seva|farmers service|watershed|tapcms)\b/i.test(
          opts.name
        )
      ) {
        return false;
      }
      if (/\b(apmc|mandi|kvk|vigyan|tractor)\b/i.test(opts.name)) {
        return false;
      }
      break;
    }
    case 'kvk': {
      if (
        tags.amenity === 'marketplace' ||
        typ === 'marketplace' ||
        /\b(apmc|market committee|produce market|market yard|defence|military|pathology|diagnostic|diagnostics|blood|x-ray|ultrasound|dental|medical|civil dept|p g block|pg block|anthropological|vector borne)\b/i.test(
          opts.name
        )
      ) {
        return false;
      }
      if (
        !/\b(krishi vigyan|krishi vignana|k\.?v\.?k|soil|agri|agriculture|agricultural|horticulture|horticultural|sericulture|forestry|icar|zars|agronomy|crop|seed testing|plant protection|farm science|vc farm|v\.c\. farm)\b/i.test(
          opts.name
        )
      ) {
        return false;
      }
      break;
    }
    case 'seeds': {
      if (
        /\b(egg|chicken|meat|fish|poultry|juice|h\.?p\.?m\.?c|bakery|sweet|cafe|hotel|apmc|mandi|play school|preschool|pre-school|childcare|daycare|creche)\b/i.test(
          opts.name
        )
      ) {
        return false;
      }
      const isPureMachinery =
        /\b(tractor|harvester)\b/i.test(opts.name) &&
        !/\b(agro|seed|seeds|fertil|pesticide|beej|khad|nursery)\b/i.test(opts.name);
      if (isPureMachinery) return false;
      if (
        tags.shop !== 'agrarian' &&
        tags.shop !== 'garden_centre' &&
        tags.landuse !== 'plant_nursery' &&
        !/\b(agro|seed|seeds|fertilizer|fertilizers|fertiliser|fertilisers|pesticide|pesticides|beej|khad|krishi kendra|agri center|agri centre|kisan kendra|kissan|plant nursery|forest nursery|central nursery|nursery|sapling)\b/i.test(
          opts.name
        )
      ) {
        return false;
      }
      break;
    }
    case 'machinery': {
      if (
        /\b(creation|fashion|tailor|boutique|salon|bakery|textile|apmc|mandi|seed|fertilizer|nursery|kvk|soil|automobiles|cars|wheels|two wheeler|motorcycle|scooter)\b/i.test(
          opts.name
        )
      ) {
        return false;
      }
      if (
        tags.craft !== 'agricultural_engines' &&
        tags.shop !== 'agricultural_machinery' &&
        tags.shop !== 'tractor' &&
        !/\b(tractor|tractors|agri equipment|agro machinery|agricultural machinery|agricultural implements|farm machinery|farm equipment|krishi yantra|kisan yantra|rotavator|harvester|thresher|power tiller|sprayer|drip irrigation|sprinkler|irrigation|submersible pump|agricultural pump|pump set|john deere|swaraj|sonalika|kubota|eicher|tafe|farmtrac|mahindra|massey ferguson|new holland|escorts|powertrac|vst|kirloskar|jain irrigation|netafim|chaff cutter|machine tools)\b/i.test(
          opts.name
        )
      ) {
        return false;
      }
      break;
    }
    default: {
      // Custom search: verify query keyword or explicit custom tag match
      const customTokens = customJoined
        .split(/[\s,/-]+/)
        .map((w) => w.trim())
        .filter((w) => w.length >= 3);
      if (customTokens.length > 0) {
        const tagBlob = `${opts.name} ${tags.amenity || ''} ${tags.shop || ''} ${tags.office || ''} ${tags.industrial || ''} ${tags.craft || ''} ${typ} ${cat}`.toLowerCase();
        const matchesCustom = customTokens.some((tok) => {
          if (tagBlob.includes(tok)) return true;
          if (tok === 'cold' && (tags.amenity === 'cold_storage' || tags.industrial === 'cold_storage')) return true;
          if ((tok === 'vet' || tok === 'veterinary') && tags.amenity === 'veterinary') return true;
          if (tok === 'dairy' && (tags.shop === 'dairy' || tagBlob.includes('milk') || tagBlob.includes('kmf'))) return true;
          return false;
        });
        if (!matchesCustom) return false;
      }
      break;
    }
  }

  return true;
}

function inferPrimaryTypeFromNominatim(
  name: string,
  osmCategory: string,
  osmType: string,
  category: string | null
): string {
  const tags: Record<string, string> = { name };
  if (osmCategory === 'amenity') tags.amenity = osmType;
  if (osmCategory === 'shop') tags.shop = osmType;
  if (osmCategory === 'office') tags.office = osmType;
  if (osmCategory === 'industrial') tags.industrial = osmType;
  return formatOsmPrimaryType(tags, category);
}

async function searchOsmPlacesViaNominatim(opts: {
  lat: number;
  lng: number;
  radiusMeters: number;
  category: string | null;
  queryList: string[];
  lang: SupportedLang;
  compact?: boolean;
}): Promise<{
  ok: boolean;
  places: AgriPlaceOutput[];
}> {
  const { lat, lng, radiusMeters, category, queryList, compact = false } = opts;
  const maxDistanceKm = radiusMeters / 1000;
  const dLat = radiusMeters / 111320;
  const cosLat = Math.max(0.2, Math.cos((lat * Math.PI) / 180));
  const dLng = radiusMeters / (111320 * cosLat);
  const viewbox = `${(lng - dLng).toFixed(5)},${(lat + dLat).toFixed(5)},${(lng + dLng).toFixed(5)},${(lat - dLat).toFixed(5)}`;

  const searchTerms = getNominatimSearchQueriesForCategory(category, queryList, compact);
  const results: AgriPlaceOutput[] = [];

  let anySuccess = false;

  for (const term of searchTerms) {
    try {
      await waitForNominatimSlot();
      const url = new URL('https://nominatim.openstreetmap.org/search');
      url.searchParams.set('format', 'jsonv2');
      url.searchParams.set('addressdetails', '1');
      url.searchParams.set('extratags', '1');
      url.searchParams.set('countrycodes', 'in');
      url.searchParams.set('bounded', '1');
      url.searchParams.set('viewbox', viewbox);
      url.searchParams.set('limit', radiusMeters > 50000 ? '25' : '15');
      url.searchParams.set('q', term);

      const res = await fetch(url.toString(), {
        headers: {
          'User-Agent': OSM_USER_AGENT,
          'Accept-Language': 'en',
        },
        signal: AbortSignal.timeout(7000),
      });

      if (!res.ok) continue;
      anySuccess = true;

      const items = (await res.json().catch(() => [])) as Array<{
        osm_type?: string;
        osm_id?: number;
        lat?: string;
        lon?: string;
        name?: string;
        display_name?: string;
        category?: string;
        type?: string;
        address?: Record<string, string>;
        extratags?: Record<string, string>;
      }>;

      for (const item of items) {
        const elLat = Number(item.lat);
        const elLng = Number(item.lon);
        if (!Number.isFinite(elLat) || !Number.isFinite(elLng)) continue;

        const name = (item.name || item.display_name?.split(',')[0] || '').trim();
        if (!name) continue;

        const synthTags: Record<string, string> = { ...(item.extratags || {}) };
        if (item.category && item.type) {
          synthTags[item.category] = item.type;
        }

        if (
          !isRelevantOsmPlace({
            name,
            osmCategory: item.category,
            osmType: item.type,
            tags: synthTags,
            category,
            queryList,
          })
        ) {
          continue;
        }

        const distKm = haversineDistanceKm(lat, lng, elLat, elLng);
        if (distKm > maxDistanceKm) continue;

        const osmType =
          item.osm_type === 'way' || item.osm_type === 'relation' || item.osm_type === 'node'
            ? item.osm_type
            : 'node';
        const osmId = item.osm_id || Math.round(Math.abs(elLat * 1e6 + elLng * 1e6));
        const addr = item.address || {};
        const extra = item.extratags || {};
        const village = cleanOsmLocTag(
          addr.village ||
            addr.hamlet ||
            addr.suburb ||
            addr.locality ||
            addr.town ||
            addr.city
        );
        const district = cleanOsmLocTag(
          addr.state_district || addr.county || addr.district
        );
        const state = cleanOsmLocTag(addr.state);
        const phone =
          (extra['contact:phone'] || extra.phone || extra['contact:mobile'] || extra.mobile || '')
            .trim() || null;

        results.push({
          id: `${osmType}-${osmId}`,
          name,
          address: item.display_name || `Map Coordinates (${elLat.toFixed(4)}, ${elLng.toFixed(4)})`,
          village,
          district,
          state,
          phone,
          source: 'osm',
          latitude: elLat,
          longitude: elLng,
          distanceKm: Number(distKm.toFixed(1)),
          primaryType: inferPrimaryTypeFromNominatim(
            name,
            item.category || '',
            item.type || '',
            category
          ),
          businessStatus: 'OPERATIONAL',
          osmUri: `https://www.openstreetmap.org/${osmType}/${osmId}`,
          directionsUri: `https://maps.openrouteservice.org/directions?n1=${elLat.toFixed(5)}&n2=${elLng.toFixed(5)}&n3=14&a=${lat.toFixed(5)},${lng.toFixed(5)},${elLat.toFixed(5)},${elLng.toFixed(5)}&b=0&c=0&k1=en-US&k2=km`,
        });
      }
    } catch {
      // Continue remaining search terms
    }
  }

  return { ok: anySuccess, places: results };
}

let verifiedAgriTableMissingUntil = 0;

function isMissingVerifiedAgriTableError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err || '');
  return (
    msg.includes('verified_agri_services') &&
    (msg.includes('schema cache') || msg.includes('does not exist') || msg.includes('42P01'))
  );
}

async function fetchSupabaseVerifiedAgriPlaces(opts: {
  lat: number;
  lng: number;
  maxDistanceKm: number;
  category: string | null;
  queryList: string[];
}): Promise<AgriPlaceOutput[]> {
  if (Date.now() < verifiedAgriTableMissingUntil) {
    return [];
  }
  try {
    const rows = await db
      .select()
      .from(verifiedAgriServices)
      .where(eq(verifiedAgriServices.isVerified, true));

    const results: AgriPlaceOutput[] = [];
    const lowerTerms = opts.queryList.map((q) => q.toLowerCase()).filter(Boolean);

    for (const row of rows) {
      const rLat = Number(row.latitude);
      const rLng = Number(row.longitude);
      if (!Number.isFinite(rLat) || !Number.isFinite(rLng)) continue;

      if (opts.category && row.category.toLowerCase() !== opts.category) {
        continue;
      }
      if (!opts.category && lowerTerms.length > 0) {
        const hay = `${row.name} ${row.address} ${row.village || ''} ${row.district || ''} ${row.category}`.toLowerCase();
        if (!lowerTerms.some((t) => hay.includes(t))) {
          continue;
        }
      }

      const distKm = haversineDistanceKm(opts.lat, opts.lng, rLat, rLng);
      if (distKm > opts.maxDistanceKm) continue;

      results.push({
        id: `supabase-${row.id}`,
        name: row.name,
        address: row.address,
        village: row.village || null,
        district: row.district || null,
        state: row.state || null,
        phone: row.phone || null,
        source: 'supabase',
        latitude: rLat,
        longitude: rLng,
        distanceKm: Number(distKm.toFixed(1)),
        primaryType: formatOsmPrimaryType({ name: row.name }, row.category),
        businessStatus: 'OPERATIONAL',
        osmUri: `https://www.openstreetmap.org/?mlat=${rLat.toFixed(5)}&mlon=${rLng.toFixed(5)}#map=16/${rLat.toFixed(5)}/${rLng.toFixed(5)}`,
        directionsUri: `https://maps.openrouteservice.org/directions?n1=${rLat.toFixed(5)}&n2=${rLng.toFixed(5)}&n3=14&a=${opts.lat.toFixed(5)},${opts.lng.toFixed(5)},${rLat.toFixed(5)},${rLng.toFixed(5)}&b=0&c=0&k1=en-US&k2=km`,
      });
    }

    return results;
  } catch (err) {
    if (isMissingVerifiedAgriTableError(err)) {
      verifiedAgriTableMissingUntil = Date.now() + 15 * 1000;
      return [];
    }
    console.warn('[AgriMap] Skipping Supabase verified_agri_services lookup:', err instanceof Error ? err.message : err);
    return [];
  }
}

// Overpass API + Nominatim + Supabase search for nearby agricultural services (5-200 km)
app.post('/api/maps/places', async (req, res) => {
  try {
    const { categoryId, textQuery, textQueries, lat, lng, radiusMeters, languageCode } =
      req.body ?? {};
    const lang = normalizeLang(languageCode);
    const queryList: string[] = Array.isArray(textQueries)
      ? textQueries
          .filter((q): q is string => typeof q === 'string' && q.trim().length > 0)
          .map((q) => q.trim())
          .slice(0, 4)
      : [];
    if (queryList.length === 0 && typeof textQuery === 'string' && textQuery.trim()) {
      queryList.push(textQuery.trim());
    }
    if (queryList.length === 0 && !categoryId) {
      return res.status(400).json({ error: 'Search query (textQuery) is required.' });
    }

    const parsedLat = Number(lat);
    const parsedLng = Number(lng);
    if (!Number.isFinite(parsedLat) || !Number.isFinite(parsedLng)) {
      return res.status(400).json({ error: 'Valid latitude and longitude coordinates are required.' });
    }

    const rawRadius = Number(radiusMeters);
    const clampedRadius = Number.isFinite(rawRadius)
      ? Math.min(Math.max(rawRadius, 1000), 200000)
      : 25000;
    const maxDistanceKm = clampedRadius / 1000;

    let category = inferAgriCategory(categoryId, queryList);
    let effectiveQueryList = [...queryList];
    if (category === null && queryList.length > 0 && NON_ENGLISH_SCRIPT_RE.test(queryList.join(' '))) {
      const trEnMap = await translateBatchServerSafe('en', queryList).catch(
        () => ({} as Record<string, string>)
      );
      const translatedTerms = queryList
        .map((q) => (trEnMap[q] || '').trim())
        .filter((q) => q.length >= 2);
      if (translatedTerms.length > 0) {
        effectiveQueryList = Array.from(new Set([...translatedTerms, ...queryList])).slice(0, 6);
        category = inferAgriCategory(categoryId, effectiveQueryList);
      }
    }

    const cacheKey = `${parsedLat.toFixed(3)}:${parsedLng.toFixed(3)}:${Math.round(clampedRadius)}:${category || effectiveQueryList.join('|').toLowerCase()}`;

    const buildPlacesPayload = async (
      places: AgriPlaceOutput[],
      partialWarning?: string,
      cached = false
    ) => {
      let preTranslations: Record<string, string> | undefined;
      let localizedWarning = partialWarning;

      if (lang !== 'en') {
        const toTranslate = new Set<string>();
        if (partialWarning) toTranslate.add(partialWarning);
        for (const p of places.slice(0, 15)) {
          if (p.name) toTranslate.add(p.name);
          if (p.address) toTranslate.add(p.address);
          if (p.primaryType) toTranslate.add(p.primaryType);
          if (p.village) toTranslate.add(p.village);
          if (p.district) toTranslate.add(p.district);
        }
        if (toTranslate.size > 0) {
          try {
            const trMap = await Promise.race([
              translateBatchServerSafe(lang, Array.from(toTranslate)),
              new Promise<Record<string, string>>((resolve) => setTimeout(() => resolve({}), 14000)),
            ]);
            if (Object.keys(trMap).length > 0) {
              const cleanedMap: Record<string, string> = {};
              for (const [k, v] of Object.entries(trMap)) {
                cleanedMap[k] = localizePortalTermsInText(v, lang);
              }
              preTranslations = cleanedMap;
              if (partialWarning && cleanedMap[partialWarning]) {
                localizedWarning = cleanedMap[partialWarning];
              }
            }
          } catch {
            // Non-blocking fallback; client DynamicTranslationContext translates any missed strings
          }
        }
      }

      return {
        places,
        totalCount: places.length,
        ...(localizedWarning ? { partialWarning: localizedWarning } : {}),
        ...(preTranslations ? { preTranslations } : {}),
        ...(cached ? { cached: true } : {}),
      };
    };

    const cached = overpassCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return res.json(
        await buildPlacesPayload(cached.value.places, cached.value.partialWarning, true)
      );
    }

    const executeSearch = async () => {
      const overpassQl = buildOverpassQuery({
        lat: parsedLat,
        lng: parsedLng,
        radiusMeters: clampedRadius,
        category,
        queryList: effectiveQueryList,
      });

      const [overpassRes, supabasePlaces] = await Promise.all([
        queryOverpassWithFallback(overpassQl, clampedRadius >= 100000 ? 21000 : clampedRadius > 50000 ? 18000 : 16000),
        fetchSupabaseVerifiedAgriPlaces({
          lat: parsedLat,
          lng: parsedLng,
          maxDistanceKm,
          category,
          queryList: effectiveQueryList,
        }),
      ]);

      const placesList: AgriPlaceOutput[] = [];
      const rawDistMap = new Map<string, number>();

      const pushIfUnique = (candidate: AgriPlaceOutput, exactDistKm: number) => {
        if (!Number.isFinite(exactDistKm) || exactDistKm > maxDistanceKm) return;
        const normName = candidate.name.toLowerCase().replace(/\s+/g, ' ').trim();
        const duplicate = placesList.some(
          (existing) =>
            existing.id === candidate.id ||
            (existing.name.toLowerCase().replace(/\s+/g, ' ').trim() === normName &&
              haversineDistanceKm(
                existing.latitude,
                existing.longitude,
                candidate.latitude,
                candidate.longitude
              ) < 0.35)
        );
        if (!duplicate) {
          rawDistMap.set(candidate.id, exactDistKm);
          placesList.push(candidate);
        }
      };

      for (const sp of supabasePlaces) {
        const spDist = haversineDistanceKm(parsedLat, parsedLng, sp.latitude, sp.longitude);
        pushIfUnique(sp, spDist);
      }

      for (const el of overpassRes.elements) {
        const elLat = typeof el.lat === 'number' ? el.lat : el.center?.lat;
        const elLng = typeof el.lon === 'number' ? el.lon : el.center?.lon;
        if (typeof elLat !== 'number' || typeof elLng !== 'number') continue;

        const tags = el.tags || {};
        const name = (tags['name:en'] || tags.name || tags.brand || tags.operator || '').trim();
        if (!name) continue;
        if (
          !isRelevantOsmPlace({
            name,
            tags,
            category,
            queryList: effectiveQueryList,
          })
        ) {
          continue;
        }

        const distKm = haversineDistanceKm(parsedLat, parsedLng, elLat, elLng);
        if (distKm > maxDistanceKm) continue;

        const meta = extractOsmMeta(tags);

        pushIfUnique(
          {
            id: `${el.type}-${el.id}`,
            name,
            address: formatOsmAddress(tags, elLat, elLng),
            village: meta.village,
            district: meta.district,
            state: meta.state,
            phone: meta.phone,
            source: 'osm',
            latitude: elLat,
            longitude: elLng,
            distanceKm: Number(distKm.toFixed(1)),
            primaryType: formatOsmPrimaryType(tags, category),
            businessStatus: 'OPERATIONAL',
            osmUri: `https://www.openstreetmap.org/${el.type}/${el.id}`,
            directionsUri: `https://maps.openrouteservice.org/directions?n1=${elLat.toFixed(5)}&n2=${elLng.toFixed(5)}&n3=14&a=${parsedLat.toFixed(5)},${parsedLng.toFixed(5)},${elLat.toFixed(5)},${elLng.toFixed(5)}&b=0&c=0&k1=en-US&k2=km`,
          },
          distKm
        );
      }

      // Wire up Nominatim bounded OSM fallback/supplement whenever Overpass failed, returned few places, or custom search
      let nominatimOk = false;
      if (!overpassRes.ok || placesList.length < 6 || category === null) {
        const nomRes = await searchOsmPlacesViaNominatim({
          lat: parsedLat,
          lng: parsedLng,
          radiusMeters: clampedRadius,
          category,
          queryList: effectiveQueryList,
          lang,
          compact: overpassRes.ok,
        });
        nominatimOk = nomRes.ok;
        for (const np of nomRes.places) {
          const distKm = haversineDistanceKm(parsedLat, parsedLng, np.latitude, np.longitude);
          pushIfUnique(np, distKm);
        }
      }

      if (!overpassRes.ok && !nominatimOk && placesList.length === 0) {
        return {
          ok: false as const,
          status: overpassRes.status || 504,
          error:
            overpassRes.error ||
            'Unable to reach OpenStreetMap Overpass services right now. Please retry.',
        };
      }

      const normalized = placesList
        .sort((a, b) => (rawDistMap.get(a.id) ?? a.distanceKm) - (rawDistMap.get(b.id) ?? b.distanceKm))
        .slice(0, 250);

      const partialWarning =
        !overpassRes.ok && normalized.length > 0
          ? 'OpenStreetMap Overpass was busy; showing partial verified results. Click Retry for full coverage.'
          : undefined;

      if (overpassRes.ok) {
        overpassCache.set(cacheKey, {
          expiresAt: Date.now() + OVERPASS_CACHE_TTL_MS,
          value: { places: normalized, partialWarning },
        });
      }

      return { ok: true as const, places: normalized, partialWarning };
    };

    let task = overpassInFlight.get(cacheKey) as ReturnType<typeof executeSearch> | undefined;
    if (!task) {
      task = executeSearch().finally(() => {
        overpassInFlight.delete(cacheKey);
      });
      overpassInFlight.set(cacheKey, task);
    }

    const result = await task;
    if (!result.ok) {
      let errMsg = result.error;
      if (lang !== 'en') {
        const trMap = await translateBatchServerSafe(lang, [errMsg]).catch(
          () => ({} as Record<string, string>)
        );
        errMsg = trMap[errMsg] || errMsg;
      }
      return res.status(result.status).json({ error: errMsg });
    }

    res.json(await buildPlacesPayload(result.places, result.partialWarning, false));
  } catch (error) {
    console.error('Overpass API proxy error:', error);
    res.status(500).json({ error: 'Unable to search nearby places right now.' });
  }
});

// Supabase Verified Agricultural Services endpoints
app.get('/api/maps/verified-services', async (req, res) => {
  if (Date.now() < verifiedAgriTableMissingUntil) {
    return res.json({ services: [] });
  }
  try {
    const category =
      typeof req.query.category === 'string' && req.query.category.trim()
        ? req.query.category.trim().toLowerCase()
        : null;
    const rows = await db
      .select()
      .from(verifiedAgriServices)
      .where(eq(verifiedAgriServices.isVerified, true));
    const filtered = category
      ? rows.filter((r) => r.category.toLowerCase() === category)
      : rows;
    res.json({ services: filtered });
  } catch (err) {
    if (isMissingVerifiedAgriTableError(err)) {
      verifiedAgriTableMissingUntil = Date.now() + 15 * 1000;
      return res.json({ services: [] });
    }
    console.warn('GET /api/maps/verified-services failed:', err instanceof Error ? err.message : err);
    res.json({ services: [] });
  }
});

app.post('/api/maps/verified-services', requireAuth, async (req: AuthRequest, res) => {
  try {
    const { category, name, address, village, district, state, phone, latitude, longitude } =
      req.body ?? {};
    const validCategories = ['mandi', 'rsk', 'kvk', 'seeds', 'machinery'];
    const cleanCat = typeof category === 'string' ? category.trim().toLowerCase() : '';
    const cleanName = typeof name === 'string' ? name.trim() : '';
    const cleanAddr = typeof address === 'string' ? address.trim() : '';
    const latNum = Number(latitude);
    const lngNum = Number(longitude);

    if (!validCategories.includes(cleanCat)) {
      return res.status(400).json({ error: 'Valid agricultural service category is required.' });
    }
    if (cleanName.length < 2 || cleanAddr.length < 4) {
      return res.status(400).json({ error: 'Service name and address are required.' });
    }
    if (!Number.isFinite(latNum) || !Number.isFinite(lngNum) || latNum < 6 || latNum > 38 || lngNum < 68 || lngNum > 98) {
      return res.status(400).json({ error: 'Valid coordinates in India are required.' });
    }

    const existingServices = await db
      .select()
      .from(verifiedAgriServices)
      .where(eq(verifiedAgriServices.category, cleanCat));

    const duplicate = existingServices.find(
      (s) =>
        s.name.trim().toLowerCase() === cleanName.toLowerCase() &&
        Math.abs(Number(s.latitude) - latNum) < 0.0005 &&
        Math.abs(Number(s.longitude) - lngNum) < 0.0005
    );

    if (duplicate) {
      verifiedAgriTableMissingUntil = 0;
      return res.status(200).json({ service: duplicate });
    }

    const [created] = await db
      .insert(verifiedAgriServices)
      .values({
        category: cleanCat,
        name: cleanName,
        address: cleanAddr,
        village: typeof village === 'string' && village.trim() ? village.trim() : null,
        district: typeof district === 'string' && district.trim() ? district.trim() : null,
        state: typeof state === 'string' && state.trim() ? state.trim() : null,
        phone: typeof phone === 'string' && phone.trim() ? phone.trim() : null,
        latitude: String(latNum),
        longitude: String(lngNum),
        isVerified: true,
        createdByUserId: req.dbUser?.id ?? null,
      })
      .returning();

    verifiedAgriTableMissingUntil = 0;
    overpassCache.clear();
    res.status(201).json({ service: created });
  } catch (err) {
    console.error('POST /api/maps/verified-services error:', err);
    const msg = err instanceof Error ? err.message : '';
    if (msg.includes('verified_agri_services') && (msg.includes('schema cache') || msg.includes('does not exist'))) {
      return res.status(503).json({
        error: 'The verified_agri_services table is not yet created in your Supabase database. Please create it in Supabase SQL Editor to enable saving custom verified services.',
      });
    }
    res.status(500).json({
      error: msg || 'Unable to save verified agricultural service.',
    });
  }
});

// Driving Directions proxy using OpenRouteService (with public OSRM fallback)
app.post('/api/maps/directions', async (req, res) => {
  try {
    const { fromLat, fromLng, toLat, toLng } = req.body ?? {};
    const fLat = Number(fromLat);
    const fLng = Number(fromLng);
    const tLat = Number(toLat);
    const tLng = Number(toLng);

    if (
      !Number.isFinite(fLat) ||
      !Number.isFinite(fLng) ||
      !Number.isFinite(tLat) ||
      !Number.isFinite(tLng)
    ) {
      return res.status(400).json({ error: 'Valid origin and destination coordinates are required.' });
    }

    const cacheKey = `${fLat.toFixed(4)},${fLng.toFixed(4)}->${tLat.toFixed(4)},${tLng.toFixed(4)}`;
    const cached = directionsCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return res.json(cached.value);
    }

    const orsKey = (process.env.OPENROUTESERVICE_API_KEY || process.env.ORS_API_KEY || '').trim();
    if (orsKey) {
      try {
        const orsRes = await fetch(
          'https://api.openrouteservice.org/v2/directions/driving-car/geojson',
          {
            method: 'POST',
            headers: {
              Authorization: orsKey,
              'Content-Type': 'application/json',
              'User-Agent': OSM_USER_AGENT,
            },
            body: JSON.stringify({
              coordinates: [
                [fLng, fLat],
                [tLng, tLat],
              ],
            }),
          }
        );

        if (orsRes.ok) {
          const orsJson = (await orsRes.json()) as {
            features?: Array<{
              geometry?: { coordinates?: Array<[number, number]> };
              properties?: { summary?: { distance?: number; duration?: number } };
            }>;
          };
          const feature = orsJson.features?.[0];
          const coords = feature?.geometry?.coordinates;
          if (Array.isArray(coords) && coords.length > 0) {
            const payload = {
              coordinates: coords.map(([lng, lat]) => [lat, lng] as [number, number]),
              distanceKm: Number(((feature?.properties?.summary?.distance ?? 0) / 1000).toFixed(1)),
              durationMin: Math.round((feature?.properties?.summary?.duration ?? 0) / 60),
              provider: 'OpenRouteService',
            };
            directionsCache.set(cacheKey, {
              expiresAt: Date.now() + DIRECTIONS_CACHE_TTL_MS,
              value: payload,
            });
            return res.json(payload);
          }
        }
      } catch (err) {
        console.warn('OpenRouteService request failed, falling back to OSRM:', err);
      }
    }

    // Fallback to OpenStreetMap OSRM driving router
    try {
      const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${fLng},${fLat};${tLng},${tLat}?overview=full&geometries=geojson`;
      const osrmRes = await fetch(osrmUrl, {
        headers: { 'User-Agent': OSM_USER_AGENT },
        signal: AbortSignal.timeout(7500),
      });

      if (osrmRes.ok) {
        const osrmJson = (await osrmRes.json()) as {
          routes?: Array<{
            distance?: number;
            duration?: number;
            geometry?: { coordinates?: Array<[number, number]> };
          }>;
        };
        const route = osrmJson.routes?.[0];
        const coords = route?.geometry?.coordinates;
        if (Array.isArray(coords) && coords.length > 0) {
          const payload = {
            coordinates: coords.map(([lng, lat]) => [lat, lng] as [number, number]),
            distanceKm: Number(((route?.distance ?? 0) / 1000).toFixed(1)),
            durationMin: Math.round((route?.duration ?? 0) / 60),
            provider: 'OpenStreetMap OSRM',
          };
          directionsCache.set(cacheKey, {
            expiresAt: Date.now() + DIRECTIONS_CACHE_TTL_MS,
            value: payload,
          });
          return res.json(payload);
        }
      }
    } catch (osrmErr) {
      console.warn('OSRM routing timeout/error, using direct estimate:', osrmErr);
    }

    const straightKm = haversineDistanceKm(fLat, fLng, tLat, tLng);
    return res.json({
      coordinates: [
        [fLat, fLng],
        [tLat, tLng],
      ],
      distanceKm: Number(straightKm.toFixed(1)),
      durationMin: Math.max(1, Math.round((straightKm / 35) * 60)),
      provider: 'Direct Estimate',
    });
  } catch (error) {
    console.error('Directions API proxy error:', error);
    res.status(500).json({ error: 'Unable to compute directions right now.' });
  }
});

const TALUK_DISPLAY_PART_RE =
  /(?:\b(?:taluk|taluka|taluku)\b|ತಾಲೂಕು|ತಾಲ್ಲೂಕು|तालुका|तालुक|তালুক|তালুকা|તાલુકો|તાલુકા|తాలూకా|தாலுகா|താലൂക്ക്|ତାଲୁକ|ତାଲୁକା|ਤਾਲੁਕਾ)/i;

function stripTalukPartsFromLocation(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const cleaned = trimmed
    .split(',')
    .map((p) => p.trim())
    .filter((p) => Boolean(p) && !TALUK_DISPLAY_PART_RE.test(p));
  const deduped: string[] = [];
  const seen = new Set<string>();
  for (const part of cleaned) {
    const key = part.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      deduped.push(part);
    }
  }
  return deduped.length > 0 ? deduped.join(', ') : trimmed;
}

function formatNominatimDisplayName(
  item: {
    display_name?: string;
    name?: string;
    type?: string;
    addresstype?: string;
    address?: Record<string, string>;
  },
  fallback: string,
  includeTaluk = true
): string {
  const addr = item.address || {};
  const addrType = (item.addresstype || item.type || '').toLowerCase();
  const isSettlement = [
    'city',
    'town',
    'village',
    'hamlet',
    'municipality',
    'administrative',
    'state_district',
    'county',
    'state',
  ].includes(addrType);
  const settlementName = addr.village || addr.town || addr.city || addr.hamlet || '';
  const rawName = item.name && (includeTaluk || !TALUK_DISPLAY_PART_RE.test(item.name)) ? item.name : '';
  const countyFallback = includeTaluk || !TALUK_DISPLAY_PART_RE.test(addr.county || '') ? addr.county || '' : '';
  const locality = isSettlement
    ? rawName || settlementName || addr.suburb || countyFallback || ''
    : settlementName || rawName || addr.suburb || addr.locality || countyFallback || '';
  const district = addr.state_district || (includeTaluk ? addr.county || '' : countyFallback);
  const state = addr.state || '';
  const country = addr.country || 'India';
  const parts = [locality, district !== locality ? district : '', state, country]
    .map((p) => p.trim())
    .filter((p) => Boolean(p) && (includeTaluk || !TALUK_DISPLAY_PART_RE.test(p)));

  if (parts.length > 0) {
    return Array.from(new Set(parts)).join(', ');
  }
  const rawFallback = item.display_name || fallback;
  return includeTaluk ? rawFallback : stripTalukPartsFromLocation(rawFallback);
}

type NominatimSearchResultItem = {
  lat?: string;
  lon?: string;
  boundingbox?: [string, string, string, string];
  display_name?: string;
  name?: string;
  category?: string;
  type?: string;
  addresstype?: string;
  importance?: number;
  address?: Record<string, string>;
};

function normalizeGeoToken(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(
      /\b(grama?\s+panchayat|panchayat|taluka?|tehsil|mandal|hobli|block|district|dist\.?|subdistrict|division|city|town|village|india)\b/g,
      ' '
    )
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function geoLevenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  const curr = new Array<number>(b.length + 1);
  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
  }
  return prev[b.length];
}

function geoTokenSimilarity(aRaw: string, bRaw: string): number {
  const a = normalizeGeoToken(aRaw);
  const b = normalizeGeoToken(bRaw);
  if (!a || !b) return 0;
  if (a === b) return 1;
  const maxLen = Math.max(a.length, b.length);
  const levSim = 1 - geoLevenshteinDistance(a, b) / maxLen;
  const skel = (s: string) =>
    s
      .replace(/kh/g, 'k')
      .replace(/gh/g, 'g')
      .replace(/bh/g, 'b')
      .replace(/dh/g, 'd')
      .replace(/th/g, 't')
      .replace(/ph/g, 'f')
      .replace(/sh/g, 's')
      .replace(/ch/g, 'c')
      .replace(/oo/g, 'u')
      .replace(/ee/g, 'i')
      .replace(/(.)\1+/g, '$1')
      .replace(/[aeiou]/g, '');
  const skelA = skel(a);
  const skelB = skel(b);
  if (skelA.length >= 3 && skelA === skelB) {
    return Math.max(levSim, 0.88);
  }
  if (a.startsWith(b) || b.startsWith(a)) {
    const minLen = Math.min(a.length, b.length);
    const ratio = minLen / maxLen;
    if (ratio >= 0.72) {
      return Math.max(levSim, 0.82);
    }
  }
  return levSim;
}

function isNonSettlementGeoFeature(r: NominatimSearchResultItem): boolean {
  const resultType = (r.addresstype || r.type || '').toLowerCase();
  const resultCat = (r.category || '').toLowerCase();
  const resultName = (r.name || r.display_name?.split(',')[0] || '').toLowerCase();
  return (
    ['railway', 'highway', 'waterway', 'healthcare'].includes(resultCat) ||
    ['railway', 'station', 'halt', 'bus_stop', 'clinic', 'hospital', 'pharmacy', 'doctors', 'school'].includes(resultType) ||
    /\b(railway station|junction|halt|bus stop|bus stand|health centre|primary health|hospital|clinic|medical)\b/i.test(resultName)
  );
}

function scoreNominatimCandidate(
  r: NominatimSearchResultItem,
  opts: {
    primaryToken: string;
    districtHints: string[];
    stateHint: string;
    regionHint: string;
    candidateHadDistrict: boolean;
  }
): { score: number; districtConflict: boolean; nameSimilarity: number; isInfra: boolean } {
  const addr = r.address || {};
  const resultName = r.name || r.display_name?.split(',')[0] || '';
  const resultType = (r.addresstype || r.type || '').toLowerCase();
  const resultCat = (r.category || '').toLowerCase();
  const isInfra = isNonSettlementGeoFeature(r);

  let score = 0;
  const nameSim = opts.primaryToken ? geoTokenSimilarity(opts.primaryToken, resultName) : 0.5;
  if (nameSim >= 0.99) score += 130;
  else if (nameSim >= 0.78) score += 90;
  else if (nameSim >= 0.6) score += 45;
  else score -= 45;

  const addrDistrict = normalizeGeoToken(
    addr.state_district || addr.county || addr.district || ''
  );
  const addrState = normalizeGeoToken(addr.state || '');
  const displayLower = normalizeGeoToken(r.display_name || '');

  let districtConflict = false;
  if (opts.districtHints.length > 0) {
    const anyDistrictMatch = opts.districtHints.some((hint) => {
      const normHint = normalizeGeoToken(hint);
      if (!normHint) return false;
      return (
        geoTokenSimilarity(normHint, addrDistrict) >= 0.78 ||
        geoTokenSimilarity(normHint, addr.city || '') >= 0.82 ||
        geoTokenSimilarity(normHint, addr.town || '') >= 0.82 ||
        displayLower.includes(normHint)
      );
    });
    if (anyDistrictMatch) {
      score += 110;
    } else if (addrDistrict && !opts.candidateHadDistrict) {
      score -= 220;
      districtConflict = true;
    } else if (addrDistrict) {
      score -= 30;
    }
  } else if (opts.regionHint) {
    const normRegion = normalizeGeoToken(opts.regionHint);
    if (
      geoTokenSimilarity(normRegion, addrState) >= 0.78 ||
      geoTokenSimilarity(normRegion, addrDistrict) >= 0.78 ||
      displayLower.includes(normRegion)
    ) {
      score += 75;
    } else if (addrState) {
      score -= 120;
    }
  }

  if (opts.stateHint) {
    const normState = normalizeGeoToken(opts.stateHint);
    if (geoTokenSimilarity(normState, addrState) >= 0.78 || displayLower.includes(normState)) {
      score += 55;
    } else if (addrState) {
      score -= 130;
    }
  }

  if (isInfra) {
    score -= 140;
  } else if (['city', 'town', 'municipality', 'village', 'hamlet'].includes(resultType)) {
    score += 50;
  } else if (
    resultCat === 'boundary' ||
    ['administrative', 'state_district', 'county', 'state'].includes(resultType)
  ) {
    score += 22;
  } else if (['suburb', 'locality'].includes(resultType)) {
    score += 12;
  } else if (['quarter', 'neighbourhood', 'building', 'residential', 'apartments', 'house'].includes(resultType)) {
    score -= 30;
  }

  score += Math.min(15, Number(r.importance || 0) * 15);

  return { score, districtConflict, nameSimilarity: nameSim, isInfra };
}

async function queryNominatimRaw(
  queryStr: string,
  viewbox?: string
): Promise<{ ok: boolean; status: number; results: NominatimSearchResultItem[] }> {
  try {
    await waitForNominatimSlot();
    const url = new URL('https://nominatim.openstreetmap.org/search');
    url.searchParams.set('format', 'jsonv2');
    url.searchParams.set('addressdetails', '1');
    url.searchParams.set('countrycodes', 'in');
    url.searchParams.set('limit', '10');
    if (viewbox) {
      url.searchParams.set('viewbox', viewbox);
      url.searchParams.set('bounded', '1');
    }
    if (/^\d{6}$/.test(queryStr)) {
      url.searchParams.set('postalcode', queryStr);
    } else {
      url.searchParams.set('q', queryStr);
    }

    const geoRes = await fetch(url.toString(), {
      headers: {
        'User-Agent': OSM_USER_AGENT,
        'Accept-Language': 'en',
      },
      signal: AbortSignal.timeout(8000),
    });

    if (geoRes.status === 429) {
      return { ok: false, status: 429, results: [] };
    }
    if (!geoRes.ok) {
      return {
        ok: false,
        status: geoRes.status >= 400 && geoRes.status < 500 ? geoRes.status : 502,
        results: [],
      };
    }
    const results = (await geoRes.json().catch(() => [])) as NominatimSearchResultItem[];
    return { ok: true, status: 200, results: Array.isArray(results) ? results : [] };
  } catch {
    return { ok: false, status: 503, results: [] };
  }
}

async function resolveCoordinatesWithNominatim(opts: {
  locationParam: string;
  rawLat: number;
  rawLng: number;
  lang: SupportedLang;
  includeTaluk?: boolean;
}): Promise<
  | { ok: true; latitude: number; longitude: number; locationName: string }
  | { ok: false; status: number; error: string }
> {
  const { locationParam, rawLat, rawLng, includeTaluk = true } = opts;

  if (Number.isFinite(rawLat) && Number.isFinite(rawLng)) {
    const revKey = `rev3:${includeTaluk ? 't1' : 't0'}:${rawLat.toFixed(4)},${rawLng.toFixed(4)}`;
    const cached = nominatimCache.get(revKey);
    if (cached && cached.expiresAt > Date.now()) {
      return { ok: true, latitude: rawLat, longitude: rawLng, locationName: cached.value.locationName };
    }

    const pending = nominatimInFlight.get(revKey);
    if (pending) {
      const resolvedPending = await pending;
      if (resolvedPending.ok) {
        return {
          ok: true,
          latitude: rawLat,
          longitude: rawLng,
          locationName: resolvedPending.locationName,
        };
      }
      return resolvedPending;
    }

    const task = (async () => {
      const coordFallback = `Map Coordinates (${rawLat.toFixed(4)}, ${rawLng.toFixed(4)})`;
      let locationName = coordFallback;
      let resolvedFromProvider = false;

      const queryReverseZoom = async (zoomLevel: number) => {
        await waitForNominatimSlot();
        const revUrl = new URL('https://nominatim.openstreetmap.org/reverse');
        revUrl.searchParams.set('format', 'jsonv2');
        revUrl.searchParams.set('addressdetails', '1');
        revUrl.searchParams.set('lat', String(rawLat));
        revUrl.searchParams.set('lon', String(rawLng));
        revUrl.searchParams.set('zoom', String(zoomLevel));

        const revRes = await fetch(revUrl.toString(), {
          headers: {
            'User-Agent': OSM_USER_AGENT,
            'Accept-Language': 'en',
          },
          signal: AbortSignal.timeout(7000),
        });
        if (!revRes.ok) return null;
        return (await revRes.json().catch(() => null)) as {
          display_name?: string;
          name?: string;
          type?: string;
          addresstype?: string;
          address?: Record<string, string>;
        } | null;
      };

      try {
        let revData = await queryReverseZoom(16);
        const addr16 = revData?.address || {};
        const hasSettlement = Boolean(
          addr16.village || addr16.town || addr16.city || addr16.hamlet || addr16.municipality
        );
        if (!hasSettlement) {
          const rev14 = await queryReverseZoom(14);
          if (rev14 && (rev14.display_name || rev14.address)) {
            revData = {
              ...rev14,
              address: {
                ...(rev14.address || {}),
                ...(addr16.county && !rev14.address?.county ? { county: addr16.county } : {}),
                ...(addr16.state_district && !rev14.address?.state_district
                  ? { state_district: addr16.state_district }
                  : {}),
                ...(addr16.state && !rev14.address?.state ? { state: addr16.state } : {}),
              },
            };
          }
        }
        if (revData && (revData.display_name || revData.address)) {
          locationName = formatNominatimDisplayName(revData, coordFallback, includeTaluk);
          resolvedFromProvider = locationName !== coordFallback;
        }
      } catch {
        // Fall through to Photon reverse geocode
      }

      if (!resolvedFromProvider) {
        try {
          const photonRevUrl = `https://photon.komoot.io/reverse?lat=${encodeURIComponent(
            String(rawLat)
          )}&lon=${encodeURIComponent(String(rawLng))}&lang=en`;
          const phRes = await fetch(photonRevUrl, {
            headers: { 'User-Agent': OSM_USER_AGENT },
            signal: AbortSignal.timeout(4500),
          });
          if (phRes.ok) {
            const phJson = (await phRes.json().catch(() => ({}))) as {
              features?: Array<{
                properties?: {
                  name?: string;
                  city?: string;
                  town?: string;
                  village?: string;
                  locality?: string;
                  county?: string;
                  district?: string;
                  state?: string;
                  country?: string;
                };
              }>;
            };
            const p = phJson.features?.[0]?.properties;
            if (p) {
              const locality = p.village || p.town || p.city || p.locality || p.name || '';
              const taluk = includeTaluk ? p.county || '' : '';
              const district = p.district || '';
              const parts = [
                locality,
                taluk &&
                taluk.toLowerCase() !== locality.toLowerCase() &&
                taluk.toLowerCase() !== district.toLowerCase()
                  ? taluk
                  : '',
                district && district.toLowerCase() !== locality.toLowerCase() ? district : '',
                p.state || '',
                p.country || 'India',
              ]
                .map((s) => s.trim())
                .filter((s) => Boolean(s) && (includeTaluk || !TALUK_DISPLAY_PART_RE.test(s)));
              if (parts.length > 0) {
                locationName = Array.from(new Set(parts)).join(', ');
                resolvedFromProvider = true;
              }
            }
          }
        } catch {
          // Retain coordinate fallback so GPS weather still loads
        }
      }

      if (resolvedFromProvider && NON_ENGLISH_SCRIPT_RE.test(locationName)) {
        const enMap = await translateBatchServerSafe('en', [locationName]).catch(
          () => ({} as Record<string, string>)
        );
        if (enMap[locationName]?.trim()) {
          locationName = enMap[locationName].trim();
        }
      }

      const value = { latitude: rawLat, longitude: rawLng, locationName };
      if (resolvedFromProvider) {
        nominatimCache.set(revKey, { expiresAt: Date.now() + NOMINATIM_CACHE_TTL_MS, value });
      }
      return { ok: true as const, ...value };
    })().finally(() => {
      nominatimInFlight.delete(revKey);
    });

    nominatimInFlight.set(revKey, task);
    return task;
  }

  let normalizedQuery = locationParam.replace(/\s*,\s*/g, ', ').replace(/\s+/g, ' ').trim();
  const fwdKey = `fwd2:${includeTaluk ? 't1' : 't0'}:${normalizedQuery.toLowerCase()}`;
  const cached = nominatimCache.get(fwdKey);
  if (cached && cached.expiresAt > Date.now()) {
    return { ok: true, ...cached.value };
  }

  const pending = nominatimInFlight.get(fwdKey);
  if (pending) return pending;

  const task = (async () => {
    const parseQueryParts = (qStr: string) => {
      const noIndia = qStr.replace(/,\s*india$/i, '').trim();
      const stripped = noIndia
        .replace(/\b(grama?\s+panchayat|panchayat|taluka?|tehsil|mandal|hobli|block|dist\.?)\b/gi, '')
        .replace(/\s*,\s*,+/g, ', ')
        .replace(/\s+/g, ' ')
        .replace(/^,\s*|\s*,$/g, '')
        .trim();
      const parts = (stripped || noIndia)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const primaryToken = parts[0] || '';
      const districtHints = parts.length >= 3 ? parts.slice(1, -1) : [];
      const stateHint = parts.length >= 3 ? parts[parts.length - 1] : '';
      const regionHint = parts.length === 2 ? parts[1] : '';
      return { noIndia, stripped, parts, primaryToken, districtHints, stateHint, regionHint };
    };

    const runGeocodeForQuery = async (qStr: string) => {
      const { noIndia, stripped, parts, primaryToken, districtHints, stateHint, regionHint } =
        parseQueryParts(qStr);

      const stagedCandidates: Array<{ q: string; hadDistrict: boolean }> = [];
      const pushStage = (q: string, hadDistrict: boolean) => {
        const clean = q.trim();
        if (clean && !stagedCandidates.some((c) => c.q === clean)) {
          stagedCandidates.push({ q: clean, hadDistrict });
        }
      };

      pushStage(qStr, districtHints.length > 0);
      if (noIndia && noIndia !== qStr) pushStage(noIndia, districtHints.length > 0);
      if (stripped && stripped !== noIndia) pushStage(stripped, districtHints.length > 0);
      if (parts.length >= 3) {
        pushStage(`${parts[0]}, ${parts[parts.length - 2]}`, true);
      }

      // Spelling/South-Indian suffix variant for rural places (e.g. Halagur <-> Halaguru)
      if (primaryToken && /^[a-z\s]+$/i.test(primaryToken) && primaryToken.length >= 4) {
        const altPrimary = /[bcdfghjklmnpqrstvwxyz]$/i.test(primaryToken)
          ? `${primaryToken}u`
          : primaryToken.endsWith('u') || primaryToken.endsWith('a')
          ? primaryToken.slice(0, -1)
          : '';
        if (altPrimary) {
          const tail = parts.slice(1).join(', ');
          pushStage(tail ? `${altPrimary}, ${tail}` : altPrimary, districtHints.length > 0);
        }
      }

      if (parts.length >= 3) {
        pushStage(`${parts[0]}, ${parts[parts.length - 1]}`, false);
      }

      let bestMatch: NominatimSearchResultItem | null = null;
      let bestScore = -Infinity;
      let districtFallbackResult: NominatimSearchResultItem | null = null;

      for (const candidate of stagedCandidates) {
        const resp = await queryNominatimRaw(candidate.q);
        if (!resp.ok) {
          return {
            ok: false as const,
            status: resp.status,
            error:
              resp.status === 429
                ? 'Location search rate limit reached. Please wait a moment and try again.'
                : 'Unable to resolve the requested location via Nominatim.',
          };
        }

        const results = resp.results;
        if (results.length > 0) {
          const ranked = results
            .map((r) => ({
              item: r,
              ...scoreNominatimCandidate(r, {
                primaryToken,
                districtHints,
                stateHint,
                regionHint,
                candidateHadDistrict: candidate.hadDistrict,
              }),
            }))
            .sort((a, b) => b.score - a.score);

          const top = ranked[0];

          // Handle phonetic district spelling variant like "Khurda, Odisha" -> railway + town Jatani in "Khordha"
          const districtAlias = top.item.address?.state_district;
          if (
            (top.isInfra || top.nameSimilarity < 0.72) &&
            districtAlias &&
            geoTokenSimilarity(primaryToken, districtAlias) >= 0.72
          ) {
            const aliasQuery = `${districtAlias}, ${stateHint || regionHint || top.item.address?.state || 'India'}`;
            const aliasResp = await queryNominatimRaw(aliasQuery);
            if (aliasResp.ok && aliasResp.results.length > 0) {
              const aliasRanked = aliasResp.results
                .map((r) => ({
                  item: r,
                  ...scoreNominatimCandidate(r, {
                    primaryToken: districtAlias,
                    districtHints,
                    stateHint: stateHint || regionHint,
                    regionHint,
                    candidateHadDistrict: true,
                  }),
                }))
                .sort((a, b) => b.score - a.score);
              if (aliasRanked[0] && aliasRanked[0].score > 0) {
                return { ok: true as const, item: aliasRanked[0].item };
              }
            }
          }

          if (!top.districtConflict && !top.isInfra && top.score > 20) {
            if (top.score > bestScore) {
              bestScore = top.score;
              bestMatch = top.item;
            }
            if (top.score >= 120) {
              return { ok: true as const, item: top.item };
            }
          }
        }
      }

      // If village inside specified district wasn't matched directly, check bounded district lookup + Open-Meteo GeoNames
      if (!bestMatch && districtHints.length > 0) {
        const districtQuery = `${districtHints.join(', ')}, ${stateHint || 'India'}`;
        const distResp = await queryNominatimRaw(districtQuery);
        if (distResp.ok && distResp.results.length > 0) {
          districtFallbackResult = distResp.results[0];
          const bb = districtFallbackResult.boundingbox;
          if (bb && bb.length === 4) {
            const south = Number(bb[0]) - 0.02;
            const north = Number(bb[1]) + 0.02;
            const west = Number(bb[2]) - 0.02;
            const east = Number(bb[3]) + 0.02;
            const viewbox = `${west.toFixed(4)},${north.toFixed(4)},${east.toFixed(4)},${south.toFixed(4)}`;
            const boundedResp = await queryNominatimRaw(primaryToken, viewbox);
            if (boundedResp.ok && boundedResp.results.length > 0) {
              const boundedRanked = boundedResp.results
                .filter((r) => !isNonSettlementGeoFeature(r))
                .map((r) => ({
                  item: r,
                  ...scoreNominatimCandidate(r, {
                    primaryToken,
                    districtHints,
                    stateHint,
                    regionHint,
                    candidateHadDistrict: false,
                  }),
                }))
                .sort((a, b) => b.score - a.score);
              if (boundedRanked[0] && !boundedRanked[0].districtConflict && boundedRanked[0].score > 60) {
                return { ok: true as const, item: boundedRanked[0].item };
              }
            }
          }
        }

        // Try Open-Meteo GeoNames village lookup scoped strictly to requested district & state
        try {
          const omRes = await fetch(
            `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(primaryToken)}&count=20&language=en&format=json&countryCode=IN`,
            { signal: AbortSignal.timeout(5000) }
          );
          if (omRes.ok) {
            const omJson = (await omRes.json().catch(() => ({}))) as {
              results?: Array<{
                name?: string;
                admin1?: string;
                admin2?: string;
                admin3?: string;
                latitude?: number;
                longitude?: number;
              }>;
            };
            const omHit = (omJson.results || []).find((entry) => {
              const dOk = districtHints.some(
                (h) =>
                  geoTokenSimilarity(h, entry.admin2 || '') >= 0.78 ||
                  geoTokenSimilarity(h, entry.admin3 || '') >= 0.78
              );
              const sOk = !stateHint || geoTokenSimilarity(stateHint, entry.admin1 || '') >= 0.78;
              return dOk && sOk && Number.isFinite(entry.latitude) && Number.isFinite(entry.longitude);
            });
            if (omHit && omHit.latitude !== undefined && omHit.longitude !== undefined) {
              return {
                ok: true as const,
                item: {
                  lat: String(omHit.latitude),
                  lon: String(omHit.longitude),
                  name: omHit.name || primaryToken,
                  address: {
                    village: omHit.name || primaryToken,
                    state_district: (omHit.admin2 || districtHints[0] || '').replace(/\s+district$/i, ''),
                    state: omHit.admin1 || stateHint,
                    country: 'India',
                  },
                },
              };
            }
          }
        } catch {
          // Ignore Open-Meteo fallback failure
        }

        // Fall back honestly to the specified District, State (instead of jumping to a wrong district hundreds of km away!)
        if (districtFallbackResult) {
          return { ok: true as const, item: districtFallbackResult };
        }
      }

      if (bestMatch) {
        return { ok: true as const, item: bestMatch };
      }

      if (primaryToken) {
        try {
          const omRes = await fetch(
            `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(primaryToken)}&count=15&language=en&format=json&countryCode=IN`,
            { signal: AbortSignal.timeout(5000) }
          );
          if (omRes.ok) {
            const omJson = (await omRes.json().catch(() => ({}))) as {
              results?: Array<{
                name?: string;
                admin1?: string;
                admin2?: string;
                admin3?: string;
                latitude?: number;
                longitude?: number;
              }>;
            };
            const regionOrState = stateHint || regionHint;
            const omHit = (omJson.results || []).find((entry) => {
              if (!Number.isFinite(entry.latitude) || !Number.isFinite(entry.longitude)) return false;
              if (!regionOrState) {
                return geoTokenSimilarity(primaryToken, entry.name || '') >= 0.78;
              }
              return (
                geoTokenSimilarity(regionOrState, entry.admin1 || '') >= 0.78 ||
                geoTokenSimilarity(regionOrState, entry.admin2 || '') >= 0.78
              );
            });
            if (omHit && omHit.latitude !== undefined && omHit.longitude !== undefined) {
              return {
                ok: true as const,
                item: {
                  lat: String(omHit.latitude),
                  lon: String(omHit.longitude),
                  name: omHit.name || primaryToken,
                  address: {
                    village: omHit.name || primaryToken,
                    state_district: (omHit.admin2 || '').replace(/\s+district$/i, ''),
                    state: omHit.admin1 || stateHint || regionHint,
                    country: 'India',
                  },
                },
              };
            }
          }
        } catch {
          // Ignore Open-Meteo fallback failure
        }
      }

      return { ok: false as const, status: 404, error: '' };
    };

    let resolved = await runGeocodeForQuery(normalizedQuery);

    // If regional script input returned no match in OSM, transliterate/translate to English and retry
    if (!resolved.ok && resolved.status === 404 && NON_ENGLISH_SCRIPT_RE.test(normalizedQuery)) {
      const trMap = await translateBatchServerSafe('en', [normalizedQuery]).catch(
        () => ({} as Record<string, string>)
      );
      const enCandidate = (trMap[normalizedQuery] || '').trim();
      if (enCandidate && enCandidate !== normalizedQuery) {
        resolved = await runGeocodeForQuery(enCandidate);
      }
    }

    if (!resolved.ok) {
      return {
        ok: false as const,
        status: resolved.status || 404,
        error:
          resolved.error ||
          `Location "${locationParam}" was not found. Try entering Village/Gram Panchayat, District, and State (e.g., Haliyal, Karnataka, India).`,
      };
    }

    const parsedLat = Number(resolved.item.lat);
    const parsedLon = Number(resolved.item.lon);
    if (!Number.isFinite(parsedLat) || !Number.isFinite(parsedLon)) {
      return {
        ok: false as const,
        status: 404,
        error: `Location "${locationParam}" was not found. Try entering Village/Gram Panchayat, District, and State (e.g., Haliyal, Karnataka, India).`,
      };
    }

    const value = {
      latitude: parsedLat,
      longitude: parsedLon,
      locationName: formatNominatimDisplayName(resolved.item, normalizedQuery, includeTaluk),
    };
    nominatimCache.set(fwdKey, {
      expiresAt: Date.now() + NOMINATIM_CACHE_TTL_MS,
      value,
    });
    return { ok: true as const, ...value };
  })().finally(() => {
    nominatimInFlight.delete(fwdKey);
  });

  nominatimInFlight.set(fwdKey, task);
  return task;
}

// Dedicated Nominatim Geocode endpoint
app.get('/api/maps/geocode', async (req, res) => {
  try {
    const lang = normalizeLang(req.query.lang);
    const rawLat = req.query.lat !== undefined ? Number(req.query.lat) : NaN;
    const rawLng = req.query.lng !== undefined ? Number(req.query.lng) : NaN;
    const locationParam =
      typeof req.query.location === 'string' && req.query.location.trim()
        ? req.query.location.trim()
        : '';

    if (!locationParam && (!Number.isFinite(rawLat) || !Number.isFinite(rawLng))) {
      return res.status(400).json({ error: 'Please enter a village, town, district, or state name.' });
    }

    const geo = await resolveCoordinatesWithNominatim({
      locationParam,
      rawLat,
      rawLng,
      lang,
      includeTaluk: false,
    });

    if (!geo.ok) {
      let errMsg = geo.error;
      if (lang !== 'en') {
        const trErr = await translateBatchServerSafe(lang, [errMsg]).catch(
          () => ({} as Record<string, string>)
        );
        errMsg = trErr[errMsg] || errMsg;
      }
      return res.status(geo.status).json({ error: errMsg });
    }

    const cleanCanonicalName = stripTalukPartsFromLocation(geo.locationName);
    let localizedName = cleanCanonicalName;
    if (lang !== 'en' || hasWrongIndianScript(localizedName, lang)) {
      const trMap = await translateBatchServerSafe(lang, [localizedName]);
      localizedName = stripTalukPartsFromLocation(trMap[localizedName] || localizedName);
    }

    res.json({
      latitude: geo.latitude,
      longitude: geo.longitude,
      locationName: localizedName,
      canonicalLocationName: cleanCanonicalName,
    });
  } catch (error) {
    console.error('Nominatim Geocode API error:', error);
    res.status(500).json({ error: 'Unable to resolve location coordinates right now.' });
  }
});

function degreesToCardinal(deg?: number): string {
  if (typeof deg !== 'number' || !Number.isFinite(deg)) return 'Calm';
  const dirs = ['North', 'Northeast', 'East', 'Southeast', 'South', 'Southwest', 'West', 'Northwest'];
  return dirs[Math.round(((deg % 360) + 360) % 360 / 45) % 8];
}

async function fetchOpenWeatherReport(opts: {
  owmKey: string;
  latitude: number;
  longitude: number;
  locationName: string;
  lang: SupportedLang;
}) {
  const { owmKey, latitude, longitude, locationName, lang } = opts;
  const owmLang = lang === 'hi' ? 'hi' : 'en';
  const [currRes, fcRes] = await Promise.all([
    fetch(
      `https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&units=metric&lang=${owmLang}&appid=${encodeURIComponent(owmKey)}`,
      { signal: AbortSignal.timeout(7500) }
    ),
    fetch(
      `https://api.openweathermap.org/data/2.5/forecast?lat=${latitude}&lon=${longitude}&units=metric&lang=${owmLang}&appid=${encodeURIComponent(owmKey)}`,
      { signal: AbortSignal.timeout(7500) }
    ),
  ]);

  const currJson = (await currRes.json().catch(() => ({}))) as {
    cod?: number | string;
    message?: string;
    dt?: number;
    sys?: { sunrise?: number; sunset?: number };
    main?: { temp?: number; feels_like?: number; humidity?: number };
    wind?: { speed?: number; deg?: number };
    clouds?: { all?: number };
    rain?: { '1h'?: number; '3h'?: number };
    weather?: Array<{ id?: number; main?: string; description?: string; icon?: string }>;
  };
  const fcJson = (await fcRes.json().catch(() => ({}))) as {
    list?: Array<{
      dt?: number;
      main?: { temp?: number; temp_max?: number; temp_min?: number };
      weather?: Array<{ id?: number; description?: string; icon?: string }>;
      wind?: { speed?: number };
      pop?: number;
      rain?: { '3h'?: number };
    }>;
  };

  if (!currRes.ok) {
    return {
      ok: false as const,
      status: currRes.status === 401 ? 502 : currRes.status,
      error: currJson?.message || 'OpenWeatherMap API request failed.',
    };
  }

  const temperatureC = currJson.main?.temp ?? null;
  const feelsLikeC = currJson.main?.feels_like ?? null;
  const humidity = currJson.main?.humidity ?? null;
  const windSpeedKmh =
    typeof currJson.wind?.speed === 'number' ? Math.round(currJson.wind.speed * 3.6) : null;
  const windDirection = degreesToCardinal(currJson.wind?.deg);
  const precipitationMm = currJson.rain?.['1h'] ?? currJson.rain?.['3h'] ?? 0;
  const cloudCover = currJson.clouds?.all ?? null;
  const firstFcPop = fcJson.list?.[0]?.pop;
  const rainProbability = typeof firstFcPop === 'number' ? Math.round(firstFcPop * 100) : precipitationMm > 0 ? 60 : 0;
  const condId = currJson.weather?.[0]?.id ?? 800;
  const thunderstormProbability = condId >= 200 && condId < 300 ? 75 : 0;
  const rawDesc = currJson.weather?.[0]?.description || 'Clear';
  const conditionText = rawDesc.charAt(0).toUpperCase() + rawDesc.slice(1);
  const iconCode = currJson.weather?.[0]?.icon;
  const iconUri = iconCode ? `https://openweathermap.org/img/wn/${iconCode}@2x.png` : null;
  const nowSec = currJson.dt ?? Math.floor(Date.now() / 1000);
  const isDaytime =
    currJson.sys?.sunrise && currJson.sys?.sunset
      ? nowSec >= currJson.sys.sunrise && nowSec <= currJson.sys.sunset
      : true;

  const advisories = buildWeatherAdvisories(
    {
      temperatureC,
      humidity,
      windSpeedKmh,
      rainProbability,
      precipitationMm,
      uvIndex: null,
      thunderstormProbability,
    },
    lang
  );

  const localeTag = getLanguageMeta(lang).speechLocale;
  const formatSafeDate = (dt: Date, opts: Intl.DateTimeFormatOptions) => {
    try {
      return dt.toLocaleDateString(localeTag, opts);
    } catch {
      return dt.toLocaleDateString('en-IN', opts);
    }
  };
  const list = Array.isArray(fcJson.list) ? fcJson.list : [];

  const hourly = list.slice(0, 8).map((item) => {
    const dt = new Date((item.dt ?? 0) * 1000);
    let timeLabel = '';
    try {
      timeLabel = new Intl.DateTimeFormat('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
        timeZone: 'Asia/Kolkata',
      })
        .format(dt)
        .replace(/:00\s/, ' ');
    } catch {
      const hr = dt.getUTCHours();
      const suffix = hr >= 12 ? 'PM' : 'AM';
      const hr12 = hr % 12 === 0 ? 12 : hr % 12;
      timeLabel = `${hr12} ${suffix}`;
    }
    const desc = item.weather?.[0]?.description || 'Clear';
    return {
      timeLabel,
      temperatureC: item.main?.temp ?? null,
      conditionText: desc.charAt(0).toUpperCase() + desc.slice(1),
      iconUri: item.weather?.[0]?.icon
        ? `https://openweathermap.org/img/wn/${item.weather[0].icon}@2x.png`
        : null,
      rainProbability: typeof item.pop === 'number' ? Math.round(item.pop * 100) : 0,
      windKmh: typeof item.wind?.speed === 'number' ? Math.round(item.wind.speed * 3.6) : null,
    };
  });

  const dayMap = new Map<
    string,
    {
      dt: Date;
      maxTemps: number[];
      minTemps: number[];
      pops: number[];
      rainMms: number[];
      winds: number[];
      conditionText: string;
      iconUri: string | null;
    }
  >();

  for (const item of list) {
    if (!item.dt) continue;
    const dt = new Date(item.dt * 1000);
    let key = '';
    try {
      key = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(dt);
    } catch {
      key = dt.toISOString().slice(0, 10);
    }
    const entry = dayMap.get(key) || {
      dt,
      maxTemps: [],
      minTemps: [],
      pops: [],
      rainMms: [],
      winds: [],
      conditionText: 'Fair',
      iconUri: null,
    };
    if (typeof item.main?.temp_max === 'number') entry.maxTemps.push(item.main.temp_max);
    if (typeof item.main?.temp_min === 'number') entry.minTemps.push(item.main.temp_min);
    if (typeof item.pop === 'number') entry.pops.push(Math.round(item.pop * 100));
    if (typeof item.rain?.['3h'] === 'number') entry.rainMms.push(item.rain['3h']);
    if (typeof item.wind?.speed === 'number') entry.winds.push(Math.round(item.wind.speed * 3.6));
    const istHour = Number(
      new Intl.DateTimeFormat('en-US', {
        hour: 'numeric',
        hour12: false,
        timeZone: 'Asia/Kolkata',
      }).format(dt)
    );
    if (item.weather?.[0]?.description && ((istHour >= 11 && istHour <= 15) || entry.conditionText === 'Fair')) {
      const desc = item.weather[0].description;
      entry.conditionText = desc.charAt(0).toUpperCase() + desc.slice(1);
      entry.iconUri = item.weather[0].icon
        ? `https://openweathermap.org/img/wn/${item.weather[0].icon}@2x.png`
        : entry.iconUri;
    }
    dayMap.set(key, entry);
  }

  const daily = Array.from(dayMap.values())
    .slice(0, 5)
    .map((d, idx) => ({
      dateLabel: formatSafeDate(d.dt, {
        day: 'numeric',
        month: 'short',
        timeZone: 'Asia/Kolkata',
      }),
      dayName:
        idx === 0
          ? trServerTemplate(lang, 'Today', undefined, 'आज', 'ಇಂದು')
          : formatSafeDate(d.dt, { weekday: 'short', timeZone: 'Asia/Kolkata' }),
      conditionText: d.conditionText,
      iconUri: d.iconUri,
      maxTempC: d.maxTemps.length ? Math.max(...d.maxTemps) : null,
      minTempC: d.minTemps.length ? Math.min(...d.minTemps) : null,
      rainProbability: d.pops.length ? Math.max(...d.pops) : 0,
      precipitationMm: Number(d.rainMms.reduce((a, b) => a + b, 0).toFixed(1)),
      windKmh: d.winds.length ? Math.round(d.winds.reduce((a, b) => a + b, 0) / d.winds.length) : null,
    }));

  return {
    ok: true as const,
    report: {
      locationName,
      latitude,
      longitude,
      observedAt: new Date(nowSec * 1000).toISOString(),
      isDaytime,
      current: {
        temperatureC,
        feelsLikeC,
        humidity,
        windSpeedKmh,
        windDirection,
        rainProbability,
        precipitationMm,
        uvIndex: null as number | null,
        cloudCover,
        thunderstormProbability,
        conditionText,
        iconUri,
      },
      advisories,
      hourly,
      daily,
    },
  };
}

function describeWmoWeatherCode(code?: number, lang: SupportedLang = 'en'): string {
  const table: Array<{ match: (c: number) => boolean; en: string; hi: string; kn: string }> = [
    { match: (c) => c === 0, en: 'Clear sky', hi: 'साफ आसमान', kn: 'ಶುಭ್ರ ಆಕಾಶ' },
    { match: (c) => c === 1, en: 'Mainly clear', hi: 'मुख्यतः साफ', kn: 'ಮುಖ್ಯವಾಗಿ ಶುಭ್ರ' },
    { match: (c) => c === 2, en: 'Partly cloudy', hi: 'आंशिक रूप से बादल', kn: 'ಭಾಗಶಃ ಮೋಡ ಕವಿದ' },
    { match: (c) => c === 3, en: 'Overcast', hi: 'घने बादल', kn: 'ದಟ್ಟ ಮೋಡ' },
    { match: (c) => c === 45 || c === 48, en: 'Foggy', hi: 'कोहरा', kn: 'ಮಂಜು' },
    { match: (c) => c >= 51 && c <= 55, en: 'Drizzle', hi: 'बूंदाबांदी', kn: 'ತುಂತುರು ಮಳೆ' },
    { match: (c) => c >= 61 && c <= 65, en: 'Rain', hi: 'बारिश', kn: 'ಮಳೆ' },
    { match: (c) => c >= 80 && c <= 82, en: 'Rain showers', hi: 'बारिश की बौछारें', kn: 'ಮಳೆಯ ಸುರಿಮಳೆ' },
    { match: (c) => c >= 95, en: 'Thunderstorm', hi: 'आंधी-तूफान', kn: 'ಗುಡುಗು ಸಹಿತ ಮಳೆ' },
  ];
  if (code === undefined || code === null) {
    return trServerTemplate(lang, 'Clear', undefined, 'साफ', 'ಶುಭ್ರ');
  }
  const hit = table.find((row) => row.match(code));
  if (hit) return trServerTemplate(lang, hit.en, undefined, hit.hi, hit.kn);
  return trServerTemplate(lang, 'Fair', undefined, 'सामान्य मौसम', 'ಸಾಮಾನ್ಯ ಹವಾಮಾನ');
}

async function fetchOpenMeteoReport(opts: {
  latitude: number;
  longitude: number;
  locationName: string;
  lang: SupportedLang;
}) {
  const { latitude, longitude, locationName, lang } = opts;
  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.searchParams.set('latitude', String(latitude));
  url.searchParams.set('longitude', String(longitude));
  url.searchParams.set(
    'current',
    'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m'
  );
  url.searchParams.set(
    'hourly',
    'temperature_2m,precipitation_probability,weather_code,wind_speed_10m'
  );
  url.searchParams.set(
    'daily',
    'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,uv_index_max'
  );
  url.searchParams.set('timezone', 'auto');
  url.searchParams.set('forecast_days', '5');

  const res = await fetch(url.toString(), {
    headers: { 'User-Agent': OSM_USER_AGENT },
    signal: AbortSignal.timeout(7500),
  });
  if (!res.ok) {
    return {
      ok: false as const,
      status: res.status,
      error: 'Unable to fetch local weather observations right now.',
    };
  }

  const data = (await res.json().catch(() => ({}))) as {
    utc_offset_seconds?: number;
    current?: {
      time?: string;
      temperature_2m?: number;
      relative_humidity_2m?: number;
      apparent_temperature?: number;
      is_day?: number;
      precipitation?: number;
      weather_code?: number;
      cloud_cover?: number;
      wind_speed_10m?: number;
      wind_direction_10m?: number;
    };
    hourly?: {
      time?: string[];
      temperature_2m?: number[];
      precipitation_probability?: number[];
      weather_code?: number[];
      wind_speed_10m?: number[];
    };
    daily?: {
      time?: string[];
      weather_code?: number[];
      temperature_2m_max?: number[];
      temperature_2m_min?: number[];
      precipitation_sum?: number[];
      precipitation_probability_max?: number[];
      wind_speed_10m_max?: number[];
      uv_index_max?: number[];
    };
  };

  const nowMs = Date.now();
  const utcOffsetMs = (data.utc_offset_seconds ?? 19800) * 1000;
  const hTimes = data.hourly?.time || [];
  let startIdx = hTimes.findIndex((t) => {
    const parsedUtc = Date.parse(t.endsWith('Z') ? t : `${t}Z`);
    return Number.isFinite(parsedUtc) && parsedUtc - utcOffsetMs >= nowMs - 30 * 60 * 1000;
  });
  if (startIdx < 0) startIdx = 0;

  const c = data.current || {};
  const temperatureC = typeof c.temperature_2m === 'number' ? c.temperature_2m : null;
  const feelsLikeC = typeof c.apparent_temperature === 'number' ? c.apparent_temperature : null;
  const humidity = typeof c.relative_humidity_2m === 'number' ? c.relative_humidity_2m : null;
  const windSpeedKmh = typeof c.wind_speed_10m === 'number' ? Math.round(c.wind_speed_10m) : null;
  const windDirection = degreesToCardinal(c.wind_direction_10m);
  const precipitationMm = typeof c.precipitation === 'number' ? c.precipitation : 0;
  const cloudCover = typeof c.cloud_cover === 'number' ? c.cloud_cover : null;
  const rainProbability =
    data.hourly?.precipitation_probability?.[startIdx] ?? (precipitationMm > 0 ? 60 : 0);
  const uvIndex = typeof data.daily?.uv_index_max?.[0] === 'number' ? data.daily.uv_index_max[0] : null;
  const thunderstormProbability =
    (c.weather_code ?? 0) >= 95
      ? 75
      : (data.hourly?.weather_code?.[startIdx] ?? 0) >= 95
      ? 50
      : 0;
  const conditionText = describeWmoWeatherCode(c.weather_code, lang);
  const isDaytime = c.is_day !== 0;

  const advisories = buildWeatherAdvisories(
    {
      temperatureC,
      humidity,
      windSpeedKmh,
      rainProbability,
      precipitationMm,
      uvIndex,
      thunderstormProbability,
    },
    lang
  );

  const hourly = hTimes.slice(startIdx, startIdx + 8).map((tStr, offset) => {
    const idx = startIdx + offset;
    const hrMatch = /T(\d{2}):/.exec(tStr);
    const hr = hrMatch ? Number(hrMatch[1]) : 0;
    const suffix = hr >= 12 ? 'PM' : 'AM';
    const hr12 = hr % 12 === 0 ? 12 : hr % 12;
    return {
      timeLabel: `${hr12} ${suffix}`,
      temperatureC: data.hourly?.temperature_2m?.[idx] ?? null,
      conditionText: describeWmoWeatherCode(data.hourly?.weather_code?.[idx], lang),
      iconUri: null as string | null,
      rainProbability: data.hourly?.precipitation_probability?.[idx] ?? 0,
      windKmh:
        typeof data.hourly?.wind_speed_10m?.[idx] === 'number'
          ? Math.round(data.hourly.wind_speed_10m[idx])
          : null,
    };
  });

  const localeTag = getLanguageMeta(lang).speechLocale;
  const formatSafeDate = (dt: Date, opts: Intl.DateTimeFormatOptions) => {
    try {
      return dt.toLocaleDateString(localeTag, opts);
    } catch {
      return dt.toLocaleDateString('en-IN', opts);
    }
  };
  const dTimes = data.daily?.time || [];
  const daily = dTimes.slice(0, 5).map((dStr, idx) => {
    const dt = new Date(`${dStr}T00:00:00Z`);
    const dayName =
      idx === 0
        ? trServerTemplate(lang, 'Today', undefined, 'आज', 'ಇಂದು')
        : formatSafeDate(dt, { weekday: 'short', timeZone: 'UTC' });
    const dateLabel = formatSafeDate(dt, {
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
    });

    return {
      dateLabel,
      dayName,
      conditionText: describeWmoWeatherCode(data.daily?.weather_code?.[idx], lang),
      iconUri: null as string | null,
      maxTempC: data.daily?.temperature_2m_max?.[idx] ?? null,
      minTempC: data.daily?.temperature_2m_min?.[idx] ?? null,
      rainProbability: data.daily?.precipitation_probability_max?.[idx] ?? 0,
      precipitationMm: Number((data.daily?.precipitation_sum?.[idx] ?? 0).toFixed(1)),
      windKmh:
        typeof data.daily?.wind_speed_10m_max?.[idx] === 'number'
          ? Math.round(data.daily.wind_speed_10m_max[idx])
          : null,
    };
  });

  return {
    ok: true as const,
    report: {
      locationName,
      latitude,
      longitude,
      observedAt: new Date().toISOString(),
      isDaytime,
      current: {
        temperatureC,
        feelsLikeC,
        humidity,
        windSpeedKmh,
        windDirection,
        rainProbability,
        precipitationMm,
        uvIndex: uvIndex as number | null,
        cloudCover,
        thunderstormProbability,
        conditionText,
        iconUri: null as string | null,
      },
      advisories,
      hourly,
      daily,
    } satisfies ServerWeatherReport,
  };
}

type ServerWeatherReport = Extract<
  Awaited<ReturnType<typeof fetchOpenWeatherReport>>,
  { ok: true }
>['report'];

// Short-lived (5 min) meteorological cache keyed by coordinates so language switches never re-fetch external weather APIs
const weatherBaseReportCache = new Map<
  string,
  CacheEntry<{
    report: ServerWeatherReport;
    source: 'owm' | 'meteo';
  }>
>();

// Weather & Local Forecast via Nominatim Geocoding + OpenWeatherMap / Open-Meteo
app.get('/api/weather', async (req, res) => {
  try {
    const owmKey = process.env.OPENWEATHER_API_KEY?.trim();
    const lang = normalizeLang(req.query.lang);
    const rawLat = req.query.lat !== undefined ? Number(req.query.lat) : NaN;
    const rawLng = req.query.lng !== undefined ? Number(req.query.lng) : NaN;
    const passedLocationName =
      typeof req.query.locationName === 'string' ? req.query.locationName.trim() : '';
    const rawLocationParam = typeof req.query.location === 'string' ? req.query.location.trim() : '';
    const locationParam =
      rawLocationParam && rawLocationParam.toLowerCase() !== 'india'
        ? rawLocationParam
        : 'Haliyal, Uttara Kannada, Karnataka, India';

    const geo =
      Number.isFinite(rawLat) && Number.isFinite(rawLng) && passedLocationName
        ? { ok: true as const, latitude: rawLat, longitude: rawLng, locationName: passedLocationName }
        : await resolveCoordinatesWithNominatim({
            locationParam,
            rawLat,
            rawLng,
            lang,
          });

    if (!geo.ok) {
      return res.status(geo.status).json({ error: geo.error });
    }

    const wCacheKey = `${geo.latitude.toFixed(3)},${geo.longitude.toFixed(3)}`;
    const cachedWeather = weatherBaseReportCache.get(wCacheKey);
    let baseReport: ServerWeatherReport | null = null;

    if (cachedWeather && cachedWeather.expiresAt > Date.now()) {
      const base = cachedWeather.value.report;
      baseReport = {
        ...base,
        latitude: geo.latitude,
        longitude: geo.longitude,
        locationName: geo.locationName,
        current: { ...base.current },
        advisories: buildWeatherAdvisories(
          {
            temperatureC: base.current.temperatureC,
            humidity: base.current.humidity,
            windSpeedKmh: base.current.windSpeedKmh,
            rainProbability: base.current.rainProbability,
            precipitationMm: base.current.precipitationMm,
            uvIndex: base.current.uvIndex,
            thunderstormProbability: base.current.thunderstormProbability,
          },
          lang
        ),
        hourly: base.hourly.map((h) => ({ ...h })),
        daily: base.daily.map((d, idx) => ({
          ...d,
          dayName: idx === 0 ? trServerTemplate(lang, 'Today', undefined, 'आज', 'ಇಂದು') : d.dayName,
        })),
      };
    }

    if (!baseReport) {
      if (owmKey) {
        try {
          const owmResult = await fetchOpenWeatherReport({
            owmKey,
            latitude: geo.latitude,
            longitude: geo.longitude,
            locationName: geo.locationName,
            lang: 'en',
          });
          if (owmResult.ok) {
            baseReport = owmResult.report;
            weatherBaseReportCache.set(wCacheKey, {
              expiresAt: Date.now() + 5 * 60 * 1000,
              value: { report: owmResult.report, source: 'owm' },
            });
          }
        } catch (owmErr) {
          console.warn(
            'OpenWeatherMap timeout/error, falling back to Open-Meteo:',
            owmErr instanceof Error ? owmErr.message : String(owmErr)
          );
        }
      }

      if (!baseReport) {
        const meteoResult = await fetchOpenMeteoReport({
          latitude: geo.latitude,
          longitude: geo.longitude,
          locationName: geo.locationName,
          lang: 'en',
        });
        if (!meteoResult.ok) {
          return res.status(meteoResult.status).json({ error: meteoResult.error });
        }
        baseReport = meteoResult.report;
        weatherBaseReportCache.set(wCacheKey, {
          expiresAt: Date.now() + 5 * 60 * 1000,
          value: { report: meteoResult.report, source: 'meteo' },
        });
      }

      const freshReport: ServerWeatherReport = baseReport;
      // Compute advisories and Today label for requested language from templates
      baseReport = {
        ...freshReport,
        advisories: buildWeatherAdvisories(
          {
            temperatureC: freshReport.current.temperatureC,
            humidity: freshReport.current.humidity,
            windSpeedKmh: freshReport.current.windSpeedKmh,
            rainProbability: freshReport.current.rainProbability,
            precipitationMm: freshReport.current.precipitationMm,
            uvIndex: freshReport.current.uvIndex,
            thunderstormProbability: freshReport.current.thunderstormProbability,
          },
          lang
        ),
        daily: freshReport.daily.map((d, idx) => ({
          ...d,
          dayName: idx === 0 ? trServerTemplate(lang, 'Today', undefined, 'आज', 'ಇಂದು') : d.dayName,
        })),
      };
    }

    const finalReport = baseReport;

    if (lang !== 'en' && finalReport) {
      // First apply cached translations from memory synchronously, only calling Gemini for uncached strings
      const cacheMap = translationMemoryCache[lang];
      const applyCached = (txt: string) => {
        const hit = cacheMap.get(txt);
        return hit && !hasWrongIndianScript(hit, lang)
          ? localizePortalTermsInText(hit, lang)
          : txt;
      };

      finalReport.locationName = applyCached(finalReport.locationName);
      finalReport.current.conditionText = applyCached(finalReport.current.conditionText);
      finalReport.current.windDirection = applyCached(finalReport.current.windDirection);
      finalReport.advisories = finalReport.advisories.map((a) => ({
        ...a,
        activity: applyCached(a.activity),
        guidance: applyCached(a.guidance),
      }));
      finalReport.hourly = finalReport.hourly.map((h) => ({
        ...h,
        conditionText: applyCached(h.conditionText),
      }));
      finalReport.daily = finalReport.daily.map((d) => ({
        ...d,
        conditionText: applyCached(d.conditionText),
        dayName: applyCached(d.dayName),
        dateLabel: applyCached(d.dateLabel),
      }));

      const needsTr = (txt?: string | null) =>
        Boolean(
          txt &&
            txt.trim() &&
            (hasWrongIndianScript(txt, lang) || !hasTargetRegionalScript(txt, lang))
        );
      const rawCandidates = [
        finalReport.locationName,
        finalReport.current.conditionText,
        finalReport.current.windDirection,
        ...finalReport.advisories.flatMap((a) => [a.activity, a.guidance]),
        ...finalReport.hourly.map((h) => h.conditionText),
        ...finalReport.daily.flatMap((d) => [d.conditionText, d.dayName, d.dateLabel]),
      ].filter((s): s is string => needsTr(s));

      if (rawCandidates.length > 0) {
        const trMap = await translateBatchServerSafe(lang, rawCandidates);
        if (trMap[finalReport.locationName]) {
          finalReport.locationName = localizePortalTermsInText(trMap[finalReport.locationName], lang);
        }
        if (trMap[finalReport.current.conditionText]) {
          finalReport.current.conditionText = trMap[finalReport.current.conditionText];
        }
        if (trMap[finalReport.current.windDirection]) {
          finalReport.current.windDirection = trMap[finalReport.current.windDirection];
        }
        finalReport.advisories = finalReport.advisories.map((a) => ({
          ...a,
          activity: trMap[a.activity] || a.activity,
          guidance: trMap[a.guidance] || a.guidance,
        }));
        finalReport.hourly = finalReport.hourly.map((h) => ({
          ...h,
          conditionText: trMap[h.conditionText] || h.conditionText,
        }));
        finalReport.daily = finalReport.daily.map((d) => ({
          ...d,
          conditionText: trMap[d.conditionText] || d.conditionText,
          dayName: trMap[d.dayName] || d.dayName,
          dateLabel: trMap[d.dateLabel] || d.dateLabel,
        }));
      }
    }

    return res.json(finalReport);
  } catch (error) {
    console.error('Weather API proxy error:', error);
    res.status(500).json({ error: 'Unable to fetch local weather forecast right now.' });
  }
});

// Contact Message
app.post('/api/contact', async (req, res) => {
  try {
    await ensureSeeded();
    const { name, email, phone, subject, message } = req.body ?? {};
    if (!name || !email || !subject || !message) {
      return res.status(400).json({ error: 'Name, email, subject, and message are required.' });
    }
    const [saved] = await db
      .insert(contactMessages)
      .values({
        name: String(name).trim(),
        email: String(email).trim(),
        phone: phone ? String(phone).trim() : null,
        subject: String(subject).trim(),
        message: String(message).trim(),
      })
      .returning();
    res.status(201).json({
      id: saved.id,
      message: 'Your inquiry has been recorded. Thank you for contacting the platform.',
    });
  } catch (error) {
    console.error('Contact error:', error);
    res.status(500).json({ error: 'Failed to send message.' });
  }
});

// KRISHI SANGRAH Website Directory & Navigation Catalog (used by Search & AI Assistant)
const SITE_PAGES_CATALOG = [
  {
    title: 'Home — KRISHI SANGRAH Portal',
    description: 'Platform overview, quick scheme search, popular schemes, core capabilities, and 8-step farmer workflow.',
    path: '/',
    category: 'Platform Page',
    keywords: 'home landing krishi sangrah overview popular workflow',
  },
  {
    title: 'Government Schemes',
    description: 'Search and filter verified Central Government and all 28 Indian States agricultural schemes with benefits, documents, and official links.',
    path: '/schemes',
    category: 'Schemes & Eligibility',
    keywords: 'schemes central state subsidies financial income insurance credit filter',
  },
  {
    title: 'Preliminary Eligibility Checker',
    description: 'Check eligibility against Central and all 28 State Government schemes using state, farmer category, landholding acres, crop, and farming type.',
    path: '/eligibility',
    category: 'Interactive Tool',
    keywords: 'eligibility check qualify criteria rules acres farmer category',
  },
  {
    title: 'Farmer Dashboard & Real-Time Weather Planner',
    description: 'Manage Farmer Profile, view Personalized Recommendations, Recently Viewed Schemes, Farm Location Map, and Local Weather + Daily Spraying/Irrigation/Harvest advisories.',
    path: '/dashboard',
    category: 'Dashboard & Weather',
    keywords: 'dashboard profile recommendations weather forecast rain humidity wind gps spraying irrigation harvest map',
  },
  {
    title: 'Agri Map & Nearby Services Locator',
    description: 'Interactive OpenStreetMap locator to discover nearby APMC Mandis, Raitha Samparka Kendras, Krishi Vigyan Kendras, Soil Testing Labs, Seed Stores, Tractor Dealers, and Veterinary Centers.',
    path: '/agri-map',
    category: 'Maps & Nearby Services',
    keywords: 'map openstreetmap leaflet nominatim overpass nearby agri center mandi apmc soil lab kvk raitha samparka seed fertilizer tractor veterinary',
  },
  {
    title: 'Crops Information (300 Varieties)',
    description: 'Complete Indian crop guide: Cereals, Millets, Pulses, Oilseeds, Cash & Fibre, Plantation, Spices, Vegetables, and Fruits.',
    path: '/agriculture/crop',
    category: 'Agriculture Knowledge',
    keywords: 'crops paddy wheat ragi maize jowar bajra pulses oilseeds cotton sugarcane spices vegetables fruits kharif rabi',
  },
  {
    title: 'Soil Information (92 Soil Profiles)',
    description: 'Alluvial, Black Cotton, Red, Laterite, Mountain, Coastal, Alkaline, Saline, and Desert soil pH, crops, and reclamation.',
    path: '/agriculture/soil',
    category: 'Agriculture Knowledge',
    keywords: 'soil red black cotton alluvial laterite coastal saline alkaline desert ph reclamation fertility',
  },
  {
    title: 'Farm Animals & Livestock (132 Guides)',
    description: 'Dairy cattle, buffaloes, goats, sheep, poultry, fisheries, and beekeeping breeds, feed, housing, and care.',
    path: '/agriculture/animal',
    category: 'Agriculture Knowledge',
    keywords: 'animals livestock cattle cow buffalo goat sheep poultry fish aquaculture honeybee dairy',
  },
  {
    title: 'Organic Farming (90 Practices)',
    description: 'Vermicompost, FYM, Biofertilizers, Green Manuring, Jeevamrutha Natural Farming, Neem Biopesticides, and Crop Rotation.',
    path: '/agriculture/organic',
    category: 'Agriculture Knowledge',
    keywords: 'organic compost vermicompost biofertilizer green manure jeevamrutha natural farming neem traps',
  },
  {
    title: 'Inorganic Farming & Nutrient Stewardship (70 Guides)',
    description: 'Urea, DAP, SSP, MOP Potash, Zinc, Boron, Sulphur, Soil Health Card INM, and safe agrochemical PHI practices.',
    path: '/agriculture/inorganic',
    category: 'Agriculture Knowledge',
    keywords: 'inorganic fertilizer urea dap ssp mop potash micronutrients zinc boron sulphur inm safe handling',
  },
  {
    title: 'Modern & Smart Agricultural Technologies (116 Guides)',
    description: 'Drip & sprinkler irrigation, solar pumps, polyhouse, hydroponics, drones, AI, IoT sensors, robotics, precision farming, and automation.',
    path: '/technologies',
    category: 'Agricultural Technologies',
    keywords: 'technology modern smart farming ai iot drip sprinkler solar pump polyhouse hydroponics drone robotics automation machinery precision gps',
  },
  {
    title: 'Precision & Digital Agriculture (AI, IoT & Drones)',
    description: 'Kisan drones, IoT soil sensors, RTK-GPS autosteer, AI leaf diagnostics, NDVI satellite scouting, and variable rate automation.',
    path: '/technologies/precision',
    category: 'Agricultural Technologies',
    keywords: 'precision digital smart farming ai iot sensors drone uav rtk gps ndvi satellite automation',
  },
  {
    title: 'Foreign & Global AgTech Focus',
    description: 'International precision agriculture, Israeli drip automation, Dutch greenhouses, Japanese transplanters, and global robotics.',
    path: '/technologies/foreign',
    category: 'Agricultural Technologies',
    keywords: 'foreign global international israel dutch japan agtech automation precision robotics',
  },
  {
    title: 'AI Farmer Assistant & Voice Search',
    description: 'Full-website AI assistant with voice search and multilingual support across 20 Indian languages.',
    path: '/chatbot',
    category: 'AI Assistant',
    keywords: 'ai chatbot voice assistant help ask search',
  },
  {
    title: 'About KRISHI SANGRAH',
    description: 'Educational mission, project objectives, and platform module overview.',
    path: '/about',
    category: 'Platform Page',
    keywords: 'about project objectives mission',
  },
  {
    title: 'Contact & Support Form',
    description: 'Submit feedback or inquiries (+91 80000 00000, support@farmerschemeportal.edu.in).',
    path: '/contact',
    category: 'Platform Page',
    keywords: 'contact support phone email helpline feedback',
  },
];

function isGeminiRetryableError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  const status = (err as { status?: number })?.status;
  return (
    status === 503 ||
    status === 504 ||
    status === 429 ||
    status === 404 ||
    msg.includes('503') ||
    msg.includes('504') ||
    msg.includes('429') ||
    msg.includes('404') ||
    msg.includes('unavailable') ||
    msg.includes('resource_exhausted') ||
    msg.includes('not_found') ||
    msg.includes('timeout') ||
    msg.includes('timed out') ||
    msg.includes('etimedout') ||
    msg.includes('econnreset') ||
    msg.includes('fetch failed') ||
    msg.includes('aborterror')
  );
}

const geminiModelCooldownUntil = new Map<string, number>();

function isGeminiModelAvailable(modelName: string): boolean {
  const until = geminiModelCooldownUntil.get(modelName) ?? 0;
  return Date.now() >= until;
}

function markGeminiModelCooldown(modelName: string, err: unknown): void {
  const msg = err instanceof Error ? err.message : String(err);
  const msgLower = msg.toLowerCase();
  const status = (err as { status?: number })?.status;
  if (status === 404 || msg.includes('404') || msg.includes('NOT_FOUND')) {
    geminiModelCooldownUntil.set(modelName, Date.now() + 24 * 60 * 60 * 1000);
  } else if (status === 429 || msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
    const isDaily = msg.includes('PerDay') || msg.includes('FreeTier');
    geminiModelCooldownUntil.set(
      modelName,
      Date.now() + (isDaily ? 60 * 60 * 1000 : 10 * 60 * 1000)
    );
  } else if (status === 503 || msg.includes('503') || msg.includes('UNAVAILABLE')) {
    geminiModelCooldownUntil.set(modelName, Date.now() + 60 * 1000);
  } else if (
    msgLower.includes('timeout') ||
    msgLower.includes('timed out') ||
    msgLower.includes('etimedout') ||
    msgLower.includes('fetch failed')
  ) {
    geminiModelCooldownUntil.set(modelName, Date.now() + 10 * 60 * 1000);
  }
}

let cachedGroqChatModels: { expiresAt: number; models: string[] } | null = null;

async function getAvailableGroqChatModels(groqApiKey: string): Promise<string[]> {
  if (cachedGroqChatModels && Date.now() < cachedGroqChatModels.expiresAt) {
    return cachedGroqChatModels.models;
  }
  const res = await fetch('https://api.groq.com/openai/v1/models', {
    headers: { Authorization: `Bearer ${groqApiKey}` },
    signal: AbortSignal.timeout(7000),
  });
  if (!res.ok) return [];
  const data = (await res.json()) as {
    data?: Array<{ id?: string; active?: boolean }>;
  };
  const availableIds = (data.data || [])
    .filter((m) => m.id && m.active !== false)
    .map((m) => m.id as string)
    .filter(
      (id) =>
        !/whisper|tts|guard|safeguard|orpheus|playai|distil|compound|allam|deepseek-r1|qwen3\.8|qwen\/qwen3\.8/i.test(
          id
        )
    );

  const preferredOrder = [
    'llama-3.3-70b-versatile',
    'meta-llama/llama-4-maverick-17b-128e-instruct',
    'meta-llama/llama-4-scout-17b-16e-instruct',
    'llama-3.1-8b-instant',
    'moonshotai/kimi-k2-instruct',
    'qwen/qwen3-32b',
    'openai/gpt-oss-120b',
    'openai/gpt-oss-20b',
  ];
  const ranked = [
    ...preferredOrder.filter((id) => availableIds.includes(id)),
    ...availableIds.filter((id) => !preferredOrder.includes(id)),
  ];
  cachedGroqChatModels = {
    expiresAt: Date.now() + 10 * 60 * 1000,
    models: ranked,
  };
  return ranked;
}

const groqModelCooldownUntil = new Map<string, number>();

function isGroqModelAvailable(model: string): boolean {
  return Date.now() >= (groqModelCooldownUntil.get(model) ?? 0);
}

function parseGroqRetryAfterMs(errText: string, res: Response): number {
  const headerVal = res.headers.get('retry-after');
  if (headerVal) {
    const secs = Number(headerVal);
    if (Number.isFinite(secs) && secs > 0) {
      return Math.ceil(secs * 1000);
    }
  }
  const msMatch = errText.match(/try again in\s+(\d+(?:\.\d+)?)ms/i);
  if (msMatch) {
    return Math.ceil(Number(msMatch[1]));
  }
  const secMatch = errText.match(/try again in\s+(\d+(?:\.\d+)?)s/i);
  if (secMatch) {
    return Math.ceil(Number(secMatch[1]) * 1000);
  }
  return 20000;
}

let groqQueueTail: Promise<unknown> = Promise.resolve();
let lastGroqCallAt = 0;

function enqueueGroqRequest<T>(fn: () => Promise<T>, minGapMs = 220): Promise<T> {
  const run = async () => {
    const elapsed = Date.now() - lastGroqCallAt;
    if (elapsed < minGapMs) {
      await new Promise((r) => setTimeout(r, minGapMs - elapsed));
    }
    try {
      return await fn();
    } finally {
      lastGroqCallAt = Date.now();
    }
  };
  const next = groqQueueTail.then(run, run);
  groqQueueTail = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

function stripJsonCodeFence(raw: string): string {
  const withoutThink = raw.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
  const fenced = withoutThink.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  return fenced ? fenced[1].trim() : withoutThink;
}

function extractBalancedJsonSlice(text: string, openChar: '{' | '[', closeChar: '}' | ']'): string | null {
  const start = text.indexOf(openChar);
  if (start < 0) return null;
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }
    if (ch === '"') {
      inString = true;
    } else if (ch === openChar) {
      depth += 1;
    } else if (ch === closeChar) {
      depth -= 1;
      if (depth === 0) {
        return text.slice(start, i + 1);
      }
    }
  }
  return null;
}

function tryParseJsonLenient(candidate: string): unknown {
  try {
    return JSON.parse(candidate);
  } catch {
    const withoutTrailingCommas = candidate.replace(/,\s*([}\]])/g, '$1');
    try {
      return JSON.parse(withoutTrailingCommas);
    } catch {
      return undefined;
    }
  }
}

function safeParseJsonObject(
  raw: string,
  options?: { wrapArrayKey?: string }
): Record<string, unknown> | null {
  const cleaned = stripJsonCodeFence(raw);
  if (!cleaned) return null;

  const wrapIfValid = (val: unknown): Record<string, unknown> | null => {
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      return val as Record<string, unknown>;
    }
    if (Array.isArray(val) && options?.wrapArrayKey) {
      return { [options.wrapArrayKey]: val };
    }
    return null;
  };

  const direct = wrapIfValid(tryParseJsonLenient(cleaned));
  if (direct) return direct;

  if (/^"translations"\s*:/i.test(cleaned)) {
    const wrappedObj = wrapIfValid(tryParseJsonLenient(`{${cleaned}}`));
    if (wrappedObj) return wrappedObj;
  }

  const objSlice = extractBalancedJsonSlice(cleaned, '{', '}');
  if (objSlice) {
    const parsedObj = wrapIfValid(tryParseJsonLenient(objSlice));
    if (parsedObj) return parsedObj;
  }

  if (options?.wrapArrayKey) {
    const arrSlice = extractBalancedJsonSlice(cleaned, '[', ']');
    if (arrSlice) {
      const parsedArr = wrapIfValid(tryParseJsonLenient(arrSlice));
      if (parsedArr) return parsedArr;
    }
  }

  return null;
}

function safeParseTranslationsArray(raw: string): unknown[] {
  const obj = safeParseJsonObject(raw, { wrapArrayKey: 'translations' });
  if (!obj) return [];
  return Array.isArray(obj.translations) ? obj.translations : [];
}

function compactTextForGroqLimit(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  const headLen = Math.max(400, Math.floor(maxChars * 0.85));
  const tailLen = Math.max(0, maxChars - headLen - 24);
  return tailLen > 120
    ? `${text.slice(0, headLen)}\n...[trimmed]...\n${text.slice(-tailLen)}`
    : text.slice(0, maxChars);
}

async function callGroqJsonFallback(
  systemInstruction: string,
  userContent: string,
  options?: { wrapArrayKey?: string }
): Promise<string | null> {
  const groqApiKey = process.env.GROQ_API_KEY?.trim();
  if (!groqApiKey) return null;

  return enqueueGroqRequest(async () => {
    const models = await getAvailableGroqChatModels(groqApiKey);
    if (models.length === 0) {
      throw new Error('No active Groq chat models available for fallback.');
    }

    const candidateModels = models.filter(isGroqModelAvailable);
    let orderedModels = candidateModels.slice(0, 8);
    if (orderedModels.length === 0) {
      // If all models are cooling down, wait briefly if one unlocks soon; otherwise try soonest-ready model
      const soonest = [...models]
        .map((m) => ({ model: m, until: groqModelCooldownUntil.get(m) ?? 0 }))
        .sort((a, b) => a.until - b.until);
      const waitNeeded = soonest[0].until - Date.now();
      if (waitNeeded > 0 && waitNeeded <= 5500) {
        await new Promise((r) => setTimeout(r, waitNeeded + 150));
      }
      orderedModels = soonest.slice(0, 4).map((x) => x.model);
    }

    let currentSystem = systemInstruction;
    let currentUser = userContent;
    let lastErr: Error | null = null;

    const sendGroqRequest = async (model: string, useJsonFormat: boolean): Promise<Response> => {
      const payload: Record<string, unknown> = {
        model,
        temperature: 0.1,
        messages: [
          { role: 'system', content: currentSystem },
          { role: 'user', content: currentUser },
        ],
      };
      if (useJsonFormat) {
        payload.response_format = { type: 'json_object' };
      }
      if (model.startsWith('qwen/qwen3')) {
        payload.reasoning_effort = 'none';
      } else if (model.startsWith('openai/gpt-oss')) {
        payload.reasoning_effort = 'low';
        payload.max_completion_tokens = 4096;
      }

      return fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${groqApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(10000),
      });
    };

    for (const model of orderedModels) {
      const initialUseJsonFormat = !model.startsWith('openai/gpt-oss');
      let res: Response;
      try {
        res = await sendGroqRequest(model, initialUseJsonFormat);
      } catch (fetchErr) {
        lastErr = fetchErr instanceof Error ? fetchErr : new Error(String(fetchErr));
        continue;
      }

      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        if (res.status === 400 && errText.includes('json_validate_failed') && initialUseJsonFormat) {
          try {
            res = await sendGroqRequest(model, false);
          } catch (retryFetchErr) {
            lastErr = retryFetchErr instanceof Error ? retryFetchErr : new Error(String(retryFetchErr));
            continue;
          }
        } else {
          lastErr = new Error(`Groq fallback (${model}) HTTP ${res.status}: ${errText || res.statusText}`);

          if (res.status === 413) {
            const nextSysCap =
              currentSystem.length > 9000 ? 8500 : Math.max(4000, Math.floor(currentSystem.length * 0.65));
            const nextUserCap =
              currentUser.length > 3500 ? 3000 : Math.max(1200, Math.floor(currentUser.length * 0.7));
            currentSystem = compactTextForGroqLimit(currentSystem, nextSysCap);
            currentUser = compactTextForGroqLimit(currentUser, nextUserCap);
            continue;
          }

          if (res.status === 429) {
            const retryMs = parseGroqRetryAfterMs(errText, res);
            const isDailyLimit = /per day|\bTPD\b|\bRPD\b/i.test(errText);
            groqModelCooldownUntil.set(
              model,
              Date.now() + (isDailyLimit ? 15 * 60 * 1000 : Math.max(retryMs + 400, 4500))
            );
            continue;
          }

          if (res.status === 400 && errText.includes('json_validate_failed')) {
            groqModelCooldownUntil.set(model, Date.now() + 10 * 60 * 1000);
            continue;
          }

          if (res.status === 400 || res.status === 404 || res.status >= 500) {
            continue;
          }
          throw lastErr;
        }
      }

      if (res.ok) {
        const data = (await res.json().catch(() => null)) as {
          choices?: Array<{ message?: { content?: string } }>;
        } | null;
        const content = data?.choices?.[0]?.message?.content;
        if (content?.trim()) {
          const parsedObj = safeParseJsonObject(content, options);
          if (parsedObj) {
            return JSON.stringify(parsedObj);
          }
          lastErr = new Error(`Groq fallback (${model}) returned invalid JSON.`);
        } else {
          lastErr = new Error(`Groq fallback (${model}) returned empty content.`);
        }
        groqModelCooldownUntil.set(model, Date.now() + 2 * 60 * 1000);
        continue;
      }

      const retryErrText = await res.text().catch(() => '');
      lastErr = new Error(
        `Groq fallback (${model}) HTTP ${res.status}: ${retryErrText || res.statusText}`
      );
      if (res.status === 400 && retryErrText.includes('json_validate_failed')) {
        groqModelCooldownUntil.set(model, Date.now() + 10 * 60 * 1000);
      } else if (res.status === 429) {
        const retryMs = parseGroqRetryAfterMs(retryErrText, res);
        const isDailyLimit = /per day|\bTPD\b|\bRPD\b/i.test(retryErrText);
        groqModelCooldownUntil.set(
          model,
          Date.now() + (isDailyLimit ? 15 * 60 * 1000 : Math.max(retryMs + 400, 4500))
        );
      }
      continue;
    }

    throw lastErr || new Error('All Groq fallback models failed.');
  });
}

function splitItemsForGroqTranslation(items: string[], maxItems = 10, maxChars = 1200): string[][] {
  const batches: string[][] = [];
  let current: string[] = [];
  let charSum = 0;

  for (const item of items) {
    const itemLen = item.length + 6;
    if (current.length > 0 && (current.length >= maxItems || charSum + itemLen > maxChars)) {
      batches.push(current);
      current = [];
      charSum = 0;
    }
    current.push(item);
    charSum += itemLen;
  }
  if (current.length > 0) {
    batches.push(current);
  }
  return batches;
}

async function translateWithGroqBatched(opts: {
  items: string[];
  lang: SupportedLang;
  targetLangName: string;
  localizedPmKisan: string;
  localizedApmc: string;
  extraNote?: string;
}): Promise<unknown[]> {
  const { items, lang, targetLangName, localizedPmKisan, localizedApmc, extraNote } = opts;
  if (items.length === 0) return [];

  const compactSysPrompt = `Translate every JSON array string accurately into ${targetLangName} for Indian farmers.
Return ONLY JSON: {"translations":[...]} with EXACT same length and order.
Never mix other regional scripts or leave unnecessary English/(APMC)/(Spraying). Keep numbers, ₹, %, {{vars}}, URLs.
${
  lang !== 'en'
    ? `Always write "PM-KISAN" as "${localizedPmKisan}" and "APMC"/"Agricultural Produce Market Committee" as "${localizedApmc}".`
    : 'Preserve acronyms accurately.'
}${extraNote ? `\n${extraNote}` : ''}`;

  const batches = splitItemsForGroqTranslation(items, 10, 1200);
  const out: unknown[] = new Array(items.length).fill('');
  let offset = 0;

  for (const batch of batches) {
    try {
      const raw =
        (await callGroqJsonFallback(
          compactSysPrompt,
          `Translate JSON array (${batch.length} items) into ${targetLangName}:\n${JSON.stringify(batch)}`,
          { wrapArrayKey: 'translations' }
        )) || '';
      const arr = raw.trim() ? safeParseTranslationsArray(raw) : [];
      for (let i = 0; i < batch.length; i++) {
        out[offset + i] = typeof arr[i] === 'string' ? arr[i] : '';
      }
    } catch (groqErr) {
      console.warn(
        'Groq translate fallback failed:',
        groqErr instanceof Error ? groqErr.message : String(groqErr)
      );
    }
    offset += batch.length;
  }

  return out;
}

async function translateUncachedStrings(
  lang: SupportedLang,
  texts: string[]
): Promise<Record<string, string>> {
  const uniqueTexts = Array.from(
    new Set(
      texts.filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
    )
  ).slice(0, 600);

  const cacheMap = translationMemoryCache[lang];
  const resolved: Record<string, string> = {};
  const uncached: string[] = [];

  for (const item of uniqueTexts) {
    // Pure ASCII strings are already English (identity when targeting 'en')
    if (lang === 'en' && !NON_ENGLISH_SCRIPT_RE.test(item)) {
      resolved[item] = item;
      continue;
    }
    // Pure URLs, emails, numeric ranges, or exempt scientific/scheme codes do not require translation
    if (lang !== 'en' && isExemptDynamicSourceText(item)) {
      resolved[item] = item;
      continue;
    }
    const hit = cacheMap.get(item);
    const normalizedHit = hit !== undefined ? localizePortalTermsInText(hit, lang) : '';
    if (hit !== undefined && isValidDynamicTranslation(item, normalizedHit, lang)) {
      if (normalizedHit !== hit) {
        cacheMap.set(item, normalizedHit);
        scheduleTranslationCacheFlush();
      }
      resolved[item] = normalizedHit;
    } else {
      if (hit !== undefined) {
        cacheMap.delete(item);
      }
      uncached.push(item);
    }
  }

  if (uncached.length === 0) {
    return resolved;
  }

  const ai = getGeminiClient();
  const geminiReady =
    Boolean(ai) &&
    (isGeminiModelAvailable('gemini-4-hydrogen') || isGeminiModelAvailable('gemini-3.1-flash-lite'));
  const hasGroq = Boolean(process.env.GROQ_API_KEY?.trim());

  if (uncached.length > (geminiReady ? 55 : 24)) {
    const stepSize = geminiReady ? 55 : 24;
    const chunks: string[][] = [];
    for (let i = 0; i < uncached.length; i += stepSize) {
      chunks.push(uncached.slice(i, i + stepSize));
    }
    const CONCURRENCY = geminiReady ? Math.min(4, chunks.length) : 1;
    let nextIdx = 0;
    await Promise.all(
      Array.from({ length: CONCURRENCY }, async () => {
        while (nextIdx < chunks.length) {
          const chunkIdx = nextIdx++;
          const part = await translateUncachedStrings(lang, chunks[chunkIdx]);
          Object.assign(resolved, part);
        }
      })
    );
    return resolved;
  }

  if (!ai && !hasGroq) {
    throw Object.assign(
      new Error('Translation service is unavailable because GEMINI_API_KEY is not configured.'),
      { status: 503, resolved }
    );
  }

  const targetLangName = getLanguageMeta(lang).aiLanguagePrompt;
  const localizedPmKisan = getLocalizedPmKisan(lang);
  const localizedApmc = getLocalizedApmc(lang);
  const buildSystemPrompt = (extraNote = '') => `You are an expert agricultural & government-scheme translator. Translate each string in the input JSON array into natural, clear, accurate ${targetLangName} suitable for Indian farmers.
Rules:
1. Return ONLY a valid JSON object: {"translations": [...]} where "translations" is an array of strings of the EXACT same length and in the EXACT same order as the input array.
2. NEVER mix or leave characters from any other regional Indian language script (e.g., never emit Kannada script inside Hindi, never emit Perso-Arabic script inside Devanagari Kashmiri, never emit Bengali script inside Devanagari Santali or Bodo, and never emit Gurmukhi inside Devanagari Dogri). Every regional character MUST strictly use ${targetLangName}.
3. Translate ALL general English words, feature names (like "Weather & Spraying Planner", "Eligibility Checker", "Drip Irrigation"), government scheme names and descriptions, and agricultural concepts (like "AgTech", "Spraying", "Organic Farming") completely into ${targetLangName}. NEVER leave unnecessary English words or add parenthetical English glosses like "(Spraying)", "(AgTech)", or "(APMC)".
4. Preserve numbers, measurements, currency symbols (₹), percentages, dates, template placeholders like {{name}}, and URLs accurately.
5. ${
    lang !== 'en'
      ? `ALWAYS translate "PM-KISAN" strictly into ${targetLangName} as "${localizedPmKisan}" (NEVER output English "PM-KISAN" or "(PM-KISAN)"). ALWAYS translate "APMC" and "Agricultural Produce Market Committee" strictly into ${targetLangName} as "${localizedApmc}" (NEVER output English "APMC" or "(APMC)" or phonetic transliterations). Also translate or transliterate place/map terms such as KVK, RSK, OpenStreetMap, OSRM, OpenRouteService, Seeds & Fertilizers, Mandi, and Raitha Samparka Kendra cleanly into ${targetLangName} with NO untranslated English words. Keep only scheme/scientific acronyms like PMFBY, KCC, PM-KUSUM, PMKSY, NPK, pH, GPS, AI when strictly appropriate.`
      : 'Keep official scheme/scientific acronyms like PM-KISAN, APMC, PMFBY, KCC, PM-KUSUM, PMKSY, NPK, pH, GPS, AI accurately.'
  }
6. Do not omit or merge any array element.${extraNote ? `\n${extraNote}` : ''}`;

  const invokeTranslationBatch = async (
    itemsToTranslate: string[],
    extraNote = ''
  ): Promise<unknown[]> => {
    const sysPrompt = buildSystemPrompt(extraNote);
    const callModel = (modelName: string, timeoutMs = 12000) => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      return Promise.race([
        ai!.models.generateContent({
          model: modelName,
          contents: JSON.stringify(itemsToTranslate),
          config: {
            systemInstruction: sysPrompt,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                translations: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
              required: ['translations'],
            },
          },
        }),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error(`Gemini translation timeout (${modelName})`)), timeoutMs);
        }),
      ]).finally(() => {
        if (timer) clearTimeout(timer);
      });
    };

    let raw = '';
    if (ai) {
      let lastGeminiErr: unknown = null;
      if (isGeminiModelAvailable('gemini-3.1-flash-lite')) {
        try {
          const response = await callModel('gemini-3.1-flash-lite', 12000);
          raw = (response.text || '').trim();
        } catch (firstErr) {
          markGeminiModelCooldown('gemini-3.1-flash-lite', firstErr);
          if (!isGeminiRetryableError(firstErr)) throw firstErr;
          lastGeminiErr = firstErr;
        }
      }

      if (!raw && isGeminiModelAvailable('gemini-4-hydrogen')) {
        try {
          const fallbackRes = await callModel('gemini-4-hydrogen', 10000);
          raw = (fallbackRes.text || '').trim();
        } catch (secondErr) {
          markGeminiModelCooldown('gemini-4-hydrogen', secondErr);
          if (!isGeminiRetryableError(secondErr)) throw secondErr;
          lastGeminiErr = secondErr;
        }
      }

      if (!raw && hasGroq) {
        return translateWithGroqBatched({
          items: itemsToTranslate,
          lang,
          targetLangName,
          localizedPmKisan,
          localizedApmc,
          extraNote,
        });
      }
    } else if (hasGroq) {
      return translateWithGroqBatched({
        items: itemsToTranslate,
        lang,
        targetLangName,
        localizedPmKisan,
        localizedApmc,
        extraNote,
      });
    }

    if (!raw.trim()) {
      return [];
    }
    return safeParseTranslationsArray(raw);
  };

  const isAcceptableTranslation = (src: string, rawTr: string, tr: string): boolean => {
    if (!tr || !isValidDynamicTranslation(src, tr, lang)) return false;
    if (lang === 'en') return true;
    if (rawTr.trim() === src.trim() && !isExemptDynamicSourceText(src) && /[A-Za-z]{2,}/.test(src)) {
      return false;
    }
    return true;
  };

  const firstArr = await invokeTranslationBatch(uncached);
  const repairItems: string[] = [];
  const partialRegionalCandidates = new Map<string, string>();

  uncached.forEach((src, idx) => {
    const rawTr = typeof firstArr[idx] === 'string' ? firstArr[idx].trim() : '';
    const tr = localizePortalTermsInText(rawTr, lang);
    if (isAcceptableTranslation(src, rawTr, tr)) {
      cacheMap.set(src, tr);
      resolved[src] = tr;
    } else {
      if (
        tr &&
        !hasWrongIndianScript(tr, lang) &&
        hasTargetRegionalScript(tr, lang) &&
        tr.trim().toLowerCase() !== src.trim().toLowerCase()
      ) {
        partialRegionalCandidates.set(src, tr);
      }
      repairItems.push(src);
    }
  });

  // Targeted repair pass for any items that came back untranslated, mixed English, or with wrong regional script
  if (repairItems.length > 0) {
    try {
      const repairArr = await invokeTranslationBatch(
        repairItems,
        `IMPORTANT REPAIR PASS: Previous output failed language/script purity for ${targetLangName}. Translate 100% of every scheme name, description, benefit, eligibility rule, farming sector detail, and modern technology detail strictly into ${targetLangName} (writing "PM-KISAN" as "${localizedPmKisan}" and "APMC" as "${localizedApmc}") with ZERO untranslated English phrases, ZERO parenthetical English glosses like "(Spraying)" or "(Soil Health Card)", and ZERO characters from any unrelated script.`
      );
      repairItems.forEach((src, idx) => {
        const rawTr = typeof repairArr[idx] === 'string' ? repairArr[idx].trim() : '';
        const tr = localizePortalTermsInText(rawTr, lang);
        if (isAcceptableTranslation(src, rawTr, tr)) {
          cacheMap.set(src, tr);
          resolved[src] = tr;
        } else if (
          tr &&
          !hasWrongIndianScript(tr, lang) &&
          (lang === 'en' || hasTargetRegionalScript(tr, lang)) &&
          tr.trim().toLowerCase() !== src.trim().toLowerCase()
        ) {
          resolved[src] = tr;
        } else {
          const partial = partialRegionalCandidates.get(src);
          if (partial) {
            resolved[src] = partial;
          }
        }
      });
    } catch {
      for (const src of repairItems) {
        const partial = partialRegionalCandidates.get(src);
        if (partial) {
          resolved[src] = partial;
        }
      }
    }
  }

  scheduleTranslationCacheFlush();
  return resolved;
}

async function translateUncachedStringsWithNote(
  lang: SupportedLang,
  texts: string[],
  customNote: string
): Promise<Record<string, string>> {
  const unique = Array.from(new Set(texts.filter((s) => typeof s === 'string' && s.trim())));
  if (unique.length === 0 || lang === 'en') return {};
  const cacheMap = translationMemoryCache[lang];
  const saved: Array<[string, string | undefined]> = unique.map((s) => [s, cacheMap.get(s)]);
  for (const s of unique) cacheMap.delete(s);
  try {
    // Re-translate using strict cleanup prompt by tagging via direct call if needed, or delegating
    const ai = getGeminiClient();
    const hasGroq = Boolean(process.env.GROQ_API_KEY?.trim());
    if (!ai && !hasGroq) return {};
    const targetLangName = getLanguageMeta(lang).aiLanguagePrompt;
    const localizedPmKisan = getLocalizedPmKisan(lang);
    const localizedApmc = getLocalizedApmc(lang);
    const sysPrompt = `You are an expert agricultural translator. Rewrite and translate each string in the input JSON array so 100% of it is in natural, farmer-friendly ${targetLangName}.
CRITICAL RULES:
1. Return ONLY JSON: {"translations": [...]} with exact same length and order.
2. ${customNote}
3. NEVER leave English words/phrases like "Weather & Spraying Planner", "AgTech", "Drip Irrigation", "Eligibility Checker", "(Spraying)", "(Irrigation)", "(Harvesting)", "(APMC)", or English sentences. Translate all government scheme names, descriptions, agricultural concepts, and interface concepts naturally into ${targetLangName}.
4. ALWAYS write "PM-KISAN" strictly in ${targetLangName} as "${localizedPmKisan}" (NEVER output English "PM-KISAN" or "(PM-KISAN)") and ALWAYS write "APMC" and "Agricultural Produce Market Committee" strictly in ${targetLangName} as "${localizedApmc}" (NEVER output English "APMC" or "(APMC)"). Keep ONLY other official scheme acronyms (PMFBY, KCC, PM-KUSUM, PMKSY, e-NAM, KVK, CSC), essential symbols (NPK, pH, UV, GPS), and official .gov.in URLs.`;
    const callCleanupModel = (modelName: string) => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      return Promise.race([
        ai!.models.generateContent({
          model: modelName,
          contents: JSON.stringify(unique),
          config: {
            systemInstruction: sysPrompt,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                translations: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: ['translations'],
            },
          },
        }),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error(`Gemini translation timeout (${modelName})`)), 15000);
        }),
      ]).finally(() => {
        if (timer) clearTimeout(timer);
      });
    };

    let raw = '';
    if (ai) {
      if (isGeminiModelAvailable('gemini-3.1-flash-lite')) {
        try {
          const response = await callCleanupModel('gemini-3.1-flash-lite');
          raw = (response.text || '').trim();
        } catch (firstErr) {
          markGeminiModelCooldown('gemini-3.1-flash-lite', firstErr);
          if (!isGeminiRetryableError(firstErr)) throw firstErr;
        }
      }
      if (!raw && isGeminiModelAvailable('gemini-4-hydrogen')) {
        try {
          const fallbackRes = await callCleanupModel('gemini-4-hydrogen');
          raw = (fallbackRes.text || '').trim();
        } catch (secondErr) {
          markGeminiModelCooldown('gemini-4-hydrogen', secondErr);
          if (!isGeminiRetryableError(secondErr)) throw secondErr;
        }
      }
      if (!raw && hasGroq) {
        const groqArr = await translateWithGroqBatched({
          items: unique,
          lang,
          targetLangName,
          localizedPmKisan,
          localizedApmc,
          extraNote: customNote,
        });
        const out: Record<string, string> = {};
        unique.forEach((src, i) => {
          const rawTr = typeof groqArr[i] === 'string' ? groqArr[i].trim() : '';
          const tr = localizePortalTermsInText(rawTr, lang);
          if (tr && !hasWrongIndianScript(tr, lang)) {
            out[src] = tr;
          }
        });
        return out;
      }
    } else if (hasGroq) {
      const groqArr = await translateWithGroqBatched({
        items: unique,
        lang,
        targetLangName,
        localizedPmKisan,
        localizedApmc,
        extraNote: customNote,
      });
      const out: Record<string, string> = {};
      unique.forEach((src, i) => {
        const rawTr = typeof groqArr[i] === 'string' ? groqArr[i].trim() : '';
        const tr = localizePortalTermsInText(rawTr, lang);
        if (tr && !hasWrongIndianScript(tr, lang)) {
          out[src] = tr;
        }
      });
      return out;
    }
    const arr = raw.trim() ? safeParseTranslationsArray(raw) : [];
    const out: Record<string, string> = {};
    unique.forEach((src, i) => {
      const rawTr = typeof arr[i] === 'string' ? arr[i].trim() : '';
      const tr = localizePortalTermsInText(rawTr, lang);
      if (tr && !hasWrongIndianScript(tr, lang)) {
        out[src] = tr;
      }
    });
    return out;
  } catch (err) {
    console.warn(`Non-fatal strict localization fallback (${lang}):`, err);
    return {};
  } finally {
    for (const [s, prev] of saved) {
      if (prev !== undefined && !cacheMap.has(s)) {
        cacheMap.set(s, prev);
      }
    }
  }
}

async function translateBatchServerSafe(
  lang: SupportedLang,
  texts: string[]
): Promise<Record<string, string>> {
  if (texts.length === 0) return {};
  try {
    const unique = Array.from(new Set(texts.filter((s) => typeof s === 'string' && s.trim())));
    if (unique.length === 0) return {};
    const geminiReady =
      Boolean(getGeminiClient()) &&
      (isGeminiModelAvailable('gemini-4-hydrogen') ||
        isGeminiModelAvailable('gemini-3.1-flash-lite'));
    const stepSize = geminiReady ? 55 : 24;
    const chunks: string[][] = [];
    for (let i = 0; i < unique.length; i += stepSize) {
      chunks.push(unique.slice(i, i + stepSize));
    }
    const out: Record<string, string> = {};
    const CONCURRENCY = geminiReady ? Math.min(4, chunks.length) : 1;
    let nextIdx = 0;
    await Promise.all(
      Array.from({ length: CONCURRENCY }, async () => {
        while (nextIdx < chunks.length) {
          const chunkIdx = nextIdx++;
          const resMap = await translateUncachedStrings(lang, chunks[chunkIdx]);
          Object.assign(out, resMap);
        }
      })
    );
    return out;
  } catch {
    return {};
  }
}

// Fast cached dynamic translation snapshot per language (instant client hydration on language switch)
app.get('/api/translations/bundle', (req, res) => {
  const lang = normalizeLang(req.query.lang);
  if (lang === 'en') {
    return res.json({ lang: 'en', translations: {} });
  }
  const cacheMap = translationMemoryCache[lang];
  const translations = Object.fromEntries(cacheMap.entries());
  res.setHeader('Cache-Control', 'no-cache');
  res.json({ lang, translations });
});

// Batch Translation API (Gemini-backed with model/Groq fallback and in-memory/disk cache)
app.post('/api/translate', async (req, res) => {
  try {
    const { targetLanguage, texts } = req.body ?? {};
    const lang = normalizeLang(targetLanguage);

    if (!Array.isArray(texts) || texts.length === 0) {
      return res.json({ translations: {} });
    }

    const translations = await translateUncachedStrings(lang, texts);
    res.json({ translations });
  } catch (error) {
    console.error('Batch translation error:', error);
    const errMsg = error instanceof Error ? error.message : String(error);
    const status =
      typeof (error as { status?: number })?.status === 'number'
        ? (error as { status: number }).status
        : 500;
    const resolved = (error as { resolved?: Record<string, string> })?.resolved;
    res.status(status >= 400 && status < 600 ? status : 500).json({
      error: `Unable to translate content: ${errMsg}`,
      ...(resolved ? { translations: resolved } : {}),
    });
  }
});

// Full Website Search API (Pages, Schemes, and all Agriculture Knowledge Items)
app.get('/api/search', async (req, res) => {
  try {
    await ensureSeeded();
    const rawQ = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const lang = normalizeLang(req.query.lang);
    const q = rawQ.toLowerCase();

    const [allSchemes, allAgri] = await Promise.all([
      db.select().from(schemes),
      db.select().from(agricultureItems),
    ]);

    const cacheMap = lang !== 'en' ? translationMemoryCache[lang] : null;
    const localizePage = (p: (typeof SITE_PAGES_CATALOG)[number]) => ({
      title: p.title,
      description: p.description,
      path: p.path,
      category: p.category,
    });

    if (!q) {
      return res.json({
        query: '',
        pages: SITE_PAGES_CATALOG.slice(0, 6).map(localizePage),
        schemes: allSchemes.slice(0, 4),
        agriculture: allAgri.slice(0, 6),
      });
    }

    const terms = q.split(/\s+/).filter(Boolean);
    const matchesAllTerms = (haystack: string) =>
      terms.every((term) => haystack.includes(term));

    const matchedPages = SITE_PAGES_CATALOG.filter((p) => {
      const trTitle = cacheMap?.get(p.title) || '';
      const trDesc = cacheMap?.get(p.description) || '';
      return matchesAllTerms(
        `${p.title} ${p.description} ${p.category} ${p.keywords} ${trTitle} ${trDesc}`.toLowerCase()
      );
    }).map(localizePage);

    const matchedSchemes = allSchemes.filter((s) => {
      const trName = cacheMap?.get(s.name) || '';
      const trBenefits = cacheMap?.get(s.benefits) || '';
      return matchesAllTerms(
        `${s.name} ${s.shortName} ${s.governmentLevel} ${s.stateName} ${s.category} ${s.overview} ${s.benefits} ${s.eligibilitySummary} ${s.requiredDocuments.join(' ')} ${trName} ${trBenefits}`.toLowerCase()
      );
    });

    const matchedAgri = allAgri.filter((a) => {
      const trTitle = cacheMap?.get(a.title) || '';
      const trSummary = cacheMap?.get(a.summary) || '';
      return matchesAllTerms(
        `${a.section} ${a.title} ${a.subtitle} ${a.summary} ${trTitle} ${trSummary} ${Object.entries(a.details || {})
          .map(([k, v]) => `${k} ${v}`)
          .join(' ')} ${(a.highlights || []).join(' ')}`.toLowerCase()
      );
    });

    res.json({
      query: rawQ,
      pages: matchedPages.slice(0, 6),
      schemes: matchedSchemes.slice(0, 8),
      agriculture: matchedAgri.slice(0, 12),
    });
  } catch (error) {
    console.error('Website search error:', error);
    res.status(500).json({ error: 'Unable to search platform records.' });
  }
});

function normalizeGroqAudioMeta(rawMime: unknown): { mimeType: string; ext: string } {
  const base = typeof rawMime === 'string' ? rawMime.split(';')[0].trim().toLowerCase() : '';
  switch (base) {
    case 'audio/ogg':
    case 'application/ogg':
      return { mimeType: 'audio/ogg', ext: 'ogg' };
    case 'audio/mp4':
    case 'audio/m4a':
    case 'audio/x-m4a':
    case 'audio/aac':
      return { mimeType: 'audio/mp4', ext: 'm4a' };
    case 'audio/wav':
    case 'audio/x-wav':
    case 'audio/wave':
      return { mimeType: 'audio/wav', ext: 'wav' };
    case 'audio/mpeg':
    case 'audio/mp3':
      return { mimeType: 'audio/mpeg', ext: 'mp3' };
    case 'audio/flac':
      return { mimeType: 'audio/flac', ext: 'flac' };
    case 'audio/webm':
    default:
      return { mimeType: 'audio/webm', ext: 'webm' };
  }
}

function isSilentPcmWav(buffer: Buffer): boolean {
  if (buffer.length <= 44) return false;
  if (buffer.toString('ascii', 0, 4) !== 'RIFF' || buffer.toString('ascii', 8, 12) !== 'WAVE') {
    return false;
  }
  const audioFormat = buffer.readUInt16LE(20);
  const bitsPerSample = buffer.readUInt16LE(34);
  if (audioFormat !== 1 || bitsPerSample !== 16) return false;

  // Locate 'data' chunk
  let offset = 12;
  let dataStart = -1;
  let dataSize = 0;
  while (offset + 8 <= buffer.length) {
    const chunkId = buffer.toString('ascii', offset, offset + 4);
    const chunkSize = buffer.readUInt32LE(offset + 4);
    if (chunkId === 'data') {
      dataStart = offset + 8;
      dataSize = Math.min(chunkSize, buffer.length - dataStart);
      break;
    }
    offset += 8 + chunkSize;
  }
  if (dataStart < 0 || dataSize < 2) return false;

  let peak = 0;
  let sumSq = 0;
  let sampleCount = 0;
  for (let i = dataStart; i + 1 < dataStart + dataSize; i += 2) {
    const sample = buffer.readInt16LE(i);
    const abs = Math.abs(sample);
    if (abs > peak) peak = abs;
    sumSq += sample * sample;
    sampleCount++;
  }
  const rms = sampleCount > 0 ? Math.sqrt(sumSq / sampleCount) : 0;
  return peak < 320 || rms < 45;
}

function isWhisperPromptEcho(text: string, nativeLangName: string): boolean {
  const cleaned = (text || '').trim();
  if (!cleaned) return false;
  if (/^indian\s+english\s+farmer\s+query\s+on\s+krishi\s+sangrah\b/i.test(cleaned)) {
    return true;
  }
  if (nativeLangName && cleaned.toLowerCase().startsWith(`${nativeLangName.toLowerCase()}:`)) {
    return true;
  }
  return false;
}

interface SpeechVocabCache {
  expiresAt: number;
  localizedBrand: string;
  whisperPromptBase: string;
  domainTermsSummary: string;
  localizedTermsSummary: string;
}

const speechVocabCacheByLang = new Map<SupportedLang, SpeechVocabCache>();

function readLocaleSpeechSeedTerms(lang: SupportedLang): string[] {
  const locFile = path.join(LOCALES_DIR, `${lang}.json`);
  if (!fs.existsSync(locFile)) return [];
  try {
    const parsed = JSON.parse(fs.readFileSync(locFile, 'utf8')) as {
      chatbot?: { assistantTitle?: string; quickPrompts?: string[] };
      agriculture?: { sections?: Record<string, { label?: string }> };
    };
    const terms: string[] = [];
    if (parsed.chatbot?.assistantTitle) {
      terms.push(parsed.chatbot.assistantTitle.trim());
    }
    if (parsed.agriculture?.sections) {
      for (const sec of Object.values(parsed.agriculture.sections)) {
        if (sec?.label) terms.push(sec.label.trim());
      }
    }
    return terms.filter(Boolean);
  } catch {
    return [];
  }
}

async function getSpeechDomainVocabulary(lang: SupportedLang): Promise<SpeechVocabCache> {
  const now = Date.now();
  const cached = speechVocabCacheByLang.get(lang);
  if (cached && cached.expiresAt > now) {
    return cached;
  }

  const localizedBrand = getLocalizedBrandName(lang);
  const coreTerms = [
    'Krishi Sangrah',
    'Krishi Mitra',
    'Wheat',
    'Paddy',
    'Rice',
    'Maize',
    'Cotton',
    'Sugarcane',
    'Mustard',
    'Soybean',
    'Groundnut',
    'Bajra',
    'Jowar',
    'Ragi',
    'Chickpea',
    'Pulses',
    'Turmeric',
    'Kharif',
    'Rabi',
    'Zaid',
    'Drip Irrigation',
    'Sprinkler Irrigation',
    'Vermicompost',
    'Biofertilizer',
    'Polyhouse',
    'Hydroponics',
    'AgTech',
    'Soil Health Card',
    'Weather & Spraying Planner',
    'Eligibility Checker',
    'Organic Farming',
    'Inorganic Farming',
    'Urea',
    'DAP',
    'NPK',
    'Potash',
    'Mandi',
    'MSP',
    'APMC',
    'KVK',
    'Krishi Vigyan Kendra',
    'PM-KISAN',
    'PMFBY',
    'Fasal Bima Yojana',
    'KCC',
    'Kisan Credit Card',
    'PM-KUSUM',
    'PMKSY',
    'PKVY',
    'e-NAM',
  ];

  const dynamicEnglishTerms: string[] = [];
  const localizedTerms: string[] = [localizedBrand, ...readLocaleSpeechSeedTerms(lang)];
  const langCache = lang !== 'en' ? translationMemoryCache[lang] : null;

  try {
    await ensureSeeded();
    const [schemeRows, agriRows] = await Promise.all([
      db.select({ shortName: schemes.shortName, name: schemes.name }).from(schemes),
      db.select({ title: agricultureItems.title }).from(agricultureItems),
    ]);
    for (const s of schemeRows) {
      if (s.shortName) dynamicEnglishTerms.push(s.shortName.trim());
      if (langCache && s.name) {
        const trName = langCache.get(s.name);
        if (trName) localizedTerms.push(trName.trim());
      }
    }
    for (const a of agriRows.slice(0, 60)) {
      if (a.title) {
        const cleanEn = a.title.replace(/\s*\([^)]*\)/g, '').trim();
        dynamicEnglishTerms.push(cleanEn);
        if (langCache) {
          const trTitle = langCache.get(a.title);
          if (trTitle) localizedTerms.push(trTitle.replace(/\s*\([^)]*\)/g, '').trim());
        }
      }
    }
    if (langCache) {
      for (const term of coreTerms) {
        const trTerm = langCache.get(term);
        if (trTerm) localizedTerms.push(trTerm.trim());
      }
    }
  } catch {
    // Use core + locale terms if DB query is unavailable
  }

  const uniqueEn = Array.from(new Set([...coreTerms, ...dynamicEnglishTerms])).filter(Boolean);
  const uniqueLocalized = Array.from(
    new Set([...localizedTerms, 'PM-KISAN', 'PMFBY', 'KCC', 'PM-KUSUM', 'e-NAM'])
  ).filter(Boolean);

  // For Whisper, keeping the prompt in the target language's native script strongly anchors
  // Whisper's output script for all Indian languages (especially non-Latin & whisperCode:null languages).
  const whisperPromptBase =
    lang === 'en'
      ? uniqueEn.slice(0, 48).join(', ')
      : uniqueLocalized.slice(0, 42).join(', ');

  const entry: SpeechVocabCache = {
    expiresAt: now + 5 * 60 * 1000,
    localizedBrand,
    whisperPromptBase,
    domainTermsSummary: uniqueEn.slice(0, 85).join(', '),
    localizedTermsSummary: uniqueLocalized.slice(0, 60).join(', '),
  };
  speechVocabCacheByLang.set(lang, entry);
  return entry;
}

async function refineAgriculturalTranscript(
  rawTranscript: string,
  lang: SupportedLang,
  vocab: SpeechVocabCache
): Promise<string> {
  if (isSilenceOrHallucinationTranscript(rawTranscript)) return '';
  const deterministic = applyDeterministicAgriCorrections(rawTranscript, lang);
  if (!deterministic || isSilenceOrHallucinationTranscript(deterministic)) return '';

  const langMeta = getLanguageMeta(lang);
  const ai = getGeminiClient();
  const hasGroq = Boolean(process.env.GROQ_API_KEY?.trim());
  if (!ai && !hasGroq) {
    return deterministic;
  }

  const inputHasWrongScript = lang !== 'en' && hasWrongIndianScript(deterministic, lang);

  const systemInstruction = `You are a speech-to-text post-processor for the "${vocab.localizedBrand}" ("Krishi Sangrah") Indian agricultural portal.
Your ONLY job is to fix phonetic speech-recognition errors caused by Indian English accents or regional Indian pronunciations.

ACTIVE LANGUAGE: ${langMeta.aiLanguagePrompt}
LOCALIZED DOMAIN VOCABULARY: ${vocab.localizedTermsSummary}
ENGLISH / ACRONYM VOCABULARY: ${vocab.domainTermsSummary}

STRICT RULES:
1. Fix ONLY obvious speech-recognition mishearings of agricultural words, crop names, farming practices, Indian government schemes, and website names (e.g., "Vita"/"weat"/"wheet" -> "Wheat" or its natural ${langMeta.englishName} word if spoken in ${langMeta.englishName}; "Trishisangra"/"Krisi sangra"/"त्रिशीसंग्रह"/"ત્રિશીસંગ્રહ" -> "${vocab.localizedBrand}" or "Krishi Sangrah"; "fossil bima" -> "Fasal Bima"; "PM Kishan" -> "PM-KISAN"; "karif" -> "Kharif"; "patty" -> "paddy"; "trip irrigation" -> "drip irrigation").
2. ${
    inputHasWrongScript
      ? `The upstream recognizer used a neighboring regional script instead of ${langMeta.aiLanguagePrompt}. Convert/correct the transcript naturally into ${langMeta.aiLanguagePrompt} while keeping official acronyms like PM-KISAN, PMFBY, KCC intact.`
      : `Preserve the speaker's exact intent, grammar, and language (keep ${langMeta.aiLanguagePrompt} if spoken in ${langMeta.englishName}; keep English if the user spoke English). NEVER answer the question, and NEVER add extra words.`
  }
3. If the transcript is already accurate, return it unchanged.`;

  const userPrompt = `Raw voice transcript (${langMeta.englishName}): "${deterministic}"`;

  try {
    let corrected = '';
    const invokeGeminiRefine = async (modelName: string, useLowThinking: boolean) => {
      const response = await ai!.models.generateContent({
        model: modelName,
        contents: userPrompt,
        config: {
          systemInstruction,
          ...(useLowThinking ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } } : {}),
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              correctedTranscript: { type: Type.STRING },
            },
            required: ['correctedTranscript'],
          },
        },
      });
      const parsed = JSON.parse(stripJsonCodeFence(response.text || '{}')) as {
        correctedTranscript?: string;
      };
      return typeof parsed.correctedTranscript === 'string'
        ? parsed.correctedTranscript.trim()
        : '';
    };

    // Prioritize Groq when Gemini free-tier quota is cooled down; otherwise cascade Gemini -> Flash Lite -> Groq
    if (ai && isGeminiModelAvailable('gemini-4-hydrogen')) {
      try {
        corrected = await invokeGeminiRefine('gemini-4-hydrogen', true);
      } catch (err) {
        markGeminiModelCooldown('gemini-4-hydrogen', err);
      }
    }

    if (!corrected && ai && isGeminiModelAvailable('gemini-3.1-flash-lite')) {
      try {
        corrected = await invokeGeminiRefine('gemini-3.1-flash-lite', false);
      } catch (err) {
        markGeminiModelCooldown('gemini-3.1-flash-lite', err);
      }
    }

    if (!corrected && hasGroq) {
      try {
        const groqJson = await callGroqJsonFallback(
          `${systemInstruction}\nReturn ONLY valid JSON: {"correctedTranscript":"..."}`,
          userPrompt
        );
        if (groqJson) {
          const parsed = JSON.parse(groqJson) as { correctedTranscript?: string };
          corrected =
            typeof parsed.correctedTranscript === 'string' ? parsed.correctedTranscript.trim() : '';
        }
      } catch (groqErr) {
        console.warn(
          'Groq transcript refinement failed, using deterministic result:',
          groqErr instanceof Error ? groqErr.message : groqErr
        );
      }
    }

    if (
      corrected &&
      corrected.length <= Math.max(deterministic.length * 2 + 25, 40) &&
      !hasWrongIndianScript(corrected, lang)
    ) {
      return applyDeterministicAgriCorrections(corrected, lang);
    }
  } catch (err) {
    console.warn(
      'Transcript refinement fallback to deterministic result:',
      err instanceof Error ? err.message : err
    );
  }

  return deterministic;
}

async function transcribeWithGroqWhisper(
  audioBuffer: Buffer,
  audioMeta: { mimeType: string; ext: string },
  lang: SupportedLang,
  vocab: SpeechVocabCache,
  groqApiKey: string
): Promise<{ ok: boolean; status: number; transcript: string; detectedLanguage: string | null }> {
  const langMeta = getLanguageMeta(lang);
  const formData = new FormData();
  const audioBlob = new Blob([new Uint8Array(audioBuffer)], { type: audioMeta.mimeType });
  formData.append('file', audioBlob, `voice-input.${audioMeta.ext}`);
  formData.append('model', 'whisper-large-v3');
  if (langMeta.whisperCode) {
    formData.append('language', langMeta.whisperCode);
  }
  formData.append(
    'prompt',
    lang === 'en'
      ? `Indian English farmer query on Krishi Sangrah: ${vocab.whisperPromptBase}.`
      : `${langMeta.nativeName}: ${vocab.whisperPromptBase}.`
  );
  formData.append('response_format', 'verbose_json');
  formData.append('temperature', '0');

  const groqResponse = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${groqApiKey}`,
    },
    body: formData,
  });

  const rawText = await groqResponse.text();
  let parsed: {
    text?: string;
    language?: string;
    segments?: Array<{
      text?: string;
      no_speech_prob?: number;
      avg_logprob?: number;
      compression_ratio?: number;
    }>;
  } = {};
  try {
    parsed = JSON.parse(rawText);
  } catch {
    parsed = {};
  }

  if (!groqResponse.ok) {
    console.error('Groq Speech-to-Text error:', groqResponse.status, rawText.slice(0, 200));
    return {
      ok: false,
      status: groqResponse.status,
      transcript: '',
      detectedLanguage: null,
    };
  }

  let transcript = typeof parsed.text === 'string' ? parsed.text.trim() : '';
  if (Array.isArray(parsed.segments) && parsed.segments.length > 0) {
    const speechSegments = parsed.segments.filter((seg) => {
      const noSpeech = typeof seg.no_speech_prob === 'number' ? seg.no_speech_prob : 0;
      const avgLogProb = typeof seg.avg_logprob === 'number' ? seg.avg_logprob : 0;
      const compression = typeof seg.compression_ratio === 'number' ? seg.compression_ratio : 1;
      return (
        noSpeech < 0.55 &&
        avgLogProb > -0.85 &&
        compression <= 2.4 &&
        !(noSpeech >= 0.3 && avgLogProb <= -0.65)
      );
    });
    transcript = speechSegments
      .map((seg) => (typeof seg.text === 'string' ? seg.text.trim() : ''))
      .filter(Boolean)
      .join(' ')
      .trim();
  }

  if (
    transcript &&
    (isSilenceOrHallucinationTranscript(transcript) ||
      isWhisperPromptEcho(transcript, langMeta.nativeName))
  ) {
    transcript = '';
  }

  return {
    ok: true,
    status: 200,
    transcript,
    detectedLanguage: typeof parsed.language === 'string' ? parsed.language : null,
  };
}

// Voice Audio Transcription (Groq Whisper + Gemini fallback + Context-Aware Agri Refinement)
app.post('/api/chatbot/transcribe', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const { audioBase64, mimeType = 'audio/webm', language } = req.body ?? {};
    if (!audioBase64 || typeof audioBase64 !== 'string') {
      return res.status(400).json({ error: 'Recorded audio payload is required.' });
    }
    const lang = normalizeLang(language);

    const ai = getGeminiClient();
    const groqApiKey = process.env.GROQ_API_KEY?.trim();
    if (!ai && !groqApiKey) {
      return res.status(503).json({
        error: 'Voice transcription is unavailable because no AI transcription API key is configured.',
      });
    }

    const cleanBase64 = (
      audioBase64.includes(',') ? audioBase64.slice(audioBase64.indexOf(',') + 1) : audioBase64
    ).trim();
    const audioBuffer = Buffer.from(cleanBase64, 'base64');

    if (audioBuffer.length < 100) {
      return res.status(400).json({ error: 'Recorded audio is empty or too short.' });
    }
    if (audioBuffer.length > 20 * 1024 * 1024) {
      return res.status(413).json({ error: 'Recorded audio exceeds the 20MB size limit.' });
    }

    const audioMeta = normalizeGroqAudioMeta(mimeType);
    if (audioMeta.ext === 'wav' && isSilentPcmWav(audioBuffer)) {
      return res.json({ transcript: '', detectedLanguage: null });
    }

    const langMeta = getLanguageMeta(lang);
    const vocab = await getSpeechDomainVocabulary(lang);

    let rawTranscript = '';
    let detectedLanguage: string | null = lang;
    let groqHandled = false;

    // 1. Primary when GROQ_API_KEY is configured: Groq whisper-large-v3 with localized agricultural prompt
    //    (preserves Gemini free-tier quota and avoids 404/429 cascades)
    if (groqApiKey) {
      const groqRes = await transcribeWithGroqWhisper(audioBuffer, audioMeta, lang, vocab, groqApiKey);
      if (!groqRes.ok && !ai) {
        return res.status(groqRes.status >= 400 && groqRes.status < 500 ? groqRes.status : 502).json({
          error: 'Unable to transcribe audio right now. Please try again.',
        });
      }
      if (groqRes.ok) {
        groqHandled = true;
        rawTranscript = groqRes.transcript;
        if (groqRes.detectedLanguage) {
          detectedLanguage = groqRes.detectedLanguage;
        }
      }
    }

    // 2. Fallback (only when GROQ_API_KEY is absent or Groq transcription failed): Gemini multimodal audio
    if (!groqHandled && !rawTranscript && ai) {
      const audioPart = {
        inlineData: {
          mimeType: audioMeta.mimeType,
          data: cleanBase64,
        },
      };
      const transcribePrompt = `Transcribe this spoken audio accurately.
Selected portal language: ${langMeta.aiLanguagePrompt}.
Speaker context: An Indian farmer speaking naturally on the "${vocab.localizedBrand}" ("Krishi Sangrah") portal in ${langMeta.englishName}, Indian English, or code-switched ${langMeta.englishName}/English.
If the speaker speaks in ${langMeta.englishName}, write strictly in ${langMeta.aiLanguagePrompt}. If the speaker speaks clearly in English, write accurate English.
Localized agricultural & website vocabulary: ${vocab.localizedTermsSummary}.
English / acronym agricultural vocabulary: ${vocab.domainTermsSummary}.
Accurately recognize agricultural crops, farming terms, government schemes, and website names (for example: "Wheat" rather than "Vita", "${vocab.localizedBrand}" / "Krishi Sangrah" rather than "Trishisangra", "Fasal Bima" rather than "fossil bima", "PM-KISAN", "KCC", "Kharif", "Rabi").
Output ONLY the transcribed text in plain text with no quotes, labels, or explanation. If there is only silence or background noise, return an empty string.`;

      if (isGeminiModelAvailable('gemini-3.1-flash-lite')) {
        try {
          const flashLiteRes = await ai.models.generateContent({
            model: 'gemini-3.1-flash-lite',
            contents: { parts: [audioPart, { text: transcribePrompt }] },
          });
          rawTranscript = flashLiteRes.text?.trim() || '';
        } catch (err) {
          markGeminiModelCooldown('gemini-3.1-flash-lite', err);
          console.warn(
            'gemini-3.1-flash-lite audio transcription error:',
            err instanceof Error ? err.message : err
          );
        }
      }

      if (!rawTranscript && isGeminiModelAvailable('gemini-4-hydrogen')) {
        try {
          const fallbackRes = await ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: { parts: [audioPart, { text: transcribePrompt }] },
            config: {
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            },
          });
          rawTranscript = fallbackRes.text?.trim() || '';
        } catch (fallbackErr) {
          markGeminiModelCooldown('gemini-4-hydrogen', fallbackErr);
          console.warn(
            'gemini-4-hydrogen audio transcription error:',
            fallbackErr instanceof Error ? fallbackErr.message : fallbackErr
          );
        }
      }
    }

    if (
      !rawTranscript ||
      isSilenceOrHallucinationTranscript(rawTranscript) ||
      isWhisperPromptEcho(rawTranscript, langMeta.nativeName)
    ) {
      return res.json({ transcript: '', detectedLanguage: null });
    }

    // 3. Context-aware agricultural & Indian-accent phonetic refinement across all 20 languages
    const transcript = await refineAgriculturalTranscript(rawTranscript, lang, vocab);
    if (!transcript || isSilenceOrHallucinationTranscript(transcript)) {
      return res.json({ transcript: '', detectedLanguage: null });
    }

    res.json({
      transcript,
      detectedLanguage,
    });
  } catch (error) {
    console.error('Audio transcription error:', error);
    res.status(500).json({
      error: 'Unable to transcribe audio right now. Please try again.',
    });
  }
});

// Context-aware transcript refinement for browser SpeechRecognition fallback
app.post('/api/chatbot/refine-transcript', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const { transcript, language } = req.body ?? {};
    if (typeof transcript !== 'string' || isSilenceOrHallucinationTranscript(transcript)) {
      return res.json({ transcript: '' });
    }
    const lang = normalizeLang(language);
    const vocab = await getSpeechDomainVocabulary(lang);
    const refined = await refineAgriculturalTranscript(transcript.trim(), lang, vocab);
    res.json({
      transcript: isSilenceOrHallucinationTranscript(refined) ? '' : refined,
    });
  } catch (error) {
    console.error('Transcript refinement error:', error);
    const lang = normalizeLang(req.body?.language);
    const raw = typeof req.body?.transcript === 'string' ? req.body.transcript.trim() : '';
    const corrected = applyDeterministicAgriCorrections(raw, lang);
    res.json({ transcript: isSilenceOrHallucinationTranscript(corrected) ? '' : corrected });
  }
});

// AI Chatbot History & Message
app.get('/api/chatbot/history', optionalAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const sessionKey = String(req.query.sessionKey || 'default');
    const convs = req.dbUser
      ? await db
          .select()
          .from(chatConversations)
          .where(eq(chatConversations.userId, req.dbUser.id))
          .orderBy(desc(chatConversations.createdAt))
          .limit(1)
      : await db
          .select()
          .from(chatConversations)
          .where(eq(chatConversations.sessionKey, sessionKey))
          .orderBy(desc(chatConversations.createdAt))
          .limit(1);

    if (convs.length === 0) {
      return res.json({ messages: [] });
    }

    const msgs = await db
      .select()
      .from(chatMessages)
      .where(eq(chatMessages.conversationId, convs[0].id))
      .orderBy(chatMessages.id);

    res.json({ messages: msgs });
  } catch (error) {
    console.error('Chatbot history error:', error);
    res.status(500).json({ error: 'Failed to load conversation history.' });
  }
});

app.delete('/api/chatbot/history', optionalAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const sessionKey = String(req.query.sessionKey || 'default');
    const convs = req.dbUser
      ? await db
          .select({ id: chatConversations.id })
          .from(chatConversations)
          .where(eq(chatConversations.userId, req.dbUser.id))
      : await db
          .select({ id: chatConversations.id })
          .from(chatConversations)
          .where(eq(chatConversations.sessionKey, sessionKey));

    for (const conv of convs) {
      await db.delete(chatMessages).where(eq(chatMessages.conversationId, conv.id));
    }

    res.json({ cleared: true });
  } catch (error) {
    console.error('Clear chatbot history error:', error);
    res.status(500).json({ error: 'Failed to clear conversation history.' });
  }
});

app.post('/api/chatbot/message', optionalAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const { message, language = 'en', sessionKey = 'default' } = req.body ?? {};
    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ error: 'Message text is required.' });
    }

    const ai = getGeminiClient();
    const hasGroq = Boolean(process.env.GROQ_API_KEY?.trim());
    if (!ai && !hasGroq) {
      return res.status(503).json({
        error:
          'AI Assistant service is temporarily unavailable because GEMINI_API_KEY is not configured in the server environment.',
      });
    }

    // Find or create conversation
    let conversationId: number;
    const existingConvs = req.dbUser
      ? await db
          .select()
          .from(chatConversations)
          .where(eq(chatConversations.userId, req.dbUser.id))
          .orderBy(desc(chatConversations.createdAt))
          .limit(1)
      : await db
          .select()
          .from(chatConversations)
          .where(eq(chatConversations.sessionKey, String(sessionKey)))
          .orderBy(desc(chatConversations.createdAt))
          .limit(1);

    if (existingConvs.length > 0) {
      conversationId = existingConvs[0].id;
    } else {
      const [createdConv] = await db
        .insert(chatConversations)
        .values({
          userId: req.dbUser?.id ?? null,
          sessionKey: String(sessionKey),
          title: 'Farmer Assistant Chat',
        })
        .returning();
      conversationId = createdConv.id;
    }

    // Load recent conversation history for context
    const recentMsgs = await db
      .select()
      .from(chatMessages)
      .where(eq(chatMessages.conversationId, conversationId))
      .orderBy(desc(chatMessages.id))
      .limit(8);

    // Save user message
    await db.insert(chatMessages).values({
      conversationId,
      role: 'user',
      content: message.trim(),
    });

    // Load complete website data from PostgreSQL (all schemes + all 92 agri guides + optional signed-in farmer profile)
    const [allSchemes, allAgri, profileRows] = await Promise.all([
      db.select().from(schemes),
      db.select().from(agricultureItems),
      req.dbUser
        ? db
            .select()
            .from(farmerProfiles)
            .where(eq(farmerProfiles.userId, req.dbUser.id))
            .limit(1)
        : Promise.resolve([]),
    ]);

    const userProfile = profileRows[0] ?? null;

    const websiteFeaturesContext = SITE_PAGES_CATALOG.map(
      (p) => `- ${p.title} [Route: ${p.path}]: ${p.description}`
    ).join('\n');

    const lang = normalizeLang(language);
    const langMeta = getLanguageMeta(lang);
    const cacheMap = lang !== 'en' ? translationMemoryCache[lang] : null;
    const queryLower = `${message.trim()} ${recentMsgs.map((m) => m.content).join(' ')}`.toLowerCase();
    const queryWords = queryLower
      .split(/[^\p{L}\p{N}]+/u)
      .filter((w) => w.length >= 2);

    const scoredSchemes = allSchemes
      .map((s) => {
        const trName = cacheMap?.get(s.name) || '';
        const trBenefits = cacheMap?.get(s.benefits) || '';
        const hay = `${s.slug} ${s.name} ${trName} ${s.shortName} ${s.stateName} ${s.category} ${s.overview} ${s.benefits} ${trBenefits} ${s.eligibilitySummary}`.toLowerCase();
        let score = s.isPopular ? 1 : 0;
        for (const w of queryWords) {
          if (s.shortName.toLowerCase().includes(w) || s.name.toLowerCase().includes(w) || trName.toLowerCase().includes(w)) {
            score += 5;
          } else if (s.stateName.toLowerCase().includes(w) || hay.includes(w)) {
            score += 2;
          }
        }
        return { scheme: s, score };
      })
      .sort((a, b) => b.score - a.score);

    const detailedSchemes = scoredSchemes.slice(0, 8).map(({ scheme: s }) => {
      const rules = s.eligibilityRules;
      const ruleSummary = [
        rules.states?.length ? `States: ${rules.states.join(', ')}` : '',
        rules.farmerCategories?.length ? `Categories: ${rules.farmerCategories.join(', ')}` : '',
        rules.minLandAcres !== undefined ? `MinAcres: ${rules.minLandAcres}` : '',
        rules.maxLandAcres !== undefined ? `MaxAcres: ${rules.maxLandAcres}` : '',
      ]
        .filter(Boolean)
        .join('; ');
      return `- [Route: /schemes/${s.slug}] ${s.name} (${s.shortName}, ${s.governmentLevel}, ${s.stateName}, ${s.category})
  Benefits: ${s.benefits} | Eligibility: ${s.eligibilitySummary} (${ruleSummary})
  Docs: ${s.requiredDocuments.join(', ')} | Portal: ${s.officialUrl}`;
    });

    const compactOtherSchemes = scoredSchemes
      .slice(8)
      .map(
        ({ scheme: s }) =>
          `- [/schemes/${s.slug}] ${s.shortName} (${s.stateName}, ${s.category}): ${s.benefits}`
      );

    const schemeContext = `${detailedSchemes.join('\n')}\nOTHER VERIFIED SCHEMES:\n${compactOtherSchemes.join('\n')}`;

    const scoredAgri = allAgri
      .map((a) => {
        const trTitle = cacheMap?.get(a.title) || '';
        const trSubtitle = cacheMap?.get(a.subtitle) || '';
        const trSummary = cacheMap?.get(a.summary) || '';
        const hay = `${a.section} ${a.title} ${trTitle} ${a.subtitle} ${trSubtitle} ${a.summary} ${trSummary} ${Object.values(a.details || {}).join(' ')} ${(a.highlights || []).join(' ')}`.toLowerCase();
        let score = 0;
        for (const w of queryWords) {
          if (a.title.toLowerCase().includes(w) || trTitle.toLowerCase().includes(w)) score += 4;
          else if (a.section.toLowerCase().includes(w)) score += 3;
          else if (hay.includes(w)) score += 1;
        }
        return { item: a, score };
      })
      .sort((a, b) => b.score - a.score);

    const topMatched = scoredAgri.slice(0, 12).map((s) => s.item);

    const agriContext = `FARMING INFORMATION SECTIONS: /agriculture/crop, /agriculture/soil, /agriculture/animal, /agriculture/organic, /agriculture/inorganic
TECHNOLOGIES SECTION (${allAgri.length} total guides across Farming Info & Technologies): /technologies, /technologies/irrigation, /technologies/protected, /technologies/machinery, /technologies/precision, /technologies/foreign
MOST RELEVANT AGRICULTURE & TECHNOLOGY GUIDES:
${topMatched
  .map((a) => {
    const detailPairs = Object.entries(a.details || {})
      .slice(0, 4)
      .map(([k, v]) => `${k}: ${v}`)
      .join(' | ');
    const itemPath = a.section === 'technology' ? '/technologies' : `/agriculture/${a.section}`;
    return `- [${a.section.toUpperCase()} | ${itemPath}] ${a.title}: ${a.summary} (${detailPairs})`;
  })
  .join('\n')}`;

    const profileContext = userProfile
      ? `SIGNED-IN FARMER PROFILE:
Name: ${userProfile.fullName}, State: ${userProfile.state || 'Not set'}, District: ${userProfile.district || 'Not set'}, Category: ${userProfile.farmerCategory || 'Not set'}, Landholding Acres: ${userProfile.landHoldingAcres || 'Not set'}, Main Crop: ${userProfile.mainCrop || 'Not set'}, Irrigation: ${userProfile.irrigationAvailability || 'Not set'}`
      : 'USER STATUS: Guest visitor.';

    const langLabel = langMeta.aiLanguagePrompt;
    const localizedPmKisan = getLocalizedPmKisan(lang);
    const localizedApmc = getLocalizedApmc(lang);

    const orderedRecent = [...recentMsgs].reverse();
    const foreignHistoryMsgs = orderedRecent
      .map((m) => m.content)
      .filter(
        (txt) =>
          hasWrongIndianScript(txt, lang) ||
          (lang !== 'en' && !hasTargetRegionalScript(txt, lang))
      );
    const historyTrMap =
      foreignHistoryMsgs.length > 0
        ? await translateBatchServerSafe(lang, foreignHistoryMsgs)
        : {};

    const historyText = orderedRecent
      .map((m) => {
        const cleanContent = localizePortalTermsInText(historyTrMap[m.content] || m.content, lang);
        return `${m.role === 'user' ? 'Farmer' : 'Assistant'}: ${cleanContent}`;
      })
      .join('\n');

    const systemInstruction = `You are the official AI & Voice Assistant for the "KRISHI SANGRAH" educational agricultural platform.
You know EVERYTHING about the KRISHI SANGRAH website: every page, tool (Eligibility Checker, Real-Time Weather & Daily Activity Planner in Dashboard, Scheme Directory, AI Assistant, Multilingual switcher across 20 Indian languages), all government schemes, and all ${allAgri.length} agricultural guides across Crops, Soil Information, Farm Animals, Organic Farming, Inorganic Farming, and Modern & Foreign Technologies.

CRITICAL LANGUAGE ENFORCEMENT RULE:
The currently selected website language is ${langLabel}.
1. You MUST write 100% of your "reply" AND 100% of every "links[].label" strictly and naturally in ${langLabel}, using warm, concise, clear farmer-friendly language.
2. NEVER output English sentences, English headings, English UI/tool/page names (such as "Weather & Spraying Planner", "Real-Time Weather & Daily Activity Planner", "Eligibility Checker", "Farmer Dashboard", "Modern & Foreign AgTech", "Drip Irrigation", "Organic Farming", "Inorganic Farming", or "KRISHI SANGRAH" in English letters when a natural localized name exists), and NEVER append English words in parentheses like "(Spraying)", "(Irrigation)", "(Harvesting)", "(Drip Irrigation)", "(AgTech)", or "(APMC)".
3. Translate ALL government scheme names, scheme descriptions, benefits, eligibility rules, and agricultural/technical terminology (AgTech, drip irrigation, spraying planner, polyhouse, hydroponics, soil reclamation, biofertilizers, integrated nutrient management) completely into ${langLabel}.
4. ${
      lang !== 'en'
        ? `ALWAYS write "PM-KISAN" strictly in ${langLabel} as "${localizedPmKisan}" (NEVER write English "PM-KISAN" or "(PM-KISAN)"). ALWAYS write "APMC" and "Agricultural Produce Market Committee" strictly in ${langLabel} as "${localizedApmc}" (NEVER write English "APMC" or "(APMC)"). Keep ONLY other widely recognized official scheme acronyms (PMFBY, KCC, PM-KUSUM, PMKSY, e-NAM, KVK, CSC), essential scientific abbreviations (NPK, pH, UV, GPS), and official .gov.in portal URLs (such as pmkisan.gov.in) when helpful, explaining everything clearly in ${langLabel}.`
        : 'Keep official scheme acronyms (such as PM-KISAN, APMC, PMFBY, KCC, PM-KUSUM, PMKSY, e-NAM, KVK, CSC), essential scientific abbreviations (NPK, pH, UV, GPS), and official .gov.in portal URLs when helpful.'
    } NEVER write raw ASCII internal route paths (like /dashboard, /schemes, /eligibility, or /technologies) inside the "reply" prose — refer to pages strictly in ${langLabel} and put ASCII routes ONLY inside "links[].path".
5. NEVER respond in a different or unrelated language, and NEVER mix multiple Indian languages or scripts together (for example, NEVER put Kannada words inside Hindi, or Hindi words inside Kannada), even if previous conversation turns or the farmer's message contain words from another language.

STRICT GROUNDING RULES:
1. Rely ONLY on the KRISHI SANGRAH KNOWLEDGE BASE below for government scheme benefits, eligibility, documents, official portal links, platform features, and crop/soil/animal/tech specifications.
2. NEVER invent scheme amounts, deadlines, subsidy percentages, or portal URLs not present in the knowledge base.
3. If asked about something NOT covered by the KRISHI SANGRAH knowledge base, state clearly in ${langLabel} that it is not in verified records and direct the farmer to official portals (myscheme.gov.in, pmkisan.gov.in, pmfby.gov.in, agricoop.gov.in) or their nearest Krishi Vigyan Kendra / CSC.
4. When relevant, mention which KRISHI SANGRAH section or tool to visit (in ${langLabel}) and include 1 to 4 exact matching internal routes in the "links" array (using ONLY routes from the knowledge base such as "/", "/schemes", "/schemes/<slug>", "/eligibility", "/dashboard", "/agriculture/crop", "/agriculture/soil", "/agriculture/animal", "/agriculture/organic", "/agriculture/inorganic", "/technologies", "/technologies/irrigation", "/technologies/protected", "/technologies/machinery", "/technologies/precision", "/technologies/foreign", "/agri-map", "/about", "/contact").
5. Always remind farmers when discussing eligibility that final eligibility is determined by the concerned government department.

${profileContext}

WEBSITE PAGES, TOOLS & NAVIGATION:
${websiteFeaturesContext}

VERIFIED SCHEMES KNOWLEDGE BASE (${allSchemes.length} schemes):
${schemeContext}

VERIFIED AGRICULTURE KNOWLEDGE BASE (${allAgri.length} items across 6 sections):
${agriContext}`;

    const promptContent = historyText
      ? `Previous conversation:\n${historyText}\n\nFarmer: ${message.trim()}`
      : `Farmer: ${message.trim()}`;

    const responseSchema = {
      type: Type.OBJECT,
      properties: {
        reply: {
          type: Type.STRING,
          description: 'Helpful, accurate farmer-friendly answer grounded in KRISHI SANGRAH website data.',
        },
        links: {
          type: Type.ARRAY,
          description: '1 to 4 relevant internal KRISHI SANGRAH website routes to help the user navigate directly.',
          items: {
            type: Type.OBJECT,
            properties: {
              label: { type: Type.STRING },
              path: { type: Type.STRING },
              category: { type: Type.STRING },
            },
          },
        },
      },
      required: ['reply', 'links'],
    };

    const callModel = async (modelName: string, useLowThinking: boolean) =>
      ai!.models.generateContent({
        model: modelName,
        contents: promptContent,
        config: {
          systemInstruction,
          ...(useLowThinking ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } } : {}),
          responseMimeType: 'application/json',
          responseSchema,
        },
      });

    const clipText = (txt: string, maxLen: number) =>
      txt.length > maxLen ? `${txt.slice(0, maxLen - 1)}…` : txt;

    const groqPagesContext = SITE_PAGES_CATALOG.map(
      (p) => `- ${p.path}: ${p.title}`
    ).join('\n');

    const groqDetailedSchemes = scoredSchemes.slice(0, 4).map(({ scheme: s }) => {
      const rules = s.eligibilityRules;
      const ruleSummary = [
        rules.states?.length ? `States:${rules.states.slice(0, 4).join(',')}` : '',
        rules.farmerCategories?.length ? `Cat:${rules.farmerCategories.join(',')}` : '',
        rules.minLandAcres !== undefined ? `MinAcres:${rules.minLandAcres}` : '',
        rules.maxLandAcres !== undefined ? `MaxAcres:${rules.maxLandAcres}` : '',
      ]
        .filter(Boolean)
        .join(';');
      return `- [/schemes/${s.slug}] ${s.name} (${s.shortName}, ${s.stateName}): ${clipText(s.benefits, 180)} | Elig: ${clipText(s.eligibilitySummary, 140)}${ruleSummary ? ` (${ruleSummary})` : ''} | Docs: ${s.requiredDocuments.slice(0, 4).join(', ')} | ${s.officialUrl}`;
    });

    const groqCompactSchemes = scoredSchemes
      .slice(4, 16)
      .map(
        ({ scheme: s }) =>
          `- [/schemes/${s.slug}] ${s.shortName} (${s.stateName}): ${clipText(s.benefits, 85)}`
      );

    const groqAgriContext = scoredAgri
      .slice(0, 6)
      .map(({ item: a }) => {
        const detailPairs = Object.entries(a.details || {})
          .slice(0, 2)
          .map(([k, v]) => `${k}: ${clipText(String(v), 70)}`)
          .join(' | ');
        const itemPath = a.section === 'technology' ? '/technologies' : `/agriculture/${a.section}`;
        return `- [${a.section.toUpperCase()} ${itemPath}] ${a.title}: ${clipText(a.summary, 140)}${detailPairs ? ` (${detailPairs})` : ''}`;
      })
      .join('\n');

    const groqHistoryText = orderedRecent
      .slice(-4)
      .map((m) => {
        const cleanContent = localizePortalTermsInText(historyTrMap[m.content] || m.content, lang);
        return `${m.role === 'user' ? 'Farmer' : 'Assistant'}: ${clipText(cleanContent, 400)}`;
      })
      .join('\n');

    const groqPromptContent = groqHistoryText
      ? `Previous conversation:\n${groqHistoryText}\n\nFarmer: ${clipText(message.trim(), 1200)}`
      : `Farmer: ${clipText(message.trim(), 1200)}`;

    const groqSystem = `You are the AI & Voice Assistant for the "KRISHI SANGRAH" agricultural platform.
LANGUAGE RULE:
The selected website language is ${langLabel}.
1. Write 100% of "reply" and 100% of every "links[].label" strictly and naturally in ${langLabel} (warm, clear farmer-friendly tone).
2. ${
      lang !== 'en'
        ? `NEVER output English sentences, UI/tool names, or English words in parentheses; translate ALL government scheme names, descriptions, and farming/platform terms completely into ${langLabel}. ALWAYS write "PM-KISAN" strictly as "${localizedPmKisan}" (NEVER English "PM-KISAN" or "(PM-KISAN)") and ALWAYS write "APMC" strictly as "${localizedApmc}" (NEVER English "APMC" or "(APMC)"). Keep ONLY other official acronyms (PMFBY, KCC, PM-KUSUM, PMKSY, e-NAM, KVK, CSC, NPK, pH, GPS) and .gov.in URLs.`
        : 'Keep official acronyms (PM-KISAN, APMC, PMFBY, KCC, PM-KUSUM, PMKSY, e-NAM, KVK, CSC, NPK, pH, GPS) and .gov.in URLs.'
    } Put ASCII routes ONLY inside "links[].path", never in "reply".
3. NEVER mix unrelated regional scripts/languages.
GROUNDING RULES:
- Use ONLY the verified data below. Do NOT invent amounts, subsidies, or URLs.
- If a topic is missing from records, state so in ${langLabel} and refer to myscheme.gov.in, agricoop.gov.in, or nearest KVK/CSC.
- Remind users that final scheme eligibility is decided by the concerned government department.
- Include 1 to 4 exact matching internal routes in "links".

${profileContext}

PAGES:
${groqPagesContext}

TOP SCHEMES (${allSchemes.length} total):
${groqDetailedSchemes.join('\n')}
OTHER SCHEMES:
${groqCompactSchemes.join('\n')}

AGRI GUIDES (${allAgri.length} total):
${groqAgriContext}

OUTPUT FORMAT (STRICT JSON):
Return ONLY valid JSON:
{
  "reply": "<Helpful answer written 100% in ${langLabel}>",
  "links": [{"label": "<Link text in ${langLabel}>", "path": "<Exact ASCII route from knowledge base>", "category": "<Category>"}]
}`;

    let rawText = '';
    if (ai) {
      let lastGeminiErr: unknown = null;
      if (isGeminiModelAvailable('gemini-4-hydrogen')) {
        try {
          const response = await callModel('gemini-4-hydrogen', true);
          rawText = response.text?.trim() || '';
        } catch (firstErr) {
          markGeminiModelCooldown('gemini-4-hydrogen', firstErr);
          if (!isGeminiRetryableError(firstErr)) throw firstErr;
          lastGeminiErr = firstErr;
        }
      }

      if (!rawText && isGeminiModelAvailable('gemini-3.1-flash-lite')) {
        try {
          const fallbackRes = await callModel('gemini-3.1-flash-lite', false);
          rawText = fallbackRes.text?.trim() || '';
        } catch (secondErr) {
          markGeminiModelCooldown('gemini-3.1-flash-lite', secondErr);
          if (!isGeminiRetryableError(secondErr)) throw secondErr;
          lastGeminiErr = secondErr;
        }
      }

      if (!rawText && hasGroq) {
        try {
          rawText = (await callGroqJsonFallback(groqSystem, groqPromptContent)) || '';
        } catch (groqErr) {
          console.warn('Groq chat fallback failed:', groqErr);
        }
      }

      if (!rawText && lastGeminiErr) {
        throw lastGeminiErr;
      }
    } else {
      rawText = (await callGroqJsonFallback(groqSystem, groqPromptContent)) || '';
    }

    const allowedPaths = new Set([
      '/',
      '/schemes',
      '/eligibility',
      '/dashboard',
      '/agri-map',
      '/chatbot',
      '/about',
      '/contact',
      '/login',
      '/register',
      '/agriculture/crop',
      '/agriculture/soil',
      '/agriculture/animal',
      '/agriculture/organic',
      '/agriculture/inorganic',
      '/technologies',
      '/technologies/irrigation',
      '/technologies/protected',
      '/technologies/machinery',
      '/technologies/precision',
      '/technologies/foreign',
      ...allSchemes.map((s) => `/schemes/${s.slug}`),
    ]);

    let replyText = '';
    let navLinks: Array<{ label: string; path: string; category?: string }> = [];

    try {
      const parsed = JSON.parse(stripJsonCodeFence(rawText)) as {
        reply?: string;
        links?: Array<{ label?: string; path?: string; category?: string }>;
      };
      replyText = (parsed.reply || '').trim();
      if (Array.isArray(parsed.links)) {
        const seenPaths = new Set<string>();
        navLinks = parsed.links
          .filter(
            (l) =>
              l &&
              typeof l.label === 'string' &&
              typeof l.path === 'string' &&
              allowedPaths.has(l.path.trim()) &&
              !seenPaths.has(l.path.trim()) &&
              Boolean(seenPaths.add(l.path.trim()))
          )
          .slice(0, 4)
          .map((l) => ({
            label: l.label!.trim(),
            path: l.path!.trim(),
            category: l.category?.trim() || 'Website Link',
          }));
      }
    } catch {
      replyText = stripJsonCodeFence(rawText);
    }

    if (!replyText) {
      const fallbackEn =
        'I could not generate a verified response right now. Please explore Government Schemes or try asking again.';
      if (lang === 'en') {
        replyText = fallbackEn;
      } else {
        const trMap = await translateBatchServerSafe(lang, [fallbackEn]);
        replyText = localizePortalTermsInText(trMap[fallbackEn] || fallbackEn, lang);
      }
    } else {
      replyText = localizePortalTermsInText(replyText, lang);
      navLinks = navLinks.map((lnk) => ({
        ...lnk,
        label: localizePortalTermsInText(lnk.label, lang),
      }));

      // Enforce strict single-language script purity and remove leaked English UI/technical words
      const needsPurityCleanup = (txt: string) =>
        hasWrongIndianScript(txt, lang) ||
        (lang !== 'en' &&
          (!hasTargetRegionalScript(txt, lang) || hasUnwantedEnglishInRegionalText(txt, lang)));

      const dirtyTexts: string[] = [];
      if (needsPurityCleanup(replyText)) {
        dirtyTexts.push(replyText);
      }
      for (const lnk of navLinks) {
        if (needsPurityCleanup(lnk.label)) {
          dirtyTexts.push(lnk.label);
        }
      }
      if (dirtyTexts.length > 0) {
        const cleanMap = await translateUncachedStringsWithNote(
          lang,
          dirtyTexts,
          `Convert every remaining English phrase, government scheme name or description, UI tool name, agricultural term, or parenthetical English gloss strictly into ${langLabel}, writing "PM-KISAN" as "${localizedPmKisan}" and "APMC" as "${localizedApmc}" (never English "PM-KISAN" or "APMC") and removing unnecessary English words.`
        );
        if (cleanMap[replyText]) {
          replyText = localizePortalTermsInText(cleanMap[replyText], lang);
        }
        navLinks = navLinks.map((lnk) => ({
          ...lnk,
          label: localizePortalTermsInText(cleanMap[lnk.label] || lnk.label, lang),
        }));
      }
    }

    await db.insert(chatMessages).values({
      conversationId,
      role: 'assistant',
      content: replyText,
    });

    res.json({ reply: replyText, links: navLinks });
  } catch (error) {
    console.error('Chatbot message error:', error);
    const errMsg = error instanceof Error ? error.message : String(error);
    const status = typeof (error as { status?: number })?.status === 'number' ? (error as { status: number }).status : 500;
    if (status === 400 || status === 403 || errMsg.includes('API_KEY_INVALID') || errMsg.includes('PERMISSION_DENIED')) {
      return res.status(status === 403 ? 403 : 400).json({
        error: 'Gemini API key permission denied or invalid. Please check GEMINI_API_KEY in Settings > Secrets.',
      });
    }
    res.status(status >= 400 && status < 600 ? status : 500).json({
      error: `Unable to reach the Farmer Assistant: ${errMsg}`,
    });
  }
});

// Admin Protected Routes
app.get('/api/admin/overview', requireAuth, requireAdmin, async (_req, res) => {
  try {
    await ensureSeeded();
    const [farmerRows, schemeRows, agriRows, inquiryRows] = await Promise.all([
      db
        .select({
          id: users.id,
          email: users.email,
          fullName: users.fullName,
          mobileNumber: users.mobileNumber,
          role: users.role,
          createdAt: users.createdAt,
          state: farmerProfiles.state,
          district: farmerProfiles.district,
          farmerCategory: farmerProfiles.farmerCategory,
          mainCrop: farmerProfiles.mainCrop,
        })
        .from(users)
        .leftJoin(farmerProfiles, eq(users.id, farmerProfiles.userId))
        .orderBy(desc(users.createdAt)),
      db.select().from(schemes).orderBy(schemes.id),
      db.select().from(agricultureItems).orderBy(agricultureItems.id),
      db.select().from(contactMessages).orderBy(desc(contactMessages.createdAt)).limit(25),
    ]);

    res.json({
      farmers: farmerRows,
      schemes: schemeRows,
      agricultureItems: agriRows,
      inquiries: inquiryRows,
    });
  } catch (error) {
    console.error('Admin overview error:', error);
    res.status(500).json({ error: 'Failed to load admin overview.' });
  }
});

app.post('/api/admin/schemes', requireAuth, requireAdmin, async (req, res) => {
  try {
    await ensureSeeded();
    const body = req.body ?? {};
    if (!body.name || !body.shortName || !body.governmentLevel || !body.category || !body.overview || !body.benefits || !body.officialUrl) {
      return res.status(400).json({ error: 'Missing required scheme fields.' });
    }
    const slug =
      body.slug ||
      String(body.shortName)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '') +
        '-' +
        Date.now().toString().slice(-4);

    const govLevel = body.governmentLevel === 'State' ? 'State' : 'Central';
    const resolvedState =
      govLevel === 'Central' ? 'All India' : String(body.stateName || 'All India').trim();

    const [created] = await db
      .insert(schemes)
      .values({
        slug,
        name: String(body.name).trim(),
        shortName: String(body.shortName).trim(),
        governmentLevel: govLevel,
        stateName: resolvedState,
        category: String(body.category).trim(),
        targetCategories: Array.isArray(body.targetCategories) && body.targetCategories.length > 0
          ? body.targetCategories
          : ['Marginal (< 1 ha)', 'Small (1-2 ha)'],
        overview: String(body.overview).trim(),
        objectives: Array.isArray(body.objectives) ? body.objectives : [String(body.overview).trim()],
        benefits: String(body.benefits).trim(),
        eligibilitySummary: String(body.eligibilitySummary || 'Refer to official portal guidelines.').trim(),
        eligibilityRules: body.eligibilityRules || {
          states: [resolvedState],
          notes: ['Verify official department criteria before applying.'],
        },
        requiredDocuments: Array.isArray(body.requiredDocuments)
          ? body.requiredDocuments
          : ['Aadhaar Card', 'Land Record', 'Bank Passbook'],
        applicationProcedure: Array.isArray(body.applicationProcedure)
          ? body.applicationProcedure
          : ['Visit the official government portal and follow registration steps.'],
        officialUrl: String(body.officialUrl).trim(),
        logoUrl: body.logoUrl ? String(body.logoUrl).trim() : null,
        lastVerifiedDate: String(body.lastVerifiedDate || new Date().toISOString().slice(0, 10)),
        isPopular: Boolean(body.isPopular),
      })
      .returning();

    if (created) {
      try {
        await recordSchemeNotification({
          targetDb: db,
          scheme: created,
          eventType: 'created',
          announcementDate: created.lastVerifiedDate,
          broadcast: true,
        });
      } catch (notifErr) {
        console.warn('Scheme create notification skipped:', notifErr);
      }
    }

    res.status(201).json({ scheme: created });
  } catch (error) {
    console.error('Admin create scheme error:', error);
    res.status(500).json({ error: 'Failed to create scheme.' });
  }
});

app.put('/api/admin/schemes/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    await ensureSeeded();
    const id = Number(req.params.id);
    if (Number.isNaN(id)) return res.status(400).json({ error: 'Invalid scheme ID.' });
    const body = req.body ?? {};
    const updateDate = body.lastVerifiedDate
      ? String(body.lastVerifiedDate).trim()
      : new Date().toISOString().slice(0, 10);

    const [updated] = await db
      .update(schemes)
      .set({
        ...(body.name ? { name: String(body.name).trim() } : {}),
        ...(body.shortName ? { shortName: String(body.shortName).trim() } : {}),
        ...(body.governmentLevel ? { governmentLevel: String(body.governmentLevel) } : {}),
        ...(body.stateName ? { stateName: String(body.stateName).trim() } : {}),
        ...(body.category ? { category: String(body.category).trim() } : {}),
        ...(body.overview ? { overview: String(body.overview).trim() } : {}),
        ...(body.benefits ? { benefits: String(body.benefits).trim() } : {}),
        ...(body.eligibilitySummary ? { eligibilitySummary: String(body.eligibilitySummary).trim() } : {}),
        ...(body.officialUrl ? { officialUrl: String(body.officialUrl).trim() } : {}),
        ...(body.logoUrl !== undefined ? { logoUrl: body.logoUrl ? String(body.logoUrl).trim() : null } : {}),
        lastVerifiedDate: updateDate,
        ...(typeof body.isPopular === 'boolean' ? { isPopular: body.isPopular } : {}),
      })
      .where(eq(schemes.id, id))
      .returning();

    if (!updated) return res.status(404).json({ error: 'Scheme not found.' });

    try {
      await recordSchemeNotification({
        targetDb: db,
        scheme: updated,
        eventType: 'updated',
        announcementDate: updated.lastVerifiedDate || updateDate,
        broadcast: true,
      });
    } catch (notifErr) {
      console.warn('Scheme update notification skipped:', notifErr);
    }

    res.json({ scheme: updated });
  } catch (error) {
    console.error('Admin update scheme error:', error);
    res.status(500).json({ error: 'Failed to update scheme.' });
  }
});

app.delete('/api/admin/schemes/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    await ensureSeeded();
    const id = Number(req.params.id);
    if (Number.isNaN(id)) return res.status(400).json({ error: 'Invalid scheme ID.' });
    await db.delete(schemes).where(eq(schemes.id, id));
    res.json({ ok: true });
  } catch (error) {
    console.error('Admin delete scheme error:', error);
    res.status(500).json({ error: 'Failed to delete scheme.' });
  }
});

app.post('/api/admin/agriculture', requireAuth, requireAdmin, async (req, res) => {
  try {
    await ensureSeeded();
    const body = req.body ?? {};
    if (!body.section || !body.title || !body.summary) {
      return res.status(400).json({ error: 'Section, title, and summary are required.' });
    }
    const slug =
      String(body.title)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '') +
      '-' +
      Date.now().toString().slice(-4);

    const [created] = await db
      .insert(agricultureItems)
      .values({
        slug,
        section: String(body.section),
        title: String(body.title).trim(),
        subtitle: String(body.subtitle || 'Agricultural Resource').trim(),
        imageUrl: body.imageUrl ? String(body.imageUrl).trim() : null,
        summary: String(body.summary).trim(),
        details: body.details && typeof body.details === 'object' ? body.details : { Guidance: String(body.summary).trim() },
        highlights: Array.isArray(body.highlights) ? body.highlights : [],
      })
      .returning();
    res.status(201).json({ item: created });
  } catch (error) {
    console.error('Admin create agri item error:', error);
    res.status(500).json({ error: 'Failed to create agriculture item.' });
  }
});

app.delete('/api/admin/agriculture/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    await ensureSeeded();
    const id = Number(req.params.id);
    if (Number.isNaN(id)) return res.status(400).json({ error: 'Invalid ID.' });
    await db.delete(agricultureItems).where(eq(agricultureItems.id, id));
    res.json({ ok: true });
  } catch (error) {
    console.error('Admin delete agri item error:', error);
    res.status(500).json({ error: 'Failed to delete agriculture item.' });
  }
});

function resolveImagePackPath(): string | null {
  const candidates = [
    path.resolve(__dirname, 'src/assets/extra-images.pack'),
    path.resolve(__dirname, 'dist/src/assets/extra-images.pack'),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

async function startServer() {
  const PORT = Number(process.env.PORT || 3000);
  const httpServer = http.createServer(app);

  // Restore any packed section images missing on disk after container/workspace rehydration
  try {
    const packPath = resolveImagePackPath();
    if (packPath) {
      const devImagesDir = path.resolve(__dirname, 'src/assets/images');
      const restoredDev = unpackMissingAssets(packPath, devImagesDir);
      if (restoredDev > 0) {
        console.log(`Restored ${restoredDev} packed agriculture images into src/assets/images`);
      }
      if (process.env.NODE_ENV === 'production') {
        const prodImagesDir = path.resolve(__dirname, 'dist/src/assets/images');
        const restoredProd = unpackMissingAssets(packPath, prodImagesDir);
        if (restoredProd > 0) {
          console.log(`Restored ${restoredProd} packed agriculture images into dist/src/assets/images`);
        }
      }
    }
  } catch (err) {
    console.warn('Image asset pack unpack skipped:', err);
  }

  // Serve agricultural & scheme images directly from disk or binary pack (never fall through to SPA HTML)
  app.get('/src/assets/images/*', (req, res) => {
    const rawRel = req.path.replace(/^\/src\/assets\/images\/+/, '');
    let decodedRel = rawRel;
    try {
      decodedRel = decodeURIComponent(rawRel);
    } catch {
      return res.status(400).end();
    }
    if (!decodedRel || decodedRel.includes('..') || decodedRel.includes('\0')) {
      return res.status(400).end();
    }

    const mimeType = getMimeTypeForAsset(decodedRel);
    const searchRoots = [
      path.resolve(__dirname, 'src/assets/images'),
      path.resolve(__dirname, 'public/src/assets/images'),
      path.resolve(__dirname, 'dist/src/assets/images'),
    ];

    for (const rootDir of searchRoots) {
      const candidate = path.resolve(rootDir, decodedRel);
      if (
        (candidate === rootDir || candidate.startsWith(rootDir + path.sep)) &&
        fs.existsSync(candidate)
      ) {
        try {
          const stat = fs.statSync(candidate);
          if (stat.isFile() && stat.size > 0) {
            if (mimeType) res.type(mimeType);
            res.setHeader('Cache-Control', 'public, max-age=3600, must-revalidate');
            return res.sendFile(candidate);
          }
        } catch {
          // continue to next source
        }
      }
    }

    const packPath = resolveImagePackPath();
    if (packPath) {
      const buf = readPackedAsset(packPath, decodedRel);
      if (buf && buf.length > 0) {
        if (mimeType) res.type(mimeType);
        res.setHeader('Cache-Control', 'public, max-age=3600, must-revalidate');
        return res.send(buf);
      }
    }

    return res.status(404).end();
  });

  app.use('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  app.use((err: unknown, req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (!req.path.startsWith('/api')) {
      return next(err);
    }
    console.error('Unhandled API error:', err);
    if (res.headersSent) {
      return next(err);
    }
    const message = err instanceof Error ? err.message : 'Internal server error.';
    return res.status(500).json({ error: message });
  });

  if (process.env.NODE_ENV !== 'production') {
    let viteInstance: ViteDevServer | null = null;
    const vitePkg = 'vite';
    const vitePromise = (import(/* @vite-ignore */ vitePkg) as Promise<typeof import('vite')>)
      .then(({ createServer: createViteServer }) =>
        createViteServer({
          server: {
            middlewareMode: true,
            ws: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
          },
          appType: 'spa',
        })
      )
      .then((vite) => {
        viteInstance = vite;
        return vite;
      });

    vitePromise.catch((err) => {
      console.error('Failed to initialize Vite dev server:', err);
    });

    app.use(async (req, res, next) => {
      if (req.path.startsWith('/api')) return next();
      try {
        const vite = viteInstance ?? (await vitePromise);
        vite.middlewares(req, res, next);
      } catch (err) {
        next(err);
      }
    });
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) return next();
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
    void ensureSeeded().catch((err) => {
      console.warn('Startup database sync skipped:', err);
    });
  });
}

if (!process.env.VERCEL) {
  startServer();
}

export { app };
export default app;
