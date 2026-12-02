import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyDeterministicAgriCorrections,
  getLocalizedBrandName,
  isSilenceOrHallucinationTranscript,
  scoreAgriTranscriptCandidate,
} from './speechCorrection.ts';
import { SUPPORTED_LANG_CODES } from '../translations/languages.ts';

test('corrects Wheat instead of Vita and preserves Vitamin/Vital', () => {
  assert.equal(
    applyDeterministicAgriCorrections('Tell me about Vita farming'),
    'Tell me about Wheat farming'
  );
  assert.equal(
    applyDeterministicAgriCorrections('How to grow vita in rabi season'),
    'How to grow wheat in rabi season'
  );
  assert.equal(
    applyDeterministicAgriCorrections('Vitamin rich crops are vital for health'),
    'Vitamin rich crops are vital for health'
  );
});

test('corrects Krishi Sangrah instead of Trishisangra and variants', () => {
  assert.equal(
    applyDeterministicAgriCorrections('What schemes are on Trishisangra'),
    'What schemes are on Krishi Sangrah'
  );
  assert.equal(
    applyDeterministicAgriCorrections('Search trishi sangra for drip irrigation'),
    'Search Krishi Sangrah for drip irrigation'
  );
  assert.equal(
    applyDeterministicAgriCorrections('Open Krisisangra eligibility checker'),
    'Open Krishi Sangrah eligibility checker'
  );
});

test('corrects common Indian agricultural and scheme pronunciations', () => {
  assert.equal(
    applyDeterministicAgriCorrections('Check PM Kishan and Fossil Bima on Trishisangra'),
    'Check PM-KISAN and Fasal Bima on Krishi Sangrah'
  );
  assert.equal(
    applyDeterministicAgriCorrections('Show karif padi and warming compost guide'),
    'Show Kharif paddy and vermicompost guide'
  );
  assert.equal(
    applyDeterministicAgriCorrections('Apply for Kishan Credit Card and trip irrigation'),
    'Apply for Kisan Credit Card and drip irrigation'
  );
});

test('corrects Indic-script misrecognitions across regional languages without harming unrelated words', () => {
  assert.equal(
    applyDeterministicAgriCorrections('त्रिशीसंग्रह पर विटा की खेती', 'hi'),
    'कृषि संग्रह पर गेहूं की खेती'
  );
  assert.equal(
    applyDeterministicAgriCorrections('વિટા અને ત્રિશીસંગ્રહ વિશે માહિતી', 'gu'),
    'ઘઉં અને કૃષિ સંગ્રહ વિશે માહિતી'
  );
  assert.equal(
    applyDeterministicAgriCorrections('विटामिन और कृषि संग्रह', 'hi'),
    'विटामिन और कृषि संग्रह'
  );
  assert.equal(
    applyDeterministicAgriCorrections('ತ್ರಿಶಿಸಂಗ್ರಹದಲ್ಲಿ ವಿಟಾ ಬೆಳೆ', 'kn'),
    'ಕೃಷಿ ಸಂಗ್ರಹದಲ್ಲಿ ಗೋಧಿ ಬೆಳೆ'
  );
  assert.equal(
    applyDeterministicAgriCorrections('கிருஷி சங்கிராம் கோதுமை', 'ta'),
    'கிரிஷி சங்கிரஹ் கோதுமை'
  );
  assert.equal(
    applyDeterministicAgriCorrections('ଭିଟା ଏବଂ ତ୍ରିଶୀସଂଗ୍ରହ', 'or'),
    'ଗହମ ଏବଂ କୃଷି ସଂଗ୍ରହ'
  );
  assert.equal(
    applyDeterministicAgriCorrections('कृषी संग्राम आनी गहू', 'mr'),
    'कृषी संग्रह आनी गहू'
  );
});

test('provides a localized brand name for every supported language', () => {
  for (const code of SUPPORTED_LANG_CODES) {
    assert.ok(getLocalizedBrandName(code).length > 0);
  }
});

test('does not rewrite unrelated everyday phrases', () => {
  assert.equal(
    applyDeterministicAgriCorrections('Sweet corn price today'),
    'Sweet corn price today'
  );
  assert.equal(
    applyDeterministicAgriCorrections('Check weather on Monday morning'),
    'Check weather on Monday morning'
  );
});

test('scores domain-relevant speech recognition alternatives higher', () => {
  const wrongAlt = scoreAgriTranscriptCandidate('Vita on a random website', 'en');
  const rightAlt = scoreAgriTranscriptCandidate('Wheat on Krishi Sangrah', 'en');
  assert.ok(rightAlt > wrongAlt);
});

test('filters empty, punctuation, and Whisper silence/Thank-you hallucinations across languages', () => {
  assert.equal(isSilenceOrHallucinationTranscript(''), true);
  assert.equal(isSilenceOrHallucinationTranscript('   ... । '), true);
  assert.equal(isSilenceOrHallucinationTranscript('Thank you.'), true);
  assert.equal(isSilenceOrHallucinationTranscript('Thanks for watching!'), true);
  assert.equal(isSilenceOrHallucinationTranscript('[Silence]'), true);
  assert.equal(isSilenceOrHallucinationTranscript('धन्यवाद।'), true);
  assert.equal(isSilenceOrHallucinationTranscript('ಧನ್ಯವಾದಗಳು.'), true);
  assert.equal(isSilenceOrHallucinationTranscript('நன்றி'), true);
  assert.equal(isSilenceOrHallucinationTranscript('Tell me about wheat schemes'), false);
  assert.equal(isSilenceOrHallucinationTranscript('PM-KISAN योजना की जानकारी दें'), false);
});
