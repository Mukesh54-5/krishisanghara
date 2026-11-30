import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeAndNormalizeMono,
  cleanTextForSpeech,
  detectSpeechLocaleForText,
  encodePcm16Wav,
  resampleMonoAudio,
} from './audioProcessing.ts';
import {
  SUPPORTED_LANGUAGES,
  hasTargetRegionalScript,
  hasWrongIndianScript,
  isRtlLanguage,
  normalizePortalLangCode,
} from '../translations/languages.ts';

test('analyzeAndNormalizeMono detects digital silence and boosts quiet speech safely', () => {
  const silent = new Float32Array(1600);
  const silentRes = analyzeAndNormalizeMono(silent);
  assert.equal(silentRes.isSilence, true);

  const quietSpeech = new Float32Array([0, 0.05, -0.05, 0.1, -0.1]);
  const quietRes = analyzeAndNormalizeMono(quietSpeech);
  assert.equal(quietRes.isSilence, false);
  assert.ok(Math.max(...Array.from(quietRes.normalized).map(Math.abs)) > 0.3);
});

test('resampleMonoAudio and encodePcm16Wav produce a valid 16kHz RIFF WAVE buffer', () => {
  const input = new Float32Array(4800).map((_, i) => Math.sin((2 * Math.PI * 440 * i) / 48000) * 0.5);
  const resampled = resampleMonoAudio(input, 48000, 16000);
  assert.equal(resampled.length, 1600);

  const wav = encodePcm16Wav(resampled, 16000);
  assert.equal(wav.length, 44 + 1600 * 2);
  const view = new DataView(wav.buffer);
  assert.equal(String.fromCharCode(wav[0], wav[1], wav[2], wav[3]), 'RIFF');
  assert.equal(String.fromCharCode(wav[8], wav[9], wav[10], wav[11]), 'WAVE');
  assert.equal(view.getUint32(24, true), 16000);
  assert.equal(view.getUint16(22, true), 1);
  assert.equal(view.getUint16(34, true), 16);
});

test('detectSpeechLocaleForText and cleanTextForSpeech handle all Indian scripts and markdown cleanup', () => {
  assert.equal(detectSpeechLocaleForText('प्रधानमंत्री किसान योजना', 'en'), 'hi-IN');
  assert.equal(detectSpeechLocaleForText('शेतकरी सन्मान निधी', 'mr'), 'mr-IN');
  assert.equal(detectSpeechLocaleForText('ಪ್ರಧಾನ ಮಂತ್ರಿ ಕಿಸಾನ್ ಯೋಜನೆ', 'en'), 'kn-IN');
  assert.equal(detectSpeechLocaleForText('ప్రధాన మంత్రి కిసాన్', 'en'), 'te-IN');
  assert.equal(detectSpeechLocaleForText('பிரதமர் கிசான் திட்டம்', 'en'), 'ta-IN');
  assert.equal(detectSpeechLocaleForText('പ്രധാനമന്ത്രി കിസാൻ പദ്ധതി', 'en'), 'ml-IN');
  assert.equal(detectSpeechLocaleForText('પ્રધાનમંત્રી કિસાન યોજના', 'en'), 'gu-IN');
  assert.equal(detectSpeechLocaleForText('প্রধানমন্ত্রী কিষান প্রকল্প', 'bn'), 'bn-IN');
  assert.equal(detectSpeechLocaleForText('প্ৰধানমন্ত্ৰী কিষাণ আঁচনি', 'as'), 'as-IN');
  assert.equal(detectSpeechLocaleForText('ਪ੍ਰਧਾਨ ਮੰਤਰੀ ਕਿਸਾਨ ਯੋਜਨਾ', 'pa'), 'pa-IN');
  assert.equal(detectSpeechLocaleForText('ପ୍ରଧାନମନ୍ତ୍ରୀ କିଷାନ ଯୋଜନା', 'or'), 'or-IN');
  assert.equal(detectSpeechLocaleForText('PM-KISAN provides ₹6,000 per year.', 'en'), 'en-IN');
  assert.equal(
    cleanTextForSpeech('**PM-KISAN** provides `₹6,000` per year.\n# Eligible farmers'),
    'PM-KISAN provides ₹6,000 per year. Eligible farmers'
  );
});

test('SUPPORTED_LANGUAGES covers all 20 languages with accurate LTR and normalization metadata', () => {
  assert.equal(SUPPORTED_LANGUAGES.length, 20);
  assert.equal(isRtlLanguage('ur'), false);
  assert.equal(isRtlLanguage('sd'), false);
  assert.equal(isRtlLanguage('hi'), false);
  assert.equal(isRtlLanguage('en'), false);
  assert.equal(normalizePortalLangCode('ur'), 'en');
  assert.equal(normalizePortalLangCode('sd'), 'en');
  assert.equal(normalizePortalLangCode('ne'), 'en');
  assert.equal(normalizePortalLangCode('te-IN'), 'te');
  assert.equal(normalizePortalLangCode('mai_IN'), 'mai');
  assert.equal(normalizePortalLangCode('unknown'), 'en');
});

test('hasWrongIndianScript & hasTargetRegionalScript enforce strict cross-script purity', () => {
  assert.equal(hasWrongIndianScript('मंड्या, ಕರ್ನಾಟಕ, भारत', 'hi'), true);
  assert.equal(hasWrongIndianScript('मंड्या, कर्नाटक, भारत', 'hi'), false);
  assert.equal(hasWrongIndianScript('PM-KISAN किसान सम्मान निधि', 'hi'), false);
  assert.equal(hasWrongIndianScript('ಮಂಡ್ಯ, ಕರ್ನಾಟಕ, ಭಾರತ', 'kn'), false);
  assert.equal(hasWrongIndianScript('ಮಂಡ್ಯ, कर्नाटक', 'kn'), true);
  assert.equal(hasWrongIndianScript('کرشی سنگراہ', 'ks'), true); // Kashmiri is Devanagari कॉशुर
  assert.equal(hasWrongIndianScript('कॉशुर पोर्टल', 'ks'), false);
  assert.equal(hasWrongIndianScript('ফসল', 'sat'), true); // Santali is Devanagari संताली
  assert.equal(hasWrongIndianScript('ଲଭ୍।', 'or'), false); // Danda \u0964 is valid punctuation in Odia
  assert.equal(hasWrongIndianScript('ಪ್ರಧಾನ ಮಂತ್ರಿ', 'en'), true);
  assert.equal(hasTargetRegionalScript('प्रधानमंत्री किसान', 'hi'), true);
  assert.equal(hasTargetRegionalScript('PM-KISAN Scheme', 'hi'), false);
  assert.equal(hasTargetRegionalScript('PM-KISAN Scheme', 'en'), true);
});

