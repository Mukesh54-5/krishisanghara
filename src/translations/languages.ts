export const SUPPORTED_LANGUAGES = [
  {
    code: 'en',
    nativeName: 'English',
    englishName: 'English',
    dir: 'ltr',
    speechLocale: 'en-IN',
    whisperCode: 'en',
    aiLanguagePrompt: 'English',
  },
  {
    code: 'hi',
    nativeName: 'हिन्दी',
    englishName: 'Hindi',
    dir: 'ltr',
    speechLocale: 'hi-IN',
    whisperCode: 'hi',
    aiLanguagePrompt: 'Hindi (हिन्दी, strictly in Devanagari script)',
  },
  {
    code: 'kn',
    nativeName: 'ಕನ್ನಡ',
    englishName: 'Kannada',
    dir: 'ltr',
    speechLocale: 'kn-IN',
    whisperCode: 'kn',
    aiLanguagePrompt: 'Kannada (ಕನ್ನಡ, strictly in Kannada script)',
  },
  {
    code: 'te',
    nativeName: 'తెలుగు',
    englishName: 'Telugu',
    dir: 'ltr',
    speechLocale: 'te-IN',
    whisperCode: 'te',
    aiLanguagePrompt: 'Telugu (తెలుగు, strictly in Telugu script)',
  },
  {
    code: 'ta',
    nativeName: 'தமிழ்',
    englishName: 'Tamil',
    dir: 'ltr',
    speechLocale: 'ta-IN',
    whisperCode: 'ta',
    aiLanguagePrompt: 'Tamil (தமிழ், strictly in Tamil script)',
  },
  {
    code: 'ml',
    nativeName: 'മലയാളം',
    englishName: 'Malayalam',
    dir: 'ltr',
    speechLocale: 'ml-IN',
    whisperCode: 'ml',
    aiLanguagePrompt: 'Malayalam (മലയാളം, strictly in Malayalam script)',
  },
  {
    code: 'mr',
    nativeName: 'मराठी',
    englishName: 'Marathi',
    dir: 'ltr',
    speechLocale: 'mr-IN',
    whisperCode: 'mr',
    aiLanguagePrompt: 'Marathi (मराठी, strictly in Devanagari script)',
  },
  {
    code: 'gu',
    nativeName: 'ગુજરાતી',
    englishName: 'Gujarati',
    dir: 'ltr',
    speechLocale: 'gu-IN',
    whisperCode: 'gu',
    aiLanguagePrompt: 'Gujarati (ગુજરાતી, strictly in Gujarati script)',
  },
  {
    code: 'bn',
    nativeName: 'বাংলা',
    englishName: 'Bengali',
    dir: 'ltr',
    speechLocale: 'bn-IN',
    whisperCode: 'bn',
    aiLanguagePrompt: 'Bengali (বাংলা, strictly in Bengali script)',
  },
  {
    code: 'pa',
    nativeName: 'ਪੰਜਾਬੀ',
    englishName: 'Punjabi',
    dir: 'ltr',
    speechLocale: 'pa-IN',
    whisperCode: 'pa',
    aiLanguagePrompt: 'Punjabi (ਪੰਜਾਬੀ, strictly in Gurmukhi script)',
  },
  {
    code: 'or',
    nativeName: 'ଓଡ଼ିଆ',
    englishName: 'Odia',
    dir: 'ltr',
    speechLocale: 'or-IN',
    whisperCode: null,
    aiLanguagePrompt: 'Odia (ଓଡ଼ିଆ, strictly in Odia script)',
  },
  {
    code: 'as',
    nativeName: 'অসমীয়া',
    englishName: 'Assamese',
    dir: 'ltr',
    speechLocale: 'as-IN',
    whisperCode: 'as',
    aiLanguagePrompt: 'Assamese (অসমীয়া, strictly in Assamese/Bengali script)',
  },
  {
    code: 'sa',
    nativeName: 'संस्कृत',
    englishName: 'Sanskrit',
    dir: 'ltr',
    speechLocale: 'sa-IN',
    whisperCode: 'sa',
    aiLanguagePrompt: 'Sanskrit (संस्कृत, strictly in Devanagari script)',
  },
  {
    code: 'kok',
    nativeName: 'कोंकणी',
    englishName: 'Konkani',
    dir: 'ltr',
    speechLocale: 'kok-IN',
    whisperCode: null,
    aiLanguagePrompt: 'Konkani (कोंकणी, strictly in Devanagari script)',
  },
  {
    code: 'ks',
    nativeName: 'कॉशुर',
    englishName: 'Kashmiri',
    dir: 'ltr',
    speechLocale: 'ks-IN',
    whisperCode: null,
    aiLanguagePrompt: 'Kashmiri (कॉशुर, strictly in Devanagari script)',
  },
  {
    code: 'mni',
    nativeName: 'মেইতেই',
    englishName: 'Manipuri / Meitei',
    dir: 'ltr',
    speechLocale: 'mni-IN',
    whisperCode: null,
    aiLanguagePrompt: 'Manipuri / Meitei (মেইতেই, strictly in Bengali-Meitei script)',
  },
  {
    code: 'brx',
    nativeName: 'बड़ो',
    englishName: 'Bodo',
    dir: 'ltr',
    speechLocale: 'brx-IN',
    whisperCode: null,
    aiLanguagePrompt: 'Bodo (बड़ो, strictly in Devanagari script)',
  },
  {
    code: 'doi',
    nativeName: 'डोगरी',
    englishName: 'Dogri',
    dir: 'ltr',
    speechLocale: 'doi-IN',
    whisperCode: null,
    aiLanguagePrompt: 'Dogri (डोगरी, strictly in Devanagari script)',
  },
  {
    code: 'sat',
    nativeName: 'संताली',
    englishName: 'Santali',
    dir: 'ltr',
    speechLocale: 'sat-IN',
    whisperCode: null,
    aiLanguagePrompt: 'Santali (संताली, strictly in Devanagari script)',
  },
  {
    code: 'mai',
    nativeName: 'मैथिली',
    englishName: 'Maithili',
    dir: 'ltr',
    speechLocale: 'mai-IN',
    whisperCode: null,
    aiLanguagePrompt: 'Maithili (मैथिली, strictly in Devanagari script)',
  },
] as const;

export type SupportedPortalLang = (typeof SUPPORTED_LANGUAGES)[number]['code'];
export type LanguageMeta = (typeof SUPPORTED_LANGUAGES)[number];

export const SUPPORTED_LANG_CODES: SupportedPortalLang[] = SUPPORTED_LANGUAGES.map(
  (l) => l.code
);

const LANG_BY_CODE = new Map<string, LanguageMeta>(
  SUPPORTED_LANGUAGES.map((l) => [l.code, l])
);

export function normalizePortalLangCode(raw?: unknown): SupportedPortalLang {
  if (typeof raw !== 'string') return 'en';
  const base = raw.trim().toLowerCase().split(/[-_]/)[0];
  if (LANG_BY_CODE.has(base)) {
    return base as SupportedPortalLang;
  }
  return 'en';
}

export function getLanguageMeta(raw?: unknown): LanguageMeta {
  const code = normalizePortalLangCode(raw);
  return LANG_BY_CODE.get(code) ?? SUPPORTED_LANGUAGES[0];
}

export function isRtlLanguage(raw?: unknown): boolean {
  return (getLanguageMeta(raw).dir as string) === 'rtl';
}

/**
 * Matches any non-English Indian regional script characters (plus Perso-Arabic to guard against script leakage)
 * across the 19 supported regional Indian languages.
 */
export const NON_ENGLISH_SCRIPT_RE = /[\u0600-\u06FF\u0750-\u077F\u0900-\u0DFF]/;

type IndianScriptKey =
  | 'devanagari'
  | 'bengali'
  | 'gurmukhi'
  | 'gujarati'
  | 'odia'
  | 'tamil'
  | 'telugu'
  | 'kannada'
  | 'malayalam'
  | 'arabic';

export const INDIAN_SCRIPT_REGEXES: Record<IndianScriptKey, RegExp> = {
  // Exclude shared Indian punctuation danda/double-danda (\u0964-\u0965) used in Odia/Punjabi/Meitei
  devanagari: /[\u0900-\u0963\u0966-\u097F]/,
  bengali: /[\u0980-\u09FF]/,
  gurmukhi: /[\u0A00-\u0A7F]/,
  gujarati: /[\u0A80-\u0AFF]/,
  odia: /[\u0B00-\u0B7F]/,
  tamil: /[\u0B80-\u0BFF]/,
  telugu: /[\u0C00-\u0C7F]/,
  kannada: /[\u0C80-\u0CFF]/,
  malayalam: /[\u0D00-\u0D7F]/,
  arabic: /[\u0600-\u06FF\u0750-\u077F]/,
};

const ALLOWED_SCRIPTS_BY_LANG: Record<SupportedPortalLang, readonly IndianScriptKey[]> = {
  en: [],
  hi: ['devanagari'],
  mr: ['devanagari'],
  sa: ['devanagari'],
  kok: ['devanagari'],
  ks: ['devanagari'],
  brx: ['devanagari'],
  doi: ['devanagari'],
  sat: ['devanagari'],
  mai: ['devanagari'],
  kn: ['kannada'],
  te: ['telugu'],
  ta: ['tamil'],
  ml: ['malayalam'],
  gu: ['gujarati'],
  pa: ['gurmukhi'],
  or: ['odia'],
  bn: ['bengali'],
  as: ['bengali'],
  mni: ['bengali'],
};

/**
 * Returns true if `text` contains any Indian regional script character belonging to a DIFFERENT script
 * than `targetLang` (e.g., Kannada characters inside Hindi, Arabic script inside Devanagari Kashmiri, etc.).
 */
export function hasWrongIndianScript(text: string, targetLang: SupportedPortalLang): boolean {
  if (!text) return false;
  const allowed = ALLOWED_SCRIPTS_BY_LANG[targetLang] ?? [];
  for (const [script, re] of Object.entries(INDIAN_SCRIPT_REGEXES) as Array<
    [IndianScriptKey, RegExp]
  >) {
    if (!allowed.includes(script) && re.test(text)) {
      return true;
    }
  }
  return false;
}

/**
 * Returns true if `text` contains at least one character in the expected regional script of `targetLang`
 * (always true for 'en').
 */
export function hasTargetRegionalScript(text: string, targetLang: SupportedPortalLang): boolean {
  if (!text) return false;
  if (targetLang === 'en') return true;
  const allowed = ALLOWED_SCRIPTS_BY_LANG[targetLang] ?? [];
  return allowed.some((script) => INDIAN_SCRIPT_REGEXES[script].test(text));
}

const ALLOWED_PORTAL_ENGLISH_TERMS_RE =
  /\b(?:KRISHI|SANGRAH|PMFBY|KCC|PM-?KUSUM|PMKSY|e-?NAM|APMC|KVK|CSC|PKVY|NFSM|NMSA|RKVY|SMAM|SHC|NPK|DAP|SSP|MOP|FYM|INM|PHI|pH|UV|GPS|RTK|GIS|NDVI|IoT|AI|LED|OSM|OTP|SMS|ID|KV|HP|ha|mm|cm|kg|km|min|yr)\b/gi;

export const LOCALIZED_PM_KISAN_BY_LANG: Record<SupportedPortalLang, string> = {
  en: 'PM-KISAN',
  hi: 'पीएम-किसान',
  mr: 'पीएम-किसान',
  sa: 'पीएम-किसान',
  kok: 'पीएम-किसान',
  ks: 'पीएम-किसान',
  brx: 'पीएम-किसान',
  doi: 'पीएम-किसान',
  sat: 'पीएम-किसान',
  mai: 'पीएम-किसान',
  gu: 'પીએમ-કિસાન',
  kn: 'ಪಿಎಂ-ಕಿಸಾನ್',
  te: 'పీఎం-కిసాన్',
  ta: 'பிஎம்-கிசான்',
  ml: 'പിഎം-കിസാൻ',
  bn: 'পিএম-কিসান',
  as: 'পিএম-কিষাণ',
  mni: 'পিএম-কিষাণ',
  pa: 'ਪੀਐਮ-ਕਿਸਾਨ',
  or: 'ପିଏମ୍-କିଷାନ',
};

export function getLocalizedPmKisan(lang?: unknown): string {
  const code = normalizePortalLangCode(lang);
  return LOCALIZED_PM_KISAN_BY_LANG[code] || 'PM-KISAN';
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const MIXED_PM_KISAN_RE =
  /\bPM\s*[-–]?\s*(?:KISAN|किसान|કિસાન|ಕಿಸಾನ್|కిసాన్|கிசான்|കിസാൻ|কিসান|কিষাণ|ਕਿਸਾਨ|କିଷାନ|କିସାନ)/gi;

/**
 * Replaces untranslated English "PM-KISAN" tokens (and mixed "PM-<regional>" hybrids) with the
 * localized script name for `targetLang` while preserving URLs (such as pmkisan.gov.in), emails,
 * and avoiding duplicated parentheticals.
 */
export function localizePmKisanInText(text: string, targetLang: SupportedPortalLang): string {
  if (!text || targetLang === 'en') {
    return text;
  }

  const localized = getLocalizedPmKisan(targetLang);
  if (!MIXED_PM_KISAN_RE.test(text) && !text.includes(localized)) {
    return text;
  }
  MIXED_PM_KISAN_RE.lastIndex = 0;
  const protectedTokens: string[] = [];
  const protect = (match: string) => {
    const idx = protectedTokens.push(match) - 1;
    return `\u0000PROT${idx}\u0000`;
  };

  let working = text
    .replace(/https?:\/\/\S+/gi, protect)
    .replace(/\b[\w.+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+\b/gi, protect)
    .replace(
      /\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:gov\.in|nic\.in|org\.in|edu\.in|ac\.in|co\.in|com|org|in)\b/gi,
      protect
    )
    .replace(/\{\{[^}]+\}\}/g, protect);

  // Common regional variants already preceding or following "(PM-KISAN)"
  const knownRegionalVariants = Array.from(
    new Set([
      ...Object.values(LOCALIZED_PM_KISAN_BY_LANG).filter((v) => v !== 'PM-KISAN'),
      'পি এম-কিষাণ',
      'পি.এম-কিষাণ',
      'પી.એમ.-કિસાન',
      'પીએમ-કિસાન',
      'पी.एम.-किसान',
      'पीएम किसान',
      'ਪੀ.ਐੱਮ.-ਕਿਸਾਨ',
      'ପିଏମ-କିସାନ',
      'ପିଏମ୍-କିସାନ',
      'பி.எம்-கிசான்',
      'பி.எம்.-கிசான்',
    ])
  )
    .map(escapeRegExp)
    .join('|');

  const mixedPattern =
    'PM\\s*[-–]?\\s*(?:KISAN|किसान|કિસાન|ಕಿಸಾನ್|కిసాన్|கிசான்|കിസാൻ|কিসান|কিষাণ|ਕਿਸਾਨ|କିଷାନ|କିସାନ)';

  // Collapse "पीएम-किसान (PM-KISAN)" -> "पीएम-किसान"
  working = working.replace(
    new RegExp(`(${knownRegionalVariants})\\s*\\(\\s*${mixedPattern}\\s*\\)`, 'gi'),
    '$1'
  );
  // Collapse "PM-KISAN (पीएम-किसान)" -> "पीएम-किसान"
  working = working.replace(
    new RegExp(`\\b${mixedPattern}\\s*\\(\\s*(${knownRegionalVariants})\\s*\\)`, 'gi'),
    '$1'
  );
  // Replace remaining standalone "PM-KISAN" or mixed "PM-<regional>" -> localized
  working = working.replace(MIXED_PM_KISAN_RE, localized);

  // Collapse any doubled localized parenthetical like "ಪಿಎಂ-ಕಿಸಾನ್ (ಪಿಎಂ-ಕಿಸಾನ್)" -> "ಪಿಎಂ-ಕಿಸಾನ್"
  working = working.replace(
    new RegExp(`(${escapeRegExp(localized)})\\s*\\(\\s*${escapeRegExp(localized)}\\s*\\)`, 'g'),
    '$1'
  );

  return working.replace(/\u0000PROT(\d+)\u0000/g, (_, idxStr) => protectedTokens[Number(idxStr)] || '');
}

/**
 * Returns true if a non-English regional string still contains unnecessary English words or phrases
 * (such as "Weather & Spraying Planner", "AgTech", "Drip Irrigation", "(Spraying)", etc.)
 * outside official scheme acronyms, scientific abbreviations, URLs, and template placeholders.
 */
export function hasUnwantedEnglishInRegionalText(
  text: string,
  targetLang: SupportedPortalLang
): boolean {
  if (!text || targetLang === 'en') return false;
  const stripped = text
    .replace(/https?:\/\/\S+/gi, ' ')
    .replace(/\b[\w.+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+\b/gi, ' ')
    .replace(/\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:gov\.in|nic\.in|org\.in|edu\.in|ac\.in|co\.in|com|org|in)\b/gi, ' ')
    .replace(/\{\{[^}]+\}\}/g, ' ')
    .replace(ALLOWED_PORTAL_ENGLISH_TERMS_RE, ' ');

  return /\b[A-Za-z]{3,}\b/.test(stripped) || /\b[A-Za-z]{2,}(?:\s+[A-Za-z]{2,})+\b/.test(stripped);
}
