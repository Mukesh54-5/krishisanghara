export interface PhoneticReplacementRule {
  pattern: RegExp;
  replace: string | ((match: string, ...args: string[]) => string);
}

const AGRI_CONTEXT_RE =
  /\b(crop|crops|farm|farmer|farming|agriculture|agricultural|scheme|schemes|yojana|seed|seeds|sow|sowing|harvest|harvesting|yield|irrigation|fertilizer|fertiliser|soil|mandi|msp|price|subsidy|insurance|loan|grain|cereal|season|kharif|rabi|zaid|cultivat(?:e|ion)|grow|growing|plant|planting|spray|spraying|pest|disease|weather|krishi|kisan|kishan|pm-?kisan|pmfby|kcc|kusum|wheat|paddy|rice|maize|mustard|gram|pulses|cotton|sugarcane|bajra|jowar|ragi)\b/i;

const LOCALIZED_BRAND_BY_LANG: Record<string, string> = {
  en: 'Krishi Sangrah',
  hi: 'कृषि संग्रह',
  sa: 'कृषि संग्रह',
  ks: 'कृषि संग्रह',
  brx: 'कृषि संग्रह',
  doi: 'कृषि संग्रह',
  sat: 'कृषि संग्रह',
  mai: 'कृषि संग्रह',
  mr: 'कृषी संग्रह',
  kok: 'कृषी संग्रह',
  gu: 'કૃષિ સંગ્રહ',
  kn: 'ಕೃಷಿ ಸಂಗ್ರಹ',
  te: 'కృషి సంగ్రహ',
  ta: 'கிரிஷி சங்கிரஹ்',
  ml: 'കൃഷി സംഗ്രഹ',
  bn: 'কৃষি সংগ্রহ',
  mni: 'কৃষি সংগ্রহ',
  as: 'কৃষি সংগ্ৰহ',
  pa: 'ਕ੍ਰਿਸ਼ੀ ਸੰਗ੍ਰਹਿ',
  or: 'କୃଷି ସଂଗ୍ରହ',
};

const LOCALIZED_WHEAT_BY_LANG: Record<string, string> = {
  en: 'Wheat',
  hi: 'गेहूं',
  sa: 'गोधूम',
  ks: 'कनक',
  brx: 'गहुम',
  doi: 'कनक',
  sat: 'गोहुम',
  mai: 'गहुम',
  mr: 'गहू',
  kok: 'गहूं',
  gu: 'ઘઉં',
  kn: 'ಗೋಧಿ',
  te: 'గోధుమ',
  ta: 'கோதுமை',
  ml: 'ഗോതമ്പ്',
  bn: 'গম',
  mni: 'গেহু',
  as: 'ঘেঁহু',
  pa: 'ਕਣਕ',
  or: 'ଗହମ',
};

export function getLocalizedBrandName(lang = 'en'): string {
  const base = lang.trim().toLowerCase().split(/[-_]/)[0];
  return LOCALIZED_BRAND_BY_LANG[base] || 'Krishi Sangrah';
}

function matchCase(source: string, targetLower: string): string {
  if (!source) return targetLower;
  if (source === source.toUpperCase() && /[A-Z]/.test(source)) {
    return targetLower.toUpperCase();
  }
  const first = source.charAt(0);
  if (first === first.toUpperCase() && first !== first.toLowerCase()) {
    return targetLower.charAt(0).toUpperCase() + targetLower.slice(1);
  }
  return targetLower;
}

const ALWAYS_APPLY_RULES: PhoneticReplacementRule[] = [
  // Website & brand names (common Whisper / WebSpeech misrecognitions)
  {
    pattern:
      /\b(?:trishi\s*sangra(?:h|m)?|trishisangra(?:h|m)?|trish\s*sangra(?:h)?|krisi\s*sangra(?:h|m)?|krisisangra(?:h|m)?|krishi\s*sangra(?:m)?|krishisangra(?:h|m)?|kreeshi\s*sangra(?:h)?|chris(?:hi)?\s*sangra(?:h)?|crishi\s*sangra(?:h)?|rishi\s*sangra(?:h)?)\b/gi,
    replace: 'Krishi Sangrah',
  },
  {
    pattern:
      /\b(?:trishi\s*mitr(?:a)?|krisi\s*mitr(?:a)?|krishi\s*mitr|chrishi\s*mitr(?:a)?|crishi\s*mitr(?:a)?)\b/gi,
    replace: 'Krishi Mitra',
  },
  {
    pattern: /\b(?:trishi|krisi|kreeshi|chrishi|crishi)\b/gi,
    replace: 'Krishi',
  },

  // High-confidence Indian-English agricultural & crop misrecognitions
  {
    pattern: /\b(?:vita|veeta|vitta|weat|wheet|weet|whitt)\b/gi,
    replace: (m) => matchCase(m, 'wheat'),
  },
  {
    pattern: /\b(?:padi)\b/gi,
    replace: (m) => matchCase(m, 'paddy'),
  },
  {
    pattern: /\b(?:khariff|karif|cariff)\b/gi,
    replace: 'Kharif',
  },
  {
    pattern: /\b(?:jowhar|jovar)\b/gi,
    replace: 'Jowar',
  },
  {
    pattern: /\b(?:bajara|bazra)\b/gi,
    replace: 'Bajra',
  },
  {
    pattern: /\b(?:raagi)\b/gi,
    replace: 'Ragi',
  },
  {
    pattern: /\b(?:soya\s*been|soya\s*bean)\b/gi,
    replace: (m) => matchCase(m, 'soybean'),
  },
  {
    pattern: /\b(?:sugar\s*cane)\b/gi,
    replace: (m) => matchCase(m, 'sugarcane'),
  },
  {
    pattern: /\b(?:warming\s*compost|vermi\s*compost|warmy\s*compost)\b/gi,
    replace: (m) => matchCase(m, 'vermicompost'),
  },
  {
    pattern: /\b(?:polly\s*house|pollyhouse|poly\s*house)\b/gi,
    replace: (m) => matchCase(m, 'polyhouse'),
  },
  {
    pattern: /\b(?:trip\s*irrigation|deep\s*irrigation)\b/gi,
    replace: (m) => matchCase(m, 'drip irrigation'),
  },
  {
    pattern: /\b(?:yuria|yuriya)\b/gi,
    replace: (m) => matchCase(m, 'urea'),
  },
  {
    pattern: /\b(?:potas)\b/gi,
    replace: (m) => matchCase(m, 'potash'),
  },

  // Government schemes & portal terms
  {
    pattern: /\b(?:p\.?\s*m\.?\s*[- ]?\s*k(?:i|ee)s(?:h)?an|pm\s*kissing)\b/gi,
    replace: 'PM-KISAN',
  },
  {
    pattern: /\b(?:p\.?\s*m\.?\s*[- ]?\s*kusum)\b/gi,
    replace: 'PM-KUSUM',
  },
  {
    pattern: /\b(?:p\.?\s*m\.?\s*[- ]?\s*f\.?\s*b\.?\s*y\.?)\b/gi,
    replace: 'PMFBY',
  },
  {
    pattern: /\b(?:p\.?\s*m\.?\s*[- ]?\s*k\.?\s*s\.?\s*y\.?)\b/gi,
    replace: 'PMKSY',
  },
  {
    pattern: /\b(?:p\.?\s*k\.?\s*v\.?\s*y\.?)\b/gi,
    replace: 'PKVY',
  },
  {
    pattern: /\b(?:fossil\s*bima|facial\s*bima|faisal\s*bima|fasal\s*beema|phasal\s*bima)\b/gi,
    replace: 'Fasal Bima',
  },
  {
    pattern: /\b(?:kishan\s*credit\s*card|kisan\s*credit\s*car)\b/gi,
    replace: 'Kisan Credit Card',
  },
  {
    pattern: /\b(?:casey\s*c|k\.?\s*c\.?\s*c\.?)\b/gi,
    replace: 'KCC',
  },
  {
    pattern: /\b(?:k\.?\s*v\.?\s*k\.?|kpk\s+center|kpk\s+centre)\b/gi,
    replace: 'KVK',
  },
  {
    pattern: /\b(?:krishi\s*vigyan\s*kendra|rishi\s*vigyan\s*kendra)\b/gi,
    replace: 'Krishi Vigyan Kendra',
  },
  {
    pattern: /\b(?:e\s*[- ]?\s*nam)\b/gi,
    replace: 'e-NAM',
  },
];

const CONTEXT_SENSITIVE_RULES: PhoneticReplacementRule[] = [
  // Words that could be unrelated outside farming context, but in agri queries are classic ASR errors
  {
    pattern: /\b(?:beat|whit|wet)\b/gi,
    replace: (m) => matchCase(m, 'wheat'),
  },
  {
    pattern: /\b(?:patty)\b/gi,
    replace: (m) => matchCase(m, 'paddy'),
  },
  {
    pattern: /\b(?:rabbi)\b/gi,
    replace: 'Rabi',
  },
  {
    pattern: /\b(?:sharif)\b/gi,
    replace: 'Kharif',
  },
  {
    pattern: /\b(?:monday)\b/gi,
    replace: (m) => matchCase(m, 'mandi'),
  },
  {
    pattern: /\b(?:inam)\b/gi,
    replace: 'e-NAM',
  },
  {
    pattern: /\b(?:area)\b/gi,
    replace: (m) => matchCase(m, 'urea'),
  },
];

// Unicode-safe Indic word-boundary rules (cannot use JS \b on Indic scripts with combining marks)
const INDIC_BOUNDARY_END = '(?=$|[\\s,।.!?;:\'"()/-])';

function buildIndicRules(lang: string): PhoneticReplacementRule[] {
  const base = lang.trim().toLowerCase().split(/[-_]/)[0];
  const brand = LOCALIZED_BRAND_BY_LANG[base] || 'कृषि संग्रह';
  const wheat = LOCALIZED_WHEAT_BY_LANG[base] || 'Wheat';
  const devanagariBrand =
    base === 'mr' || base === 'kok' ? 'कृषी संग्रह' : 'कृषि संग्रह';

  return [
    // Devanagari (hi, mr, sa, kok, ks, brx, doi, sat, mai)
    {
      pattern:
        /(^|[\s,।.!?;:'"()/-])(?:त्रिशी\s*संग्र(?:ह|म|ा)?|त्रिशि\s*संग्र(?:ह|म|ा)?|तृषि\s*संग्र(?:ह|म|ा)?|त्रिशीसंग्र(?:ह|म|ा)?|क्रिशि\s*संग्र(?:ह|म|ा)?|कृषी\s*संग्राम|कृषि\s*संग्राम|कृषि\s*संगरा|ऋषि\s*संग्र(?:ह|म|ा)?)/g,
      replace: `$1${devanagariBrand}`,
    },
    {
      pattern: new RegExp(
        `(^|[\\s,।.!?;:'"()/-])(?:वीटा|विटा)${INDIC_BOUNDARY_END}`,
        'g'
      ),
      replace: `$1${/[\u0900-\u097F]/.test(wheat) ? wheat : 'गेहूं'}`,
    },
    // Gujarati (gu)
    {
      pattern:
        /(^|[\s,।.!?;:'"()/-])(?:ત્રિશી\s*સંગ્રહ|ત્રિશિ\s*સંગ્રાહ|ત્રિશીસંગ્રહ|ક્રિશી\s*સંગ્રહ|કૃષિ\s*સંગ્રામ|ઋષિ\s*સંગ્રહ)/g,
      replace: '$1કૃષિ સંગ્રહ',
    },
    {
      pattern: new RegExp(
        `(^|[\\s,।.!?;:'"()/-])(?:વિટા|વીટા)${INDIC_BOUNDARY_END}`,
        'g'
      ),
      replace: '$1ઘઉં',
    },
    // Bengali / Assamese / Manipuri (bn, as, mni)
    {
      pattern:
        /(^|[\s,।.!?;:'"()/-])(?:ত্রিশী\s*সংগ্রহ|ত্রিশি\s*সংগ্রহ|ত্রিশীসংগ্রহ|ত্রিশী\s*সংগ্ৰহ|কৃষি\s*সংগ্রাম|ক্রিশি\s*সংগ্রহ|ঋষি\s*সংগ্রহ)/g,
      replace: `$1${base === 'as' ? 'কৃষি সংগ্ৰহ' : 'কৃষি সংগ্রহ'}`,
    },
    {
      pattern: new RegExp(
        `(^|[\\s,।.!?;:'"()/-])(?:ভিটা|বিটা)${INDIC_BOUNDARY_END}`,
        'g'
      ),
      replace: `$1${base === 'as' ? 'ঘেঁহু' : 'গম'}`,
    },
    // Kannada (kn)
    {
      pattern:
        /(^|[\s,।.!?;:'"()/-])(?:ತ್ರಿಶಿ\s*ಸಂಗ್ರಹ|ತ್ರಿಶಿಸಂಗ್ರಹ|ಕೃಷಿ\s*ಸಂಗ್ರಾಮ|ಕ್ರಿಶಿ\s*ಸಂಗ್ರಹ|ಋಷಿ\s*ಸಂಗ್ರಹ)/g,
      replace: '$1ಕೃಷಿ ಸಂಗ್ರಹ',
    },
    {
      pattern: new RegExp(
        `(^|[\\s,।.!?;:'"()/-])(?:ವಿಟಾ|ವೀಟಾ)${INDIC_BOUNDARY_END}`,
        'g'
      ),
      replace: '$1ಗೋಧಿ',
    },
    // Telugu (te)
    {
      pattern:
        /(^|[\s,।.!?;:'"()/-])(?:త్రిశి\s*సంగ్రహ|త్రిశిసంగ్రహ|కృషి\s*సంగ్రామ|క్రిషి\s*సంగ్రహ|ఋషి\s*సంగ్రహ)/g,
      replace: '$1కృషి సంగ్రహ',
    },
    {
      pattern: new RegExp(
        `(^|[\\s,।.!?;:'"()/-])(?:విటా|వీటా)${INDIC_BOUNDARY_END}`,
        'g'
      ),
      replace: '$1గోధుమ',
    },
    // Tamil (ta)
    {
      pattern:
        /(^|[\s,।.!?;:'"()/-])(?:திரிசி\s*சங்க்ரா|திரிசிசங்க்ரா|திரிஷி\s*சங்கிரஹ்|கிருஷி\s*சங்கிராம்|கிரிஷி\s*சங்கிராம்)/g,
      replace: '$1கிரிஷி சங்கிரஹ்',
    },
    {
      pattern: new RegExp(
        `(^|[\\s,।.!?;:'"()/-])(?:விட்டா|வீட்டா)${INDIC_BOUNDARY_END}`,
        'g'
      ),
      replace: '$1கோதுமை',
    },
    // Malayalam (ml)
    {
      pattern:
        /(^|[\s,।.!?;:'"()/-])(?:ത്രിശി\s*സംഗ്രഹ|ത്രിശിസംഗ്രഹ|കൃഷി\s*സംഗ്രാമം|ക്രിഷി\s*സംഗ്രഹ)/g,
      replace: '$1കൃഷി സംഗ്രഹ',
    },
    {
      pattern: new RegExp(
        `(^|[\\s,।.!?;:'"()/-])(?:വിറ്റ|വീറ്റ|വിറ്റാ)${INDIC_BOUNDARY_END}`,
        'g'
      ),
      replace: '$1ഗോതമ്പ്',
    },
    // Punjabi (pa)
    {
      pattern:
        /(^|[\s,।.!?;:'"()/-])(?:ਤ੍ਰਿਸ਼ੀ\s*ਸੰਗ੍ਰਹਿ|ਤ੍ਰਿਸ਼ੀਸੰਗ੍ਰਹ|ਕ੍ਰਿਸ਼ੀ\s*ਸੰਗ੍ਰਾਮ|ਕ੍ਰਿਸੀ\s*ਸੰਗ੍ਰਹਿ|ਰਿਸ਼ੀ\s*ਸੰਗ੍ਰਹਿ)/g,
      replace: '$1ਕ੍ਰਿਸ਼ੀ ਸੰਗ੍ਰਹਿ',
    },
    {
      pattern: new RegExp(
        `(^|[\\s,।.!?;:'"()/-])(?:ਵੀਟਾ|ਵਿਟਾ)${INDIC_BOUNDARY_END}`,
        'g'
      ),
      replace: '$1ਕਣਕ',
    },
    // Odia (or)
    {
      pattern:
        /(^|[\s,।.!?;:'"()/-])(?:ତ୍ରିଶୀ\s*ସଂଗ୍ରହ|ତ୍ରିଶି\s*ସଂଗ୍ରହ|ତ୍ରିଶୀସଂଗ୍ରହ|କୃଷି\s*ସଂଗ୍ରାମ|କ୍ରିଶି\s*ସଂଗ୍ରହ)/g,
      replace: '$1କୃଷି ସଂଗ୍ରହ',
    },
    {
      pattern: new RegExp(
        `(^|[\\s,।.!?;:'"()/-])(?:ଭିଟା|ବିଟା)${INDIC_BOUNDARY_END}`,
        'g'
      ),
      replace: '$1ଗହମ',
    },
    // Keep unused variable lint clean while preserving reference
    ...(brand === '__never__' ? [] : []),
  ];
}

/**
 * Normalizes well-known Indian-English and regional-script agricultural & Krishi Sangrah
 * ASR misrecognitions deterministically without altering unrelated vocabulary.
 */
export function applyDeterministicAgriCorrections(rawTranscript: string, lang = 'en'): string {
  if (!rawTranscript || !rawTranscript.trim()) return '';

  let result = rawTranscript.trim().replace(/\s+/g, ' ');

  for (const rule of ALWAYS_APPLY_RULES) {
    result = result.replace(rule.pattern, rule.replace as never);
  }

  for (const rule of buildIndicRules(lang)) {
    result = result.replace(rule.pattern, rule.replace as never);
  }

  if (AGRI_CONTEXT_RE.test(result)) {
    for (const rule of CONTEXT_SENSITIVE_RULES) {
      // Only replace 'monday' -> 'mandi' when paired with market/price/crop/sell words, not days of week
      if (
        rule.pattern.source.includes('monday') &&
        !/\b(price|rate|market|sell|crop|grain|apmc|e-?nam)\b/i.test(result)
      ) {
        continue;
      }
      // Only replace 'area' -> 'urea' when paired with fertilizer/nitrogen/spray/bag/dose words
      if (
        rule.pattern.source.includes('area') &&
        !/\b(fertiliz|nitrogen|dap|npk|potash|bag|dose|apply|kg)\b/i.test(result)
      ) {
        continue;
      }
      // Only replace 'wet' -> 'wheat' when paired with crop/cultivation/sowing/rabi/msp/harvest/farming words
      if (
        rule.pattern.source.includes('wet') &&
        !/\b(crop|cultivat|sow|rabi|msp|harvest|grain|yield|farm|farming|seed)\b/i.test(result)
      ) {
        continue;
      }
      result = result.replace(rule.pattern, rule.replace as never);
    }
  }

  return result.trim();
}

/**
 * Scores a candidate transcript against known agricultural & Krishi Sangrah terms
 * so multi-alternative SpeechRecognition results can choose the most domain-relevant match.
 */
export function scoreAgriTranscriptCandidate(text: string, lang = 'en'): number {
  const corrected = applyDeterministicAgriCorrections(text, lang);
  let score = 0;
  const domainHits = corrected.match(
    /\b(krishi\s*sangrah|krishi\s*mitra|wheat|paddy|rice|maize|mustard|cotton|sugarcane|soybean|bajra|jowar|ragi|kharif|rabi|zaid|pm-?kisan|pmfby|kcc|pm-?kusum|pmksy|pkvy|e-?nam|kvk|soil\s*health|drip\s*irrigation|vermicompost|polyhouse|organic|fertilizer|subsidy|scheme|eligibility|weather|spraying|mandi)\b/gi
  );
  if (domainHits) {
    score += domainHits.length * 10;
  }
  const localizedBrand = getLocalizedBrandName(lang);
  if (localizedBrand && corrected.includes(localizedBrand)) {
    score += 15;
  }
  return score;
}

const SILENCE_HALLUCINATION_RE =
  /^(?:thank\s*you(?:\s+(?:very\s+much|so\s+much|for\s+watching))?|thanks(?:\s+(?:a\s+lot|for\s+watching))?|you|bye(?:\s*bye)?|good\s*bye|see\s+you|peace|please\s+subscribe|subscribe|like\s+and\s+subscribe|subtitles?\s+by\b.*|amara\.org|mbc\s+뉴스.*|\[(?:music|silence|applause|noise|inaudible|blank_audio)\]|\((?:music|silence|applause|noise|inaudible)\)|धन्यवाद|शुक्रिया|आभार|बाय|ಧನ್ಯವಾದ|ಧನ್ಯವಾದಗಳು|ನಮಸ್ಕಾರ|நன்றி|வணக்கம்|ధన్యవాదాలు|నమస్కారం|നന്ദി|ആഭാർ|આભાર|ધન્યવાદ|ਧੰਨਵਾਦ|ਸ਼ੁਕਰੀਆ|ধন্যবাদ|ধন্যবাদ।|নমস্কার|ଧନ୍ୟବାଦ|নমস্কাৰ|सधन्यवाद|देव\s*बरें\s*करूं|मेहरबानी|थांक\s*यू)[.!?,।॥…\-\s]*$/i;

/**
 * Detects blank, punctuation-only, bracketed noise, or common Whisper silence hallucinations
 * (such as "Thank you." / regional equivalents) so silent mic captures never trigger chat replies.
 */
export function isSilenceOrHallucinationTranscript(rawText: string): boolean {
  const cleaned = (rawText || '').replace(/\s+/g, ' ').trim();
  if (!cleaned) return true;
  if (/^[.,!?;:'"()[\]\-।॥…\s]+$/.test(cleaned)) return true;
  return SILENCE_HALLUCINATION_RE.test(cleaned);
}
