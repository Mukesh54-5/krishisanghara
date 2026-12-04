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
  /\b(?:KRISHI|SANGRAH|PMFBY|KCC|PM-?KUSUM|PMKSY|e-?NAM|KVK|CSC|PKVY|NFSM|NMSA|RKVY|SMAM|SHC|NPK|DAP|SSP|MOP|FYM|INM|PHI|pH|UV|GPS|RTK|GIS|NDVI|IoT|AI|LED|OTP|SMS|ID|KV|HP|ha|mm|cm|kg|km|min|yr)\b/gi;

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

export const LOCALIZED_APMC_BY_LANG: Record<SupportedPortalLang, string> = {
  en: 'APMC',
  hi: 'कृषि उपज मंडी समिति',
  mr: 'कृषी उत्पन्न बाजार समिती',
  sa: 'कृष्युत्पादविपणनसमितिः',
  kok: 'कृषी उत्पन्न बाजार समिती',
  ks: 'कृषि उपज मंडी समिति',
  brx: 'आबाद दिहुनथाय बाजार समिति',
  doi: 'कृषि उपज मंडी समिति',
  sat: 'चास आरजाव हाट समिति',
  mai: 'कृषि उपज मंडी समिति',
  gu: 'ખેતીવાડી ઉત્પન્ન બજાર સમિતિ',
  kn: 'ಕೃಷಿ ಉತ್ಪನ್ನ ಮಾರುಕಟ್ಟೆ ಸಮಿತಿ',
  te: 'వ్యవసాయ ఉత్పత్తుల మార్కెట్ కమిటీ',
  ta: 'வேளாண் விளைபொருள் சந்தைக் குழு',
  ml: 'കാർഷിക ഉൽപ്പന്ന വിപണന സമിതി',
  bn: 'কৃষিপণ্য বিপণন সমিতি',
  as: 'কৃষি উৎপাদিত সামগ্ৰী বজাৰ সমিতি',
  mni: 'কৃষি পোত্থোক কৈথেল সমিতি',
  pa: 'ਖੇਤੀਬਾੜੀ ਉਪਜ ਮੰਡੀ ਕਮੇਟੀ',
  or: 'କୃଷି ଉତ୍ପାଦନ ବଜାର କମିଟି',
};

export function getLocalizedApmc(lang?: unknown): string {
  const code = normalizePortalLangCode(lang);
  return LOCALIZED_APMC_BY_LANG[code] || 'APMC';
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const MIXED_PM_KISAN_RE =
  /\bPM\s*[-–]?\s*(?:KISAN|किसान|કિસાન|ಕಿಸಾನ್|కిసాన్|கிசான்|കിസാൻ|কিসান|কিষাণ|ਕਿਸਾਨ|କିଷାନ|କିସାନ)/gi;

const ENGLISH_APMC_TOKEN_RE =
  /\b(?:Agricultural\s+Produce\s+Market(?:ing)?\s+Committees?|A\.?\s*P\.?\s*M\.?\s*C\.?(?:'?s)?)\b/gi;

const PHONETIC_APMC_VARIANTS = [
  'ए\\.?\\s*पी\\.?\\s*एम\\.?\\s*सी\\.?',
  'एपिएमसि',
  'ಎ\\.?\\s*ಪಿ\\.?\\s*ಎಂ\\.?\\s*ಸಿ\\.?',
  'ఏ\\.?\\s*పీ\\.?\\s*ఎం\\.?\\s*సీ\\.?',
  'ஏ\\.?\\s*பி\\.?\\s*எம்\\.?\\s*சி\\.?',
  'എ\\.?\\s*പി\\.?\\s*എം\\.?\\s*സി\\.?',
  'એ\\.?\\s*પી\\.?\\s*એમ\\.?\\s*સી\\.?',
  'এ\\.?\\s*পি\\.?\\s*এম\\.?\\s*সি\\.?',
  'এ\\.?\\s*পি\\.?\\s*এম\\.?\\s*চি\\.?',
  'ਏ\\.?\\s*ਪੀ\\.?\\s*ਐਮ\\.?\\s*ਸੀ\\.?',
  'ਏ\\.?\\s*ਪੀ\\.?\\s*ਐੱਮ\\.?\\s*ਸੀ\\.?',
  'ଏ\\.?\\s*ପି\\.?\\s*ଏମ୍\\.?\\s*ସି\\.?',
  'ଏପିଏମ୍\u200cସି',
];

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
 * Replaces untranslated English "APMC", "Agricultural Produce Market Committee", parenthetical "(APMC)",
 * and phonetic transliterations (such as "एपीएमसी", "ಎಪಿಎಂಸಿ") with the consistent expanded localized
 * APMC term for `targetLang` while preserving URLs, emails, and template placeholders.
 */
export function localizeApmcInText(text: string, targetLang: SupportedPortalLang): string {
  if (!text || targetLang === 'en') {
    return text;
  }

  const localized = getLocalizedApmc(targetLang);
  const phoneticPattern = PHONETIC_APMC_VARIANTS.join('|');
  const apmcCheckRe = new RegExp(
    `(?:\\b(?:Agricultural\\s+Produce\\s+Market(?:ing)?\\s+Committees?|A\\.?\\s*P\\.?\\s*M\\.?\\s*C\\.?(?:'?s)?)\\b|${phoneticPattern})`,
    'i'
  );
  if (!apmcCheckRe.test(text) && !text.includes(localized)) {
    return text;
  }

  const protectedTokens: string[] = [];
  const protect = (match: string) => {
    const idx = protectedTokens.push(match) - 1;
    return `\u0000APMC${idx}\u0000`;
  };

  let working = text
    .replace(/https?:\/\/\S+/gi, protect)
    .replace(/\b[\w.+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+\b/gi, protect)
    .replace(
      /\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:gov\.in|nic\.in|org\.in|edu\.in|ac\.in|co\.in|com|org|in)\b/gi,
      protect
    )
    .replace(/\{\{[^}]+\}\}/g, protect);

  const regionalAlternation = Array.from(
    new Set([
      ...Object.values(LOCALIZED_APMC_BY_LANG).filter((v) => v !== 'APMC'),
      'कृषि उपज मंडी',
      'कृषी उत्पन्न बाजार',
      'ಕೃಷಿ ಉತ್ಪನ್ನ ಮಾರುಕಟ್ಟೆ',
      'వ్యవసాయ ఉత్పత్తుల మార్కెట్',
      'வேளாண் விளைபொருள் சந்தை',
      'കാർഷിക ഉൽപ്പന്ന വിപണന',
      'ખેતીવાડી ઉત્પન્ન બજાર',
      'কৃষিপণ্য বিপণন',
      'ਖੇਤੀਬਾੜੀ ਉਪਜ ਮੰਡੀ',
      'କୃଷି ଉତ୍ପାଦନ ବଜାର',
    ])
  )
    .map(escapeRegExp)
    .join('|');

  const engPattern =
    "(?:Agricultural\\s+Produce\\s+Market(?:ing)?\\s+Committees?|A\\.?\\s*P\\.?\\s*M\\.?\\s*C\\.?(?:'?s)?)";

  // Collapse "<localized/regional> (APMC)" or "<localized/regional> (Agricultural Produce Market Committee)"
  working = working.replace(
    new RegExp(`(${regionalAlternation})\\s*\\(\\s*${engPattern}\\s*\\)`, 'gi'),
    '$1'
  );
  // Collapse "<phonetic> (APMC)" -> localized
  working = working.replace(
    new RegExp(`(?:${phoneticPattern})\\s*\\(\\s*${engPattern}\\s*\\)`, 'gi'),
    localized
  );
  // Collapse "APMC (<localized/regional>)" -> "$1"
  working = working.replace(
    new RegExp(`\\b${engPattern}\\s*\\(\\s*(${regionalAlternation})\\s*\\)`, 'gi'),
    '$1'
  );
  // Remove standalone parenthetical "(APMC)" anywhere
  working = working.replace(new RegExp(`\\s*\\(\\s*${engPattern}\\s*\\)`, 'gi'), '');
  // Replace expanded English & acronym APMC -> localized
  working = working.replace(ENGLISH_APMC_TOKEN_RE, localized);
  // Replace raw phonetic transliterations -> localized
  working = working.replace(new RegExp(phoneticPattern, 'g'), localized);
  // Collapse any doubled localized parenthetical
  working = working.replace(
    new RegExp(`(${escapeRegExp(localized)})\\s*\\(\\s*${escapeRegExp(localized)}\\s*\\)`, 'g'),
    '$1'
  );

  return working.replace(/\u0000APMC(\d+)\u0000/g, (_, idxStr) => protectedTokens[Number(idxStr)] || '');
}

export function localizePortalTermsInText(text: string, targetLang: SupportedPortalLang): string {
  if (!text || targetLang === 'en') {
    return text;
  }
  return localizeApmcInText(localizePmKisanInText(text, targetLang), targetLang);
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

const EXEMPT_DYNAMIC_ACRONYMS_RE =
  /^(?:PMFBY|KCC|PM-?KUSUM|PMKSY|e-?NAM|NPK|DAP|SSP|MOP|FYM|INM|PHI|pH|UV|GPS|RTK|GIS|NDVI|IoT|AI|LED|FAQ|OTP|SMS|ID|KV|HP|kW|kWh|ha|mm|cm|kg|km|min|yr|ppm|EC|OC|C:N|B:C|KVK|CSC|PKVY|NFSM|NMSA|RKVY|SMAM|SHC|FPO|SHG|DBT|e-?KYC|KYC|IFSC|RTC|ICAR|NABARD|ATMA|NDDB|SFAC|DISCOM|MNRE|RRB|RuPay|[A-Z]{1,4}-?\d{2,6}[A-Z]?|[A-Z]\.[A-Z]\.[A-Z0-9]+)$/i;

const EXTENDED_TECH_TERMS_RE =
  /\b(?:FPOs?|SHGs?|DBT|e-?KYC|KYC|IFSC|RTC|ICAR|NABARD|ATMA|NDDB|SFAC|DISCOMs?|MNRE|RRBs?|RuPay|CIBRC|ppm|ppb|EC|OC|kW|kWh|kVA|mAh|MHz|GHz|AC|DC|RPM|USB|SIM|API|Zn|Fe|Cu|Mn|Mo|Bo|Mg|Ca|B\.G\.II)\b/g;

/**
 * Returns true when `src` is a pure numeric value, URL, email, or standalone exempt technical/scheme code
 * that does not require regional script characters when translated.
 */
export function isExemptDynamicSourceText(src: string): boolean {
  const trimmed = src.trim();
  if (!trimmed) return true;
  if (/^[\d\s.,:%/°+–—()₹-]+$/.test(trimmed)) return true;
  if (/^https?:\/\/\S+$/i.test(trimmed)) return true;
  if (/^[\w.+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(trimmed)) return true;
  if (
    /^[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:gov\.in|nic\.in|org\.in|edu\.in|ac\.in|co\.in|com|org|in)$/i.test(
      trimmed
    )
  ) {
    return true;
  }
  if (EXEMPT_DYNAMIC_ACRONYMS_RE.test(trimmed)) return true;
  const withoutAllowed = trimmed
    .replace(/https?:\/\/\S+/gi, ' ')
    .replace(ALLOWED_PORTAL_ENGLISH_TERMS_RE, ' ')
    .replace(EXTENDED_TECH_TERMS_RE, ' ');
  return /^[\d\s.,:%/°+–—()₹-]+$/.test(withoutAllowed);
}

/**
 * Validates whether a dynamically translated string `tr` for source string `src` is genuinely
 * translated into `targetLang` (not raw English, not mixed-script, not containing glosses like "(Spraying)").
 */
export function isValidDynamicTranslation(
  src: string,
  tr: string,
  targetLang: SupportedPortalLang
): boolean {
  if (typeof tr !== 'string' || !tr.trim()) return false;
  if (hasWrongIndianScript(tr, targetLang)) return false;
  if (targetLang === 'en') return true;
  if (targetLang === 'sat' && /[\u1C50-\u1C7F]/.test(tr)) return false;

  const cleaned = tr
    .replace(/https?:\/\/\S+/gi, ' ')
    .replace(/\b[\w.+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+\b/gi, ' ')
    .replace(
      /\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:gov\.in|nic\.in|org\.in|edu\.in|ac\.in|co\.in|com|org|in)\b/gi,
      ' '
    )
    .replace(/\{\{[^}]+\}\}/g, ' ');

  if (/\b(?:OpenStreetMap|OpenRouteService|OSRM|MIMS)\b/i.test(cleaned)) return false;
  if (/\b(?:Agricultural\s+Produce\s+Market(?:ing)?\s+Committees?|A\.?\s*P\.?\s*M\.?\s*C\.?)\b/i.test(cleaned)) {
    return false;
  }
  if (
    /\bPM\s*[-–]?\s*(?:KISAN|किसान|કિસાન|ಕಿಸಾನ್|కిసాన్|கிசான்|കിസാൻ|কিসান|কিষাণ|ਕਿਸਾਨ|କିଷାନ|କିସାନ)\b/i.test(
      cleaned
    )
  ) {
    return false;
  }

  if (!isExemptDynamicSourceText(src) && /[A-Za-z]{2,}/.test(src)) {
    if (tr.trim().toLowerCase() === src.trim().toLowerCase()) return false;
    if (!hasTargetRegionalScript(tr, targetLang)) return false;

    // Strip allowed official/scientific abbreviations before checking for leftover English glosses/phrases
    const withoutAllowed = cleaned
      .replace(ALLOWED_PORTAL_ENGLISH_TERMS_RE, ' ')
      .replace(EXTENDED_TECH_TERMS_RE, ' ');

    // Reject parenthetical English glosses such as "(Spraying)", "(AgTech)", "(Soil Health Card)"
    if (/\([^)]*[A-Za-z]{3,}[^)]*\)/.test(withoutAllowed)) {
      return false;
    }
    // Reject two or more consecutive English words (>= 3 chars each) left untranslated
    if (/\b[A-Za-z]{3,}(?:\s+(?:&\s+|and\s+|or\s+|of\s+|for\s+)?[A-Za-z]{3,}){1,}\b/i.test(withoutAllowed)) {
      return false;
    }
  }

  return true;
}

