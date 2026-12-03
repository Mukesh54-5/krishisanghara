import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  SUPPORTED_LANG_CODES,
  hasUnwantedEnglishInRegionalText,
  hasWrongIndianScript,
  localizeApmcInText,
  localizePmKisanInText,
  localizePortalTermsInText,
  type SupportedPortalLang,
} from './languages.ts';

function collectLeafStrings(obj: unknown, prefix = '', out: Record<string, string> = {}): Record<string, string> {
  if (typeof obj === 'string') {
    out[prefix] = obj;
    return out;
  }
  if (Array.isArray(obj)) {
    obj.forEach((item, idx) => {
      collectLeafStrings(item, `${prefix}[${idx}]`, out);
    });
    return out;
  }
  if (obj && typeof obj === 'object') {
    for (const [key, val] of Object.entries(obj as Record<string, unknown>)) {
      collectLeafStrings(val, prefix ? `${prefix}.${key}` : key, out);
    }
  }
  return out;
}

const APMC_LEAK_RE =
  /(?:\b(?:Agricultural\s+Produce\s+Market(?:ing)?\s+Committee|A\.?\s*P\.?\s*M\.?\s*C\.?)\b|ए\.?\s*पी\.?\s*एम\.?\s*सी\.?|एपिएमसि|ಎ\.?\s*ಪಿ\.?\s*ಎಂ\.?\s*ಸಿ\.?|ఏ\.?\s*పీ\.?\s*ఎం\.?\s*సీ\.?|ஏ\.?\s*பி\.?\s*எம்\.?\s*சி\.?|എ\.?\s*പി\.?\s*എം\.?\s*സി\.?|એ\.?\s*પી\.?\s*એમ\.?\s*સી\.?|এ\.?\s*পি\.?\s*এম\.?\s*সি\.?|এ\.?\s*পি\.?\s*এম\.?\s*চি\.?|ਏ\.?\s*ਪੀ\.?\s*ਐਮ\.?\s*ਸੀ\.?|ਏ\.?\s*ਪੀ\.?\s*ਐੱਮ\.?\s*ਸੀ\.?|ଏ\.?\s*ପି\.?\s*ଏମ୍\.?\s*ସି\.?|ଏପିଏମ୍‌ସି)/i;

test('all 20 locale bundles match en.json keys and contain zero wrong-script characters', () => {
  const localesDir = path.join(process.cwd(), 'src', 'translations', 'locales');
  const enJson = JSON.parse(fs.readFileSync(path.join(localesDir, 'en.json'), 'utf8'));
  const enLeaves = collectLeafStrings(enJson);
  const enKeys = Object.keys(enLeaves);

  assert.equal(enLeaves['chatbot.recordingVoice'], 'Recording voice...');
  assert.ok(enLeaves['chatbot.translateMsg']);
  assert.ok(enLeaves['chatbot.showOriginal']);
  assert.ok(enLeaves['chatbot.translatingMsg']);

  for (const lang of SUPPORTED_LANG_CODES) {
    const filePath = path.join(localesDir, `${lang}.json`);
    assert.ok(fs.existsSync(filePath), `Missing locale file: ${lang}.json`);
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    const leaves = collectLeafStrings(parsed);

    const missingKeys = enKeys.filter((k) => typeof leaves[k] !== 'string' || !leaves[k].trim());
    assert.deepEqual(missingKeys, [], `Missing keys in ${lang}.json`);

    for (const [k, val] of Object.entries(leaves)) {
      assert.equal(
        hasWrongIndianScript(val, lang as SupportedPortalLang),
        false,
        `Wrong script in ${lang}.json at "${k}": ${val}`
      );
      if (lang !== 'en') {
        assert.equal(
          /\bPM\s*-\s*KISAN\b/i.test(val),
          false,
          `Untranslated PM-KISAN in ${lang}.json at "${k}": ${val}`
        );
        assert.equal(
          APMC_LEAK_RE.test(val),
          false,
          `Untranslated or phonetic APMC in ${lang}.json at "${k}": ${val}`
        );
        if (lang === 'sat') {
          assert.equal(
            /[\u1C50-\u1C7F]/.test(val),
            false,
            `Unexpected Ol Chiki character in Devanagari sat.json at "${k}": ${val}`
          );
        }
      }
      if (
        lang !== 'en' &&
        (k.startsWith('chatbot.') || k.startsWith('agriMap.') || k.startsWith('weather.'))
      ) {
        assert.equal(
          hasUnwantedEnglishInRegionalText(val, lang as SupportedPortalLang),
          false,
          `Unwanted English in ${lang}.json at "${k}": ${val}`
        );
        if (k.startsWith('agriMap.')) {
          const withoutPlaceholders = val.replace(/\{\{[^}]+\}\}/g, '');
          assert.equal(
            /[A-Za-z]/.test(withoutPlaceholders),
            false,
            `Untranslated ASCII English in ${lang}.json at "${k}": ${val}`
          );
        }
      }
    }
  }
});

test('hasUnwantedEnglishInRegionalText catches mixed English including PM-KISAN and APMC while allowing localized terms and URLs', () => {
  assert.equal(
    hasUnwantedEnglishInRegionalText('હવામાન અને છંટકાવ આયોજક (Weather & Spraying Planner) વિશે જાણો', 'gu'),
    true
  );
  assert.equal(
    hasUnwantedEnglishInRegionalText('PM-KISAN અને PMFBY યોજનાની માહિતી pmkisan.gov.in પર જુઓ', 'gu'),
    true
  );
  assert.equal(
    hasUnwantedEnglishInRegionalText('ಮಂಡ್ಯ APMC ಮಾರುಕಟ್ಟೆ ದರಗಳು', 'kn'),
    true
  );
  assert.equal(
    hasUnwantedEnglishInRegionalText('પીએમ-કિસાન અને PMFBY યોજનાની માહિતી pmkisan.gov.in પર જુઓ', 'gu'),
    false
  );
  assert.equal(
    hasUnwantedEnglishInRegionalText('ટપક સિંચાઈ અને આધુનિક ખેતી ટેકનોલોજી', 'gu'),
    false
  );
});

test('localizePmKisanInText localizes PM-KISAN cleanly while preserving official .gov.in URLs', () => {
  assert.equal(
    localizePmKisanInText('PM-KISAN योजना की जानकारी pmkisan.gov.in पर देखें।', 'hi'),
    'पीएम-किसान योजना की जानकारी pmkisan.gov.in पर देखें।'
  );
  assert.equal(
    localizePmKisanInText('ಪ್ರಧಾನ ಮಂತ್ರಿ ಕಿಸಾನ್ ಸಮ್ಮಾನ್ ನಿಧಿ (PM-KISAN) ಯೋಜನೆ', 'kn'),
    'ಪ್ರಧಾನ ಮಂತ್ರಿ ಕಿಸಾನ್ ಸಮ್ಮಾನ್ ನಿಧಿ (ಪಿಎಂ-ಕಿಸಾನ್) ಯೋಜನೆ'
  );
  assert.equal(
    localizePmKisanInText('ಪಿಎಂ-ಕಿಸಾನ್ (PM-KISAN) ಯೋಜನೆ', 'kn'),
    'ಪಿಎಂ-ಕಿಸಾನ್ ಯೋಜನೆ'
  );
  assert.equal(
    localizePmKisanInText('ಪಿಎಂ-ಕಿಸಾನ್ (ಪಿಎಂ-ಕಿಸಾನ್) ಯೋಜನೆ', 'kn'),
    'ಪಿಎಂ-ಕಿಸಾನ್ ಯೋಜನೆ'
  );
  assert.equal(
    localizePmKisanInText('కృషక్ ఒడిశా పోర్టల్ వెరిఫికేషన్‌తో PM-కిసాన్ పథకం', 'te'),
    'కృషక్ ఒడిశా పోర్టల్ వెరిఫికేషన్‌తో పీఎం-కిసాన్ పథకం'
  );
  assert.equal(
    localizePmKisanInText('PM-KISAN provides ₹6,000 per year.', 'en'),
    'PM-KISAN provides ₹6,000 per year.'
  );
});

test('localizeApmcInText and localizePortalTermsInText localize APMC cleanly without parentheticals while preserving URLs', () => {
  assert.equal(
    localizeApmcInText('मंड्या APMC बाजार की जानकारी enam.gov.in पर देखें।', 'hi'),
    'मंड्या कृषि उपज मंडी समिति बाजार की जानकारी enam.gov.in पर देखें।'
  );
  assert.equal(
    localizeApmcInText('कृषि उपज मंडी समिति (APMC) से भाव पूछें।', 'hi'),
    'कृषि उपज मंडी समिति से भाव पूछें।'
  );
  assert.equal(
    localizeApmcInText('ಎಪಿಎಂಸಿ (APMC) ಮಾರುಕಟ್ಟೆ, ಮಂಡ್ಯ', 'kn'),
    'ಕೃಷಿ ಉತ್ಪನ್ನ ಮಾರುಕಟ್ಟೆ ಸಮಿತಿ ಮಾರುಕಟ್ಟೆ, ಮಂಡ್ಯ'
  );
  assert.equal(
    localizeApmcInText('Visit Agricultural Produce Market Committee (APMC) today.', 'kn'),
    'Visit ಕೃಷಿ ಉತ್ಪನ್ನ ಮಾರುಕಟ್ಟೆ ಸಮಿತಿ today.'
  );
  assert.equal(
    localizeApmcInText('Nearby APMC Mandi', 'en'),
    'Nearby APMC Mandi'
  );
  assert.equal(
    localizePortalTermsInText('PM-KISAN और APMC की जानकारी pmkisan.gov.in पर देखें।', 'hi'),
    'पीएम-किसान और कृषि उपज मंडी समिति की जानकारी pmkisan.gov.in पर देखें।'
  );
});

test('pre-warmed dynamic translation snapshots contain zero wrong-script characters, untranslated PM-KISAN, APMC, MIMS, or Ol Chiki', () => {
  const dynamicDir = path.join(process.cwd(), 'data', 'dynamic-translations');
  if (!fs.existsSync(dynamicDir)) return;

  for (const lang of SUPPORTED_LANG_CODES) {
    if (lang === 'en') continue;
    const filePath = path.join(dynamicDir, `${lang}.json`);
    if (!fs.existsSync(filePath)) continue;

    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8')) as Record<string, unknown>;
    for (const [src, tr] of Object.entries(parsed)) {
      assert.equal(typeof tr, 'string', `Non-string entry in ${lang}.json for "${src}"`);
      if (typeof tr === 'string' && tr.trim()) {
        assert.equal(
          hasWrongIndianScript(tr, lang as SupportedPortalLang),
          false,
          `Wrong script in dynamic cache ${lang}.json for "${src}": ${tr}`
        );
        if (lang === 'sat') {
          assert.equal(
            /[\u1C50-\u1C7F]/.test(tr),
            false,
            `Ol Chiki character in dynamic cache sat.json for "${src}": ${tr}`
          );
        }
        const withoutUrls = tr.replace(/https?:\/\/\S+|\b[a-z0-9.-]+\.(?:gov|nic|org|in)\b/gi, '');
        assert.equal(
          /\bPM\s*[-–]?\s*(?:KISAN|किसान|કિસાન|ಕಿಸಾನ್|కిసాన్|கிசான்|കിസാൻ|কিসান|কিষাণ|ਕਿਸਾਨ|କିଷାନ|କିସାନ)\b/i.test(
            withoutUrls
          ),
          false,
          `Untranslated PM-KISAN in dynamic cache ${lang}.json for "${src}": ${tr}`
        );
        assert.equal(
          /\bAPMC\b|\bMIMS\b|\bOpenStreetMap\b/i.test(withoutUrls),
          false,
          `Disallowed term in dynamic cache ${lang}.json for "${src}": ${tr}`
        );
      }
    }
  }
});
