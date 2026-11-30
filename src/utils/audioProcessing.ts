import { getLanguageMeta } from '../translations/languages';

export function resampleMonoAudio(
  input: Float32Array,
  inputRate: number,
  targetRate: number
): Float32Array {
  if (input.length === 0 || inputRate <= 0 || targetRate <= 0 || inputRate === targetRate) {
    return input;
  }
  const ratio = inputRate / targetRate;
  const outputLength = Math.max(1, Math.round(input.length / ratio));
  const output = new Float32Array(outputLength);
  for (let i = 0; i < outputLength; i++) {
    const pos = i * ratio;
    const idx = Math.floor(pos);
    const frac = pos - idx;
    const s0 = input[Math.min(idx, input.length - 1)];
    const s1 = input[Math.min(idx + 1, input.length - 1)];
    output[i] = s0 + (s1 - s0) * frac;
  }
  return output;
}

export function encodePcm16Wav(samples: Float32Array, sampleRate: number): Uint8Array {
  const dataLength = samples.length * 2;
  const buffer = new ArrayBuffer(44 + dataLength);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataLength, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // byte rate
  view.setUint16(32, 2, true); // block align
  view.setUint16(34, 16, true); // bits per sample
  writeStr(36, 'data');
  view.setUint32(40, dataLength, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
    offset += 2;
  }

  return new Uint8Array(buffer);
}

export function analyzeAndNormalizeMono(samples: Float32Array): {
  isSilence: boolean;
  normalized: Float32Array;
  peak: number;
  rms: number;
} {
  if (samples.length === 0) {
    return { isSilence: true, normalized: samples, peak: 0, rms: 0 };
  }

  let peak = 0;
  let sumSq = 0;
  for (let i = 0; i < samples.length; i++) {
    const abs = Math.abs(samples[i]);
    if (abs > peak) peak = abs;
    sumSq += samples[i] * samples[i];
  }
  const rms = Math.sqrt(sumSq / samples.length);

  if (peak < 0.008 || rms < 0.0012) {
    return { isSilence: true, normalized: samples, peak, rms };
  }

  if (peak < 0.35) {
    const gain = Math.min(3.5, 0.65 / peak);
    const out = new Float32Array(samples.length);
    for (let i = 0; i < samples.length; i++) {
      out[i] = Math.max(-1, Math.min(1, samples[i] * gain));
    }
    return { isSilence: false, normalized: out, peak, rms };
  }

  return { isSilence: false, normalized: samples, peak, rms };
}

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const res = String(reader.result || '');
      const idx = res.indexOf(',');
      resolve(idx >= 0 ? res.slice(idx + 1) : res);
    };
    reader.onerror = () => reject(new Error('Failed to read recorded audio'));
    reader.readAsDataURL(blob);
  });
}

export async function prepareAudioForGroq(
  blob: Blob,
  fallbackMimeType: string
): Promise<{ isSilence: boolean; base64: string; mimeType: string }> {
  const AudioCtx =
    typeof window !== 'undefined'
      ? window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      : undefined;

  if (!AudioCtx) {
    return {
      isSilence: false,
      base64: await blobToBase64(blob),
      mimeType: fallbackMimeType,
    };
  }

  let ctx: AudioContext | null = null;
  try {
    const arrayBuffer = await blob.arrayBuffer();
    ctx = new AudioCtx();
    const decoded = await ctx.decodeAudioData(arrayBuffer.slice(0));

    if (decoded.duration < 0.2 || decoded.length === 0) {
      return { isSilence: true, base64: '', mimeType: 'audio/wav' };
    }

    const channelCount = decoded.numberOfChannels;
    const mono = new Float32Array(decoded.length);
    for (let ch = 0; ch < channelCount; ch++) {
      const chData = decoded.getChannelData(ch);
      for (let i = 0; i < decoded.length; i++) {
        mono[i] += chData[i] / channelCount;
      }
    }

    const { isSilence, normalized } = analyzeAndNormalizeMono(mono);
    if (isSilence) {
      return { isSilence: true, base64: '', mimeType: 'audio/wav' };
    }

    const resampled = resampleMonoAudio(normalized, decoded.sampleRate, 16000);
    const wavBytes = encodePcm16Wav(resampled, 16000);
    return {
      isSilence: false,
      base64: uint8ToBase64(wavBytes),
      mimeType: 'audio/wav',
    };
  } catch {
    return {
      isSilence: false,
      base64: await blobToBase64(blob),
      mimeType: fallbackMimeType,
    };
  } finally {
    if (ctx) {
      await ctx.close().catch(() => {});
    }
  }
}

export function detectSpeechLocaleForText(text: string, uiLang: string): string {
  const uiMeta = getLanguageMeta(uiLang);
  if (/[\u0600-\u06FF\u0750-\u077F]/.test(text)) {
    return uiMeta.code === 'sd' ? 'sd-IN' : 'ur-IN';
  }
  if (/[\u0900-\u097F]/.test(text)) {
    const devanagariCodes = new Set([
      'hi',
      'mr',
      'sa',
      'kok',
      'ks',
      'ne',
      'brx',
      'doi',
      'sat',
      'mai',
    ]);
    return devanagariCodes.has(uiMeta.code) ? uiMeta.speechLocale : 'hi-IN';
  }
  if (/[\u0C80-\u0CFF]/.test(text)) return 'kn-IN';
  if (/[\u0B80-\u0BFF]/.test(text)) return 'ta-IN';
  if (/[\u0C00-\u0C7F]/.test(text)) return 'te-IN';
  if (/[\u0980-\u09FF]/.test(text)) {
    if (uiMeta.code === 'as' || uiMeta.code === 'mni') return uiMeta.speechLocale;
    return 'bn-IN';
  }
  if (/[\u0A80-\u0AFF]/.test(text)) return 'gu-IN';
  if (/[\u0A00-\u0A7F]/.test(text)) return 'pa-IN';
  if (/[\u0B00-\u0B7F]/.test(text)) return 'or-IN';
  if (/[\u0D00-\u0D7F]/.test(text)) return 'ml-IN';
  return uiMeta.speechLocale || 'en-IN';
}

export function cleanTextForSpeech(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[*_`#>~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}
