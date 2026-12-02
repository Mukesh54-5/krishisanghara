import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  SUPPORTED_LANG_CODES,
  hasUnwantedEnglishInRegionalText,
  hasWrongIndianScript,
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
      if (lang !== 'en' && k.startsWith('chatbot.')) {
        assert.equal(
          hasUnwantedEnglishInRegionalText(val, lang as SupportedPortalLang),
          false,
          `Unwanted English in ${lang}.json at "${k}": ${val}`
        );
        if (lang === 'sat') {
          assert.equal(
            /[\u1C50-\u1C7F]/.test(val),
            false,
            `Unexpected Ol Chiki character in Devanagari sat.json at "${k}": ${val}`
          );
        }
      }
    }
  }
});

test('hasUnwantedEnglishInRegionalText catches mixed English while allowing acronyms and URLs', () => {
  assert.equal(
    hasUnwantedEnglishInRegionalText('હવામાન અને છંટકાવ આયોજક (Weather & Spraying Planner) વિશે જાણો', 'gu'),
    true
  );
  assert.equal(
    hasUnwantedEnglishInRegionalText('PM-KISAN અને PMFBY યોજનાની માહિતી pmkisan.gov.in પર જુઓ', 'gu'),
    false
  );
  assert.equal(
    hasUnwantedEnglishInRegionalText('ટપક સિંચાઈ અને આધુનિક ખેતી ટેકનોલોજી', 'gu'),
    false
  );
});

test('pre-warmed dynamic translation snapshots contain zero wrong-script characters', () => {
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
      }
    }
  }
});
