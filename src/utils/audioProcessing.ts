import { getLanguageMeta } from '../translations/languages';

export function removeDcAndSubBass(samples: Float32Array, sampleRate: number): Float32Array {
  if (samples.length === 0 || sampleRate <= 0) return samples;
  // First-order ~65Hz high-pass filter removes DC bias and low-frequency fan/wind rumble
  const rc = 1 / (2 * Math.PI * 65);
  const dt = 1 / sampleRate;
  const alpha = rc / (rc + dt);
  const out = new Float32Array(samples.length);
  let prevIn = samples[0];
  let prevOut = 0;
  out[0] = 0;
  for (let i = 1; i < samples.length; i++) {
    const cur = samples[i];
    prevOut = alpha * (prevOut + cur - prevIn);
    prevIn = cur;
    out[i] = prevOut;
  }
  return out;
}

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

  // Use anti-aliased Hann-weighted window averaging when downsampling to preserve consonant clarity
  if (ratio > 1.05) {
    const halfWindow = ratio * 0.6;
    for (let i = 0; i < outputLength; i++) {
      const center = i * ratio;
      const start = Math.max(0, Math.floor(center - halfWindow));
      const end = Math.min(input.length - 1, Math.ceil(center + halfWindow));
      let sum = 0;
      let weightSum = 0;
      for (let j = start; j <= end; j++) {
        const dist = Math.abs(j - center) / halfWindow;
        const w = dist < 1 ? 0.5 * (1 + Math.cos(Math.PI * dist)) : 0;
        sum += input[j] * w;
        weightSum += w;
      }
      output[i] = weightSum > 0 ? sum / weightSum : input[Math.min(Math.round(center), input.length - 1)];
    }
    return output;
  }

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

export function analyzeAndNormalizeMono(
  samples: Float32Array,
  sampleRate = 16000
): {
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

  if (peak < 0.01 || rms < 0.0012) {
    return { isSilence: true, normalized: samples, peak, rms };
  }

  // Check 20ms frame energy so brief mic clicks or static hum without sustained speech count as silence
  const winLen = Math.max(160, Math.round(sampleRate * 0.02));
  let voicedWindows = 0;
  for (let start = 0; start < samples.length; start += winLen) {
    const end = Math.min(samples.length, start + winLen);
    let winPeak = 0;
    let winSumSq = 0;
    for (let j = start; j < end; j++) {
      const a = Math.abs(samples[j]);
      if (a > winPeak) winPeak = a;
      winSumSq += samples[j] * samples[j];
    }
    const winRms = Math.sqrt(winSumSq / Math.max(1, end - start));
    if (winPeak > 0.015 && winRms > 0.0032) {
      voicedWindows++;
    }
  }
  if (voicedWindows < 4 && rms < 0.0045) {
    return { isSilence: true, normalized: samples, peak, rms };
  }

  // Trim only long leading/trailing dead air, keeping 220ms padding so initial/final consonants are intact
  const activeThreshold = Math.max(0.003, peak * 0.04);
  let firstActive = 0;
  while (firstActive < samples.length && Math.abs(samples[firstActive]) < activeThreshold) {
    firstActive++;
  }
  let lastActive = samples.length - 1;
  while (lastActive > firstActive && Math.abs(samples[lastActive]) < activeThreshold) {
    lastActive--;
  }
  const padSamples = Math.round(sampleRate * 0.22);
  const sliceStart = Math.max(0, firstActive - padSamples);
  const sliceEnd = Math.min(samples.length, lastActive + padSamples + 1);
  const trimmed =
    sliceEnd - sliceStart >= Math.round(sampleRate * 0.2)
      ? samples.subarray(sliceStart, sliceEnd)
      : samples;

  if (peak < 0.5) {
    const gain = Math.min(5.0, 0.7 / peak);
    const out = new Float32Array(trimmed.length);
    for (let i = 0; i < trimmed.length; i++) {
      out[i] = Math.max(-1, Math.min(1, trimmed[i] * gain));
    }
    return { isSilence: false, normalized: out, peak, rms };
  }

  return { isSilence: false, normalized: trimmed, peak, rms };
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

    if (decoded.duration < 0.18 || decoded.length === 0) {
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

    const filtered = removeDcAndSubBass(mono, decoded.sampleRate);
    const resampled = resampleMonoAudio(filtered, decoded.sampleRate, 16000);
    const { isSilence, normalized } = analyzeAndNormalizeMono(resampled, 16000);
    if (isSilence) {
      return { isSilence: true, base64: '', mimeType: 'audio/wav' };
    }

    const wavBytes = encodePcm16Wav(normalized, 16000);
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
  if (/[\u0900-\u097F]/.test(text)) {
    const devanagariCodes = new Set([
      'hi',
      'mr',
      'sa',
      'kok',
      'ks',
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
