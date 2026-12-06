import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Send,
  X,
  Loader2,
  Mic,
  MicOff,
  Search,
  Volume2,
  VolumeX,
  ArrowRight,
  Sparkles,
  Landmark,
  Sprout,
  Compass,
  Trash2,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { TranslatedText, useDynamicTranslation } from '../context/DynamicTranslationContext';
import { getNormalizedLang, tEnum } from '../translations/i18n';
import {
  getLanguageMeta,
  hasTargetRegionalScript,
  hasUnwantedEnglishInRegionalText,
  hasWrongIndianScript,
  localizePmKisanInText,
  NON_ENGLISH_SCRIPT_RE,
  type SupportedPortalLang,
} from '../translations/languages';
import {
  clearChatHistory,
  fetchChatHistory,
  refineVoiceTranscript,
  searchWebsite,
  sendChatMessage,
  transcribeVoiceAudio,
  translateBatchTexts,
} from '../services/api';
import type { ChatMessageItem, WebsiteSearchResults } from '../types';
import { AgricultureImage } from './AgricultureImage';
import { ChatbotIcon } from './ChatbotIcon';
import {
  cleanTextForSpeech,
  detectSpeechLocaleForText,
  prepareAudioForGroq,
} from '../utils/audioProcessing';
import {
  applyDeterministicAgriCorrections,
  isSilenceOrHallucinationTranscript,
  scoreAgriTranscriptCandidate,
} from '../utils/speechCorrection';

interface BrowserSpeechRecognitionAlternative {
  transcript: string;
}

interface BrowserSpeechRecognitionResult {
  isFinal: boolean;
  length: number;
  [altIndex: number]: BrowserSpeechRecognitionAlternative;
}

interface BrowserSpeechRecognitionEvent {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: BrowserSpeechRecognitionResult;
  };
}

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives?: number;
  onresult: ((ev: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function getOrCreateSessionKey(): string {
  const existing = sessionStorage.getItem('farmer_chat_session_key');
  if (existing) return existing;
  const created = `guest_${Math.random().toString(36).slice(2, 11)}`;
  sessionStorage.setItem('farmer_chat_session_key', created);
  return created;
}

function getSpeechLocale(lang: string): string {
  return getLanguageMeta(lang).speechLocale;
}

const KNOWN_ACRONYM_RE = /^(PMFBY|KCC|PM-?KUSUM|PMKSY|e-?NAM|APMC|KVK|PKVY|NFSM|NMSA|RKVY|SMAM|SHC)$/i;

function messageNeedsTranslation(text: string, targetLang: SupportedPortalLang): boolean {
  const clean = text.trim();
  if (!clean || /^[\d\s.,:%/°+-]+$/.test(clean)) return false;
  if (targetLang === 'en') {
    return NON_ENGLISH_SCRIPT_RE.test(clean);
  }
  if (hasWrongIndianScript(clean, targetLang)) {
    return true;
  }
  if (!hasTargetRegionalScript(clean, targetLang)) {
    return /[A-Za-z]{2,}/.test(clean) && !KNOWN_ACRONYM_RE.test(clean);
  }
  return hasUnwantedEnglishInRegionalText(clean, targetLang);
}

function resolveVoiceErrorFeedback(
  err: unknown,
  fallbackKey: string
): { key?: string; raw?: string } {
  if (!(err instanceof Error) || !err.message.trim()) {
    return { key: fallbackKey };
  }
  const msg = err.message.toLowerCase();
  if (msg.includes('empty') || msg.includes('too short') || msg.includes('no speech')) {
    return { key: 'chatbot.noSpeechCaught' };
  }
  if (msg.includes('unable to transcribe') || msg.includes('failed to transcribe') || msg.includes('unavailable')) {
    return { key: 'chatbot.transcribeFailed' };
  }
  return { raw: err.message };
}

export const ChatbotWidget: React.FC<{ embedded?: boolean }> = ({ embedded = false }) => {
  const { t, i18n } = useTranslation();
  const { tr } = useDynamicTranslation();
  const currentLang = getNormalizedLang(i18n.language);
  const { token } = useAuth();
  const navigate = useNavigate();

  const [open, setOpen] = useState(embedded);
  const [mode, setMode] = useState<'chat' | 'search'>('chat');

  // Chat state
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [clearingChat, setClearingChat] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sessionKey] = useState(getOrCreateSessionKey);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<WebsiteSearchResults | null>(null);
  const [searching, setSearching] = useState(false);

  // Voice Input & Speech Synthesis state
  const [listeningTarget, setListeningTarget] = useState<'chat' | 'search' | null>(null);
  const [transcribing, setTranscribing] = useState(false);
  const [voiceFeedback, setVoiceFeedback] = useState<{ key?: string; raw?: string } | null>(null);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [speakingIdx, setSpeakingIdx] = useState<number | null>(null);

  // Auto-translated chat message cache (keeps preserved history synced when website language switches)
  const [msgTranslations, setMsgTranslations] = useState<
    Record<number, Record<string, { content: string; links: Record<string, string> }>>
  >({});
  const [showTranslatedMsg, setShowTranslatedMsg] = useState<Record<string, boolean>>({});

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaChunksRef = useRef<Blob[]>([]);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const vadTimerRef = useRef<number | null>(null);
  const vadCtxRef = useRef<AudioContext | null>(null);
  const startingMicRef = useRef(false);
  const abortedDuringStartRef = useRef(false);
  const vadActiveRef = useRef(false);
  const vadSpeechFramesRef = useRef(0);
  const recordingStartedAtRef = useRef(0);
  const isMountedRef = useRef(true);
  const messagesCountRef = useRef(0);
  const lastLoadedAuthKeyRef = useRef<string | null>(null);
  const msgTranslationsRef = useRef(msgTranslations);
  msgTranslationsRef.current = msgTranslations;

  useEffect(() => {
    messagesCountRef.current = messages.length;
  }, [messages.length]);

  useEffect(() => {
    if (!open) return;
    const authScope = `${sessionKey}:${token || 'guest'}`;
    let active = true;
    fetchChatHistory(sessionKey, token)
      .then((hist) => {
        if (!active || !isMountedRef.current) return;
        const authChanged = lastLoadedAuthKeyRef.current !== authScope;
        lastLoadedAuthKeyRef.current = authScope;
        if (hist.length > 0 && (authChanged || messagesCountRef.current === 0)) {
          setMessages(hist);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [open, sessionKey, token]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, sending]);

  // Reset transient voice/TTS/error state immediately whenever website language changes
  useEffect(() => {
    setVoiceFeedback(null);
    setError(null);
    setSpeakingIdx(null);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, [currentLang]);

  // Auto-dismiss transient non-active voice warnings (such as noSpeechCaught or micDenied)
  useEffect(() => {
    if (!voiceFeedback || listeningTarget || transcribing) return;
    const timer = window.setTimeout(() => {
      if (isMountedRef.current) {
        setVoiceFeedback(null);
      }
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [voiceFeedback, listeningTarget, transcribing]);

  // Auto-translate preserved conversation history into the active website language
  useEffect(() => {
    if (messages.length === 0) return;

    let cancelled = false;
    const missingSet = new Set<string>();
    const syncEntries: Record<
      number,
      { content: string; links: Record<string, string> }
    > = {};
    const showUpdates: Record<string, boolean> = {};

    messages.forEach((msg, idx) => {
      const toggleKey = `${idx}:${currentLang}`;
      const cached = msgTranslationsRef.current[idx]?.[currentLang];

      const needsContent = messageNeedsTranslation(msg.content, currentLang);
      const linkLabels = (msg.links || []).map((l) => l.label);
      const needsLinks = linkLabels.some((lbl) => messageNeedsTranslation(lbl, currentLang));

      if (!needsContent && !needsLinks) {
        showUpdates[toggleKey] = false;
        return;
      }

      if (cached) {
        showUpdates[toggleKey] = true;
        return;
      }

      // Check synchronous dynamic dictionary cache first
      let contentVal = msg.content;
      let missingHere = false;
      if (needsContent) {
        const hit = tr(msg.content);
        if (hit !== msg.content && !hasWrongIndianScript(hit, currentLang)) {
          contentVal = localizePmKisanInText(hit, currentLang);
        } else {
          missingSet.add(msg.content);
          missingHere = true;
        }
      }

      const linksObj: Record<string, string> = {};
      for (const lbl of linkLabels) {
        if (!messageNeedsTranslation(lbl, currentLang)) {
          linksObj[lbl] = localizePmKisanInText(lbl, currentLang);
        } else {
          const hit = tr(lbl);
          if (hit !== lbl && !hasWrongIndianScript(hit, currentLang)) {
            linksObj[lbl] = localizePmKisanInText(hit, currentLang);
          } else {
            linksObj[lbl] = lbl;
            missingSet.add(lbl);
            missingHere = true;
          }
        }
      }

      if (!missingHere) {
        syncEntries[idx] = { content: contentVal, links: linksObj };
        showUpdates[toggleKey] = true;
      }
    });

    if (Object.keys(syncEntries).length > 0) {
      setMsgTranslations((prev) => {
        const next = { ...prev };
        for (const [idxStr, entry] of Object.entries(syncEntries)) {
          const idx = Number(idxStr);
          next[idx] = { ...(next[idx] || {}), [currentLang]: entry };
        }
        return next;
      });
    }
    if (Object.keys(showUpdates).length > 0) {
      setShowTranslatedMsg((prev) => ({ ...prev, ...showUpdates }));
    }

    if (missingSet.size === 0) return;

    translateBatchTexts(currentLang, Array.from(missingSet))
      .then((resMap) => {
        if (cancelled || !isMountedRef.current) return;
        const asyncEntries: Record<
          number,
          { content: string; links: Record<string, string> }
        > = {};
        const asyncShowUpdates: Record<string, boolean> = {};

        messages.forEach((msg, idx) => {
          const toggleKey = `${idx}:${currentLang}`;
          const needsContent = messageNeedsTranslation(msg.content, currentLang);
          const linkLabels = (msg.links || []).map((l) => l.label);
          const needsLinks = linkLabels.some((lbl) => messageNeedsTranslation(lbl, currentLang));
          if (!needsContent && !needsLinks) return;

          const rawContent = needsContent ? resMap[msg.content] || msg.content : msg.content;
          const translatedContent = localizePmKisanInText(
            !hasWrongIndianScript(rawContent, currentLang) ? rawContent : msg.content,
            currentLang
          );
          const linkMap: Record<string, string> = {};
          for (const lbl of linkLabels) {
            const rawLbl = messageNeedsTranslation(lbl, currentLang) ? resMap[lbl] || lbl : lbl;
            linkMap[lbl] = localizePmKisanInText(
              !hasWrongIndianScript(rawLbl, currentLang) ? rawLbl : lbl,
              currentLang
            );
          }
          asyncEntries[idx] = { content: translatedContent, links: linkMap };
          asyncShowUpdates[toggleKey] = true;
        });

        if (Object.keys(asyncEntries).length > 0) {
          setMsgTranslations((prev) => {
            const next = { ...prev };
            for (const [idxStr, entry] of Object.entries(asyncEntries)) {
              const idx = Number(idxStr);
              next[idx] = { ...(next[idx] || {}), [currentLang]: entry };
            }
            return next;
          });
        }
        if (Object.keys(asyncShowUpdates).length > 0) {
          setShowTranslatedMsg((prev) => ({ ...prev, ...asyncShowUpdates }));
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [currentLang, messages, tr]);

  // Run website search with debounce when in Search mode
  useEffect(() => {
    if (!open || mode !== 'search') return;
    let active = true;
    const timer = setTimeout(() => {
      setSearching(true);
      searchWebsite(searchQuery, currentLang)
        .then((res) => {
          if (active) setSearchResults(res);
        })
        .catch(() => {})
        .finally(() => {
          if (active) setSearching(false);
        });
    }, 200);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [open, mode, searchQuery, currentLang]);

  // Clean up speech/recording on unmount
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      try {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
          mediaRecorderRef.current.stop();
        }
      } catch {
        // ignore
      }
      mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
      if (vadTimerRef.current !== null) {
        window.clearInterval(vadTimerRef.current);
        vadTimerRef.current = null;
      }
      if (vadCtxRef.current) {
        void vadCtxRef.current.close().catch(() => {});
        vadCtxRef.current = null;
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const speakText = useCallback(
    (text: string, idx: number | null = null) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();

      if (idx !== null && speakingIdx === idx) {
        setSpeakingIdx(null);
        return;
      }

      const clean = cleanTextForSpeech(text);
      if (!clean) return;

      const targetLocale = detectSpeechLocaleForText(clean, currentLang);
      const utterance = new SpeechSynthesisUtterance(clean);
      utterance.lang = targetLocale;
      utterance.rate = 1;

      const voices = window.speechSynthesis.getVoices();
      if (voices.length > 0) {
        const langPrefix = targetLocale.split('-')[0].toLowerCase();
        const matchedVoice =
          voices.find((v) => v.lang.toLowerCase() === targetLocale.toLowerCase()) ||
          voices.find((v) => v.lang.toLowerCase().startsWith(`${langPrefix}-`)) ||
          voices.find((v) => v.lang.toLowerCase() === langPrefix);
        if (matchedVoice) {
          utterance.voice = matchedVoice;
        }
      }

      utterance.onend = () => {
        if (isMountedRef.current) setSpeakingIdx(null);
      };
      utterance.onerror = () => {
        if (isMountedRef.current) setSpeakingIdx(null);
      };
      setSpeakingIdx(idx);
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
      window.speechSynthesis.speak(utterance);
    },
    [currentLang, speakingIdx]
  );

  const submitChatText = useCallback(
    async (textToSend: string, options?: { fromVoice?: boolean }) => {
      const trimmed = textToSend.trim();
      if (!trimmed || sending) return;

      setMode('chat');
      setError(null);
      const userMsgIdx = messagesCountRef.current;
      setMessages((prev) => [...prev, { role: 'user', content: trimmed }]);
      setInput('');
      setSending(true);

      try {
        const result = await sendChatMessage(
          { message: trimmed, language: currentLang, sessionKey },
          token
        );
        if (!isMountedRef.current) return;

        const assistantMsgIdx = userMsgIdx + 1;
        setMessages((prev) => [
          ...prev,
          { role: 'assistant' as const, content: result.reply, links: result.links },
        ]);

        if (autoSpeak || options?.fromVoice) {
          speakText(result.reply, assistantMsgIdx);
        }
      } catch (err) {
        if (isMountedRef.current) {
          const msg = err instanceof Error ? err.message : '';
          setError(
            !msg || /unable to reach|failed to get response|temporarily unavailable/i.test(msg)
              ? t('chatbot.reachError')
              : msg
          );
        }
      } finally {
        if (isMountedRef.current) {
          setSending(false);
        }
      }
    },
    [sending, currentLang, sessionKey, token, autoSpeak, speakText, t]
  );

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitChatText(input);
  };

  const cleanupVad = useCallback(() => {
    if (vadTimerRef.current !== null) {
      window.clearInterval(vadTimerRef.current);
      vadTimerRef.current = null;
    }
    if (vadCtxRef.current) {
      void vadCtxRef.current.close().catch(() => {});
      vadCtxRef.current = null;
    }
  }, []);

  const stopVoiceCapture = useCallback(() => {
    if (startingMicRef.current) {
      abortedDuringStartRef.current = true;
    }
    cleanupVad();
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    recognitionRef.current = null;

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    setListeningTarget(null);
  }, [cleanupVad]);

  const startAudioRecording = async (target: 'chat' | 'search') => {
    if (startingMicRef.current) return;
    if (
      typeof navigator.mediaDevices?.getUserMedia !== 'function' ||
      typeof MediaRecorder === 'undefined'
    ) {
      setVoiceFeedback({ key: 'chatbot.micUnsupported' });
      return;
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setSpeakingIdx(null);
    }

    startingMicRef.current = true;
    abortedDuringStartRef.current = false;
    vadActiveRef.current = false;
    vadSpeechFramesRef.current = 0;

    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            channelCount: 1,
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      }

      if (!isMountedRef.current || abortedDuringStartRef.current) {
        stream.getTracks().forEach((trItem) => trItem.stop());
        return;
      }
      mediaStreamRef.current = stream;
      mediaChunksRef.current = [];

      const preferredTypes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/ogg;codecs=opus',
        'audio/mp4',
      ];
      const supportedType =
        typeof MediaRecorder.isTypeSupported === 'function'
          ? preferredTypes.find((mt) => MediaRecorder.isTypeSupported(mt))
          : undefined;
      const recorder = supportedType
        ? new MediaRecorder(stream, { mimeType: supportedType })
        : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) mediaChunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        cleanupVad();
        stream.getTracks().forEach((trItem) => trItem.stop());
        mediaStreamRef.current = null;
        mediaRecorderRef.current = null;

        if (!isMountedRef.current) {
          mediaChunksRef.current = [];
          return;
        }

        setListeningTarget(null);

        const resolvedMimeType = recorder.mimeType || supportedType || 'audio/webm';
        const audioBlob = new Blob(mediaChunksRef.current, { type: resolvedMimeType });
        mediaChunksRef.current = [];

        const durationMs = Date.now() - recordingStartedAtRef.current;
        const hadNoVadSpeech = vadActiveRef.current && vadSpeechFramesRef.current < 2;

        if (audioBlob.size < 400 || durationMs < 320 || hadNoVadSpeech) {
          setVoiceFeedback({ key: 'chatbot.noSpeechCaught' });
          return;
        }

        setTranscribing(true);
        setVoiceFeedback({ key: 'chatbot.transcribingVoice' });
        try {
          const prepared = await prepareAudioForGroq(audioBlob, resolvedMimeType);
          if (!isMountedRef.current) return;

          if (prepared.isSilence || !prepared.base64) {
            setVoiceFeedback({ key: 'chatbot.noSpeechCaught' });
            return;
          }

          const rawRecognized = await transcribeVoiceAudio(
            {
              audioBase64: prepared.base64,
              mimeType: prepared.mimeType,
              language: currentLang,
            },
            token
          );

          if (!isMountedRef.current) return;

          if (isSilenceOrHallucinationTranscript(rawRecognized)) {
            setVoiceFeedback({ key: 'chatbot.noSpeechCaught' });
            return;
          }

          const transcript = applyDeterministicAgriCorrections(rawRecognized.trim(), currentLang);

          if (transcript && !isSilenceOrHallucinationTranscript(transcript)) {
            setVoiceFeedback(null);
            if (target === 'search') {
              setSearchQuery(transcript);
            } else {
              await submitChatText(transcript, { fromVoice: true });
            }
          } else {
            setVoiceFeedback({ key: 'chatbot.noSpeechCaught' });
          }
        } catch (err) {
          if (isMountedRef.current) {
            setVoiceFeedback(resolveVoiceErrorFeedback(err, 'chatbot.transcribeFailed'));
          }
        } finally {
          if (isMountedRef.current) {
            setTranscribing(false);
          }
        }
      };

      recordingStartedAtRef.current = Date.now();
      recorder.start();
      setListeningTarget(target);
      setVoiceFeedback({ key: 'chatbot.recordingVoice' });

      // Patient voice-activity auto-stop: captures softer Indian English & regional speech
      // while allowing natural mid-sentence pauses (~2.2s) and ignoring pure ambient silence.
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        try {
          const vadCtx = new AudioCtx();
          vadCtxRef.current = vadCtx;
          if (vadCtx.state === 'suspended') {
            await vadCtx.resume().catch(() => {});
          }
          if (
            !isMountedRef.current ||
            abortedDuringStartRef.current ||
            mediaRecorderRef.current !== recorder ||
            recorder.state !== 'recording'
          ) {
            if (vadCtxRef.current === vadCtx) vadCtxRef.current = null;
            void vadCtx.close().catch(() => {});
            return;
          }
          const source = vadCtx.createMediaStreamSource(stream);
          const analyser = vadCtx.createAnalyser();
          analyser.fftSize = 2048;
          source.connect(analyser);
          const timeData = new Float32Array(analyser.fftSize);
          const startedAt = Date.now();
          let speechFrames = 0;
          let lastSpeechAt = 0;
          vadActiveRef.current = true;

          vadTimerRef.current = window.setInterval(() => {
            if (!mediaRecorderRef.current || mediaRecorderRef.current.state !== 'recording') {
              cleanupVad();
              return;
            }
            analyser.getFloatTimeDomainData(timeData);
            let peak = 0;
            let sumSq = 0;
            for (let i = 0; i < timeData.length; i++) {
              const abs = Math.abs(timeData[i]);
              if (abs > peak) peak = abs;
              sumSq += timeData[i] * timeData[i];
            }
            const rms = Math.sqrt(sumSq / timeData.length);
            const now = Date.now();
            if ((peak > 0.02 && rms > 0.0042) || rms > 0.006) {
              speechFrames += 1;
              vadSpeechFramesRef.current = speechFrames;
              lastSpeechAt = now;
            }
            if (speechFrames >= 3 && lastSpeechAt > 0 && now - lastSpeechAt >= 2200) {
              stopVoiceCapture();
            } else if (speechFrames < 2 && now - startedAt >= 10000) {
              stopVoiceCapture();
            }
          }, 60);
        } catch {
          vadActiveRef.current = false;
          cleanupVad();
        }
      }
    } catch {
      cleanupVad();
      setVoiceFeedback({ key: 'chatbot.micDenied' });
      setListeningTarget(null);
    } finally {
      startingMicRef.current = false;
    }
  };

  const toggleVoiceInput = (target: 'chat' | 'search') => {
    setVoiceFeedback(null);
    setError(null);

    if (listeningTarget || startingMicRef.current) {
      stopVoiceCapture();
      return;
    }

    if (
      typeof navigator.mediaDevices?.getUserMedia === 'function' &&
      typeof MediaRecorder !== 'undefined'
    ) {
      void startAudioRecording(target);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition;
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setVoiceFeedback({ key: 'chatbot.micUnsupported' });
      return;
    }

    const startBrowserRecognition = (speechLocale: string, allowFallbackRetry: boolean) => {
      try {
        const recognition = new SpeechRec();
        recognition.lang = speechLocale;
        recognition.interimResults = true;
        recognition.continuous = false;
        recognition.maxAlternatives = 3;

        let latestTranscript = '';
        let hadError = false;

        recognition.onresult = (event) => {
          const parts: string[] = [];
          for (let i = 0; i < event.results.length; i++) {
            const result = event.results[i];
            const altCount = result.length || 1;
            let bestText = result[0]?.transcript || '';
            let bestScore = scoreAgriTranscriptCandidate(bestText, currentLang);
            for (let a = 1; a < altCount; a++) {
              const candidate = result[a]?.transcript || '';
              const candidateScore = scoreAgriTranscriptCandidate(candidate, currentLang);
              if (candidateScore > bestScore) {
                bestScore = candidateScore;
                bestText = candidate;
              }
            }
            parts.push(bestText);
          }
          const combined = parts.join(' ').trim();
          if (isSilenceOrHallucinationTranscript(combined)) {
            latestTranscript = '';
            return;
          }
          latestTranscript = applyDeterministicAgriCorrections(combined, currentLang);
          if (target === 'search') {
            setSearchQuery(latestTranscript);
          } else {
            setInput(latestTranscript);
          }
        };

        recognition.onerror = (ev) => {
          recognitionRef.current = null;
          if (ev.error === 'language-not-supported' && allowFallbackRetry) {
            const devanagariCodes = new Set(['sa', 'kok', 'ks', 'brx', 'doi', 'sat', 'mai']);
            const fallbackLocale = devanagariCodes.has(currentLang)
              ? 'hi-IN'
              : currentLang === 'as' || currentLang === 'mni'
              ? 'bn-IN'
              : 'en-IN';
            if (fallbackLocale !== speechLocale) {
              startBrowserRecognition(fallbackLocale, false);
              return;
            }
          }
          hadError = true;
          setListeningTarget(null);
          if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
            setVoiceFeedback({ key: 'chatbot.micBlocked' });
          } else if (ev.error === 'no-speech' || ev.error === 'audio-capture') {
            setVoiceFeedback({ key: 'chatbot.noSpeechCaught' });
          } else {
            setVoiceFeedback({ key: 'chatbot.listeningStopped' });
          }
        };

        recognition.onend = () => {
          recognitionRef.current = null;
          setListeningTarget(null);
          const rawCaptured = latestTranscript.trim();
          if (!rawCaptured || isSilenceOrHallucinationTranscript(rawCaptured)) {
            if (!hadError) {
              setVoiceFeedback({ key: 'chatbot.noSpeechCaught' });
            }
            return;
          }
          setVoiceFeedback(null);
          void (async () => {
            const refined = applyDeterministicAgriCorrections(
              await refineVoiceTranscript(
                { transcript: rawCaptured, language: currentLang },
                token
              ).catch(() => rawCaptured),
              currentLang
            );
            if (!isMountedRef.current) return;
            if (!refined || isSilenceOrHallucinationTranscript(refined)) {
              setVoiceFeedback({ key: 'chatbot.noSpeechCaught' });
              return;
            }
            if (target === 'search') {
              setSearchQuery(refined);
            } else {
              await submitChatText(refined, { fromVoice: true });
            }
          })();
        };

        recognitionRef.current = recognition;
        setListeningTarget(target);
        setVoiceFeedback({ key: 'chatbot.listeningNow' });
        recognition.start();
      } catch {
        setVoiceFeedback({ key: 'chatbot.micUnsupported' });
      }
    };

    startBrowserRecognition(getSpeechLocale(currentLang), true);
  };

  useEffect(() => {
    if (!confirmClearOpen) return;
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape' && !clearingChat) {
        setConfirmClearOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmClearOpen, clearingChat]);

  const handleConfirmClearChat = async () => {
    if (clearingChat) return;
    setClearingChat(true);
    setError(null);
    stopVoiceCapture();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setSpeakingIdx(null);
    }
    try {
      await clearChatHistory(sessionKey, token);
      if (!isMountedRef.current) return;
      setMessages([]);
      setMsgTranslations({});
      setShowTranslatedMsg({});
      setInput('');
      setVoiceFeedback(null);
      setConfirmClearOpen(false);
    } catch {
      if (isMountedRef.current) {
        setError(t('chatbot.reachError'));
        setConfirmClearOpen(false);
      }
    } finally {
      if (isMountedRef.current) {
        setClearingChat(false);
      }
    }
  };

  const navigateToPath = (path: string) => {
    navigate(path);
    if (!embedded) setOpen(false);
  };

  const rawQuickPrompts = t('chatbot.quickPrompts', { returnObjects: true });
  const quickPrompts = Array.isArray(rawQuickPrompts)
    ? rawQuickPrompts
        .filter((q): q is string => typeof q === 'string' && q.trim().length > 0)
        .map((q) => localizePmKisanInText(q, currentLang))
    : [];

  const chatBody = (
    <div
      className={`relative flex flex-col bg-white border border-[#E5E7EB] overflow-hidden ${
        embedded
          ? 'rounded-xl h-[min(600px,calc(100dvh-10rem))] min-h-[420px] w-full'
          : 'rounded-xl shadow-2xl w-[min(94vw,430px)] h-[min(560px,calc(100dvh-5.5rem))]'
      }`}
    >
      {/* Header with Chatbot Icon, Clear Chat & Voice Reply Toggle */}
      <div className="bg-[#17613A] text-white px-4 py-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-10 h-10 rounded-full bg-white p-1 shrink-0 flex items-center justify-center shadow-sm">
            <ChatbotIcon className="w-8 h-8 text-[#17613A]" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-bold truncate">{t('chatbot.assistantTitle')}</h3>
            <p className="text-[11px] text-white/80 truncate">
              {t('chatbot.assistantSubtitle')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {mode === 'chat' && (
            <button
              type="button"
              onClick={() => setConfirmClearOpen(true)}
              disabled={messages.length === 0 || sending || clearingChat}
              title={t('chatbot.clearChatBtn')}
              aria-label={t('chatbot.clearChatBtn')}
              className="px-2 py-1 rounded-lg hover:bg-[#207747] text-white/95 disabled:opacity-45 disabled:hover:bg-transparent disabled:cursor-not-allowed text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{t('chatbot.clearChatBtn')}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              const next = !autoSpeak;
              setAutoSpeak(next);
              if (!next && typeof window !== 'undefined' && 'speechSynthesis' in window) {
                window.speechSynthesis.cancel();
                setSpeakingIdx(null);
              }
            }}
            title={autoSpeak ? t('chatbot.muteTitle') : t('chatbot.speakTitle')}
            aria-label={autoSpeak ? t('chatbot.muteAria') : t('chatbot.enableVoiceAria')}
            className={`p-1.5 rounded-lg transition-colors ${
              autoSpeak ? 'bg-[#F47721] text-white' : 'hover:bg-[#207747] text-white/90'
            }`}
          >
            {autoSpeak ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          {!embedded && (
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={t('chatbot.closeAria')}
              className="p-1.5 rounded-lg hover:bg-[#207747] text-white"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Mode Switcher Tabs: AI Voice Chat vs Search Website */}
      <div className="bg-[#F5F8F5] border-b border-[#E5E7EB] px-3 py-2 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setMode('chat')}
          className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-colors ${
            mode === 'chat'
              ? 'bg-[#17613A] text-white'
              : 'bg-white text-[#303030] border border-[#E5E7EB] hover:border-[#17613A]'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{t('chatbot.tabChat')}</span>
        </button>
        <button
          type="button"
          onClick={() => setMode('search')}
          className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-colors ${
            mode === 'search'
              ? 'bg-[#F47721] text-white'
              : 'bg-white text-[#303030] border border-[#E5E7EB] hover:border-[#F47721]'
          }`}
        >
          <Search className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{t('chatbot.tabSearch')}</span>
        </button>
      </div>

      {/* Voice Status Banner */}
      {(voiceFeedback || transcribing) && (
        <div className="bg-amber-50 border-b border-amber-200 px-3.5 py-2 text-xs font-medium text-amber-900 flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            {(listeningTarget || transcribing) && (
              <span className="w-2 h-2 rounded-full bg-[#F47721] animate-ping shrink-0" />
            )}
            <span>
              {voiceFeedback
                ? voiceFeedback.key
                  ? t(voiceFeedback.key)
                  : voiceFeedback.raw
                  ? <TranslatedText text={voiceFeedback.raw} />
                  : null
                : null}
            </span>
          </span>
          {listeningTarget && (
            <button
              type="button"
              onClick={stopVoiceCapture}
              className="px-2 py-0.5 text-[11px] font-bold bg-white border border-amber-300 rounded text-amber-900"
            >
              {t('chatbot.stopBtn')}
            </button>
          )}
        </div>
      )}

      {/* MODE 1: AI & VOICE CHAT */}
      {mode === 'chat' ? (
        <>
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-[#F5F8F5]">
            {messages.length === 0 && (
              <div className="bg-white border border-[#E5E7EB] rounded-lg p-4 text-sm text-[#303030]">
                <div className="flex items-center gap-2.5">
                  <ChatbotIcon className="w-8 h-8 shrink-0 text-[#17613A]" />
                  <div>
                    <p className="font-bold text-[#17613A]">
                      {t('chatbot.welcomeTitle')}
                    </p>
                    <p className="text-[11px] text-[#303030]/75">
                      {t('chatbot.welcomeVoiceHint')}
                    </p>
                  </div>
                </div>
                <p className="mt-2.5 text-xs text-[#303030]/85 leading-relaxed">
                  {t('chatbot.welcomeDesc')}
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {quickPrompts.map((qp, qpIdx) => (
                    <button
                      key={`${qpIdx}-${qp}`}
                      type="button"
                      onClick={() => void submitChatText(qp)}
                      className="text-start text-xs px-2.5 py-1.5 bg-[#F5F8F5] hover:bg-[#17613A] hover:text-white border border-[#E5E7EB] rounded-lg transition-colors"
                    >
                      {qp}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg, i) => {
              const toggleKey = `${i}:${currentLang}`;
              const translatedEntry = showTranslatedMsg[toggleKey]
                ? msgTranslations[i]?.[currentLang]
                : undefined;
              const displayedContent = localizePmKisanInText(
                translatedEntry ? translatedEntry.content : msg.content,
                currentLang
              );

              return (
                <div
                  key={i}
                  className={`flex items-start gap-2 ${
                    msg.role === 'user' ? 'justify-end' : 'justify-start'
                  }`}
                >
                  {msg.role === 'assistant' && (
                    <div className="w-7 h-7 rounded-full bg-white border border-[#E5E7EB] p-0.5 shrink-0 mt-0.5 flex items-center justify-center">
                      <ChatbotIcon className="w-6 h-6 text-[#17613A]" />
                    </div>
                  )}

                  <div
                    className={`max-w-[82%] rounded-lg px-3.5 py-2.5 text-sm leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-[#17613A] text-white'
                        : 'bg-white border border-[#E5E7EB] text-[#303030]'
                    }`}
                  >
                    <div className="whitespace-pre-wrap">{displayedContent}</div>

                    {msg.role === 'assistant' && (
                      <div className="mt-2 pt-2 border-t border-[#E5E7EB]/80 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => speakText(displayedContent, i)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#17613A] hover:text-[#F47721]"
                        >
                          {speakingIdx === i ? (
                            <>
                              <VolumeX className="w-3.5 h-3.5" />
                              <span>{t('chatbot.stopAudio')}</span>
                            </>
                          ) : (
                            <>
                              <Volume2 className="w-3.5 h-3.5" />
                              <span>{t('chatbot.listen')}</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}

                    {msg.role === 'assistant' && msg.links && msg.links.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {msg.links.map((lnk, linkIdx) => {
                          const displayedLabel = localizePmKisanInText(
                            translatedEntry?.links[lnk.label] || tr(lnk.label),
                            currentLang
                          );
                          return (
                            <button
                              key={`${lnk.path}-${linkIdx}`}
                              type="button"
                              onClick={() => navigateToPath(lnk.path)}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 bg-[#F5F8F5] hover:bg-[#17613A] text-[#17613A] hover:text-white border border-[#17613A]/25 rounded-lg transition-colors"
                            >
                              <span>{displayedLabel}</span>
                              <ArrowRight className="w-3 h-3 shrink-0" />
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {sending && (
              <div className="flex items-start gap-2 justify-start">
                <div className="w-7 h-7 rounded-full bg-white border border-[#E5E7EB] p-0.5 shrink-0 flex items-center justify-center">
                  <ChatbotIcon className="w-6 h-6 text-[#17613A]" />
                </div>
                <div className="bg-white border border-[#E5E7EB] rounded-lg px-3.5 py-2.5 text-sm text-[#17613A] inline-flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{t('chatbot.thinking')}</span>
                </div>
              </div>
            )}

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg p-2.5">
                <TranslatedText text={error} />
              </div>
            )}
          </div>

          {/* Chat + Voice Mic Input */}
          <form
            onSubmit={handleSend}
            className="p-3 bg-white border-t border-[#E5E7EB] flex items-center gap-2"
          >
            <button
              type="button"
              onClick={() => toggleVoiceInput('chat')}
              disabled={sending || transcribing}
              aria-label={
                listeningTarget === 'chat' ? t('chatbot.stopVoiceAria') : t('chatbot.askVoiceAria')
              }
              title={t('chatbot.voiceTitle')}
              className={`p-2 rounded-lg border transition-colors shrink-0 ${
                listeningTarget === 'chat'
                  ? 'bg-red-600 text-white border-red-600 animate-pulse'
                  : 'bg-[#F5F8F5] hover:bg-[#E6EFE9] text-[#17613A] border-[#E5E7EB]'
              }`}
            >
              {listeningTarget === 'chat' ? (
                <MicOff className="w-4 h-4" />
              ) : (
                <Mic className="w-4 h-4" />
              )}
            </button>

            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t('chatbot.chatPlaceholder')}
              className="flex-1 min-w-0 px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg focus:outline-none focus:border-[#17613A]"
            />

            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label={t('chatbot.sendAria')}
              className="px-3.5 py-2 bg-[#F47721] hover:bg-[#d96312] disabled:opacity-50 text-white rounded-lg text-sm font-semibold inline-flex items-center gap-1.5 transition-colors shrink-0"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">{t('chatbot.sendBtn')}</span>
            </button>
          </form>
        </>
      ) : (
        /* MODE 2: INSTANT WEBSITE SEARCH + VOICE SEARCH */
        <div className="flex-1 flex flex-col min-h-0 bg-[#F5F8F5]">
          <div className="p-3 bg-white border-b border-[#E5E7EB]">
            <div className="flex items-center gap-2">
              <div className="relative flex-1 min-w-0">
                <Search
                  className="w-4 h-4 text-[#303030]/50 absolute start-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('chatbot.searchPlaceholder')}
                  className="w-full ps-9 pe-3 py-2 text-sm border border-[#E5E7EB] rounded-lg focus:outline-none focus:border-[#17613A]"
                />
              </div>

              <button
                type="button"
                onClick={() => toggleVoiceInput('search')}
                disabled={transcribing}
                aria-label={listeningTarget === 'search' ? t('chatbot.stopVoiceSearchAria') : t('chatbot.searchByVoiceAria')}
                title={t('chatbot.voiceSearchTitle')}
                className={`p-2 rounded-lg border transition-colors shrink-0 ${
                  listeningTarget === 'search'
                    ? 'bg-red-600 text-white border-red-600 animate-pulse'
                    : 'bg-[#F5F8F5] hover:bg-[#E6EFE9] text-[#F47721] border-[#E5E7EB]'
                }`}
              >
                {listeningTarget === 'search' ? (
                  <MicOff className="w-4 h-4" />
                ) : (
                  <Mic className="w-4 h-4" />
                )}
              </button>
            </div>
            {searchQuery.trim() && (
              <div className="mt-2 flex items-center justify-between gap-2">
                <span className="text-[11px] text-[#303030]/70">
                  {searching ? t('chatbot.searchingWebsite') : t('chatbot.instantResults')}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    void submitChatText(
                      t('chatbot.explainPrompt', { query: searchQuery.trim() })
                    )
                  }
                  className="text-[11px] font-bold text-[#17613A] hover:text-[#F47721] inline-flex items-center gap-1"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>{t('chatbot.askAiAbout', { query: searchQuery.trim() })}</span>
                </button>
              </div>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
            {searching && !searchResults ? (
              <div className="flex items-center justify-center py-8 text-xs text-[#17613A] gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{t('chatbot.searchingBrand')}</span>
              </div>
            ) : searchResults ? (
              <>
                {searchResults.pages.length === 0 &&
                  searchResults.schemes.length === 0 &&
                  searchResults.agriculture.length === 0 && (
                    <div className="bg-white border border-[#E5E7EB] rounded-lg p-5 text-center text-sm">
                      <p className="font-semibold text-[#17613A]">
                        {t('chatbot.noMatches', { query: searchResults.query })}
                      </p>
                      <button
                        type="button"
                        onClick={() => void submitChatText(searchResults.query)}
                        className="mt-3 px-4 py-2 bg-[#17613A] text-white text-xs font-semibold rounded-lg"
                      >
                        {t('chatbot.askAiInstead')}
                      </button>
                    </div>
                  )}

                {/* Website Pages & Tools */}
                {searchResults.pages.length > 0 && (
                  <div>
                    <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#F47721] mb-2 flex items-center gap-1.5">
                      <Compass className="w-3.5 h-3.5" />
                      <span>{t('chatbot.pagesAndTools')}</span>
                    </h4>
                    <div className="space-y-2">
                      {searchResults.pages.map((p) => (
                        <button
                          key={p.path}
                          type="button"
                          onClick={() => navigateToPath(p.path)}
                          className="w-full text-start bg-white hover:border-[#17613A] border border-[#E5E7EB] rounded-lg p-3 transition-colors flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-[#17613A] truncate">
                              <TranslatedText text={p.title} />
                            </div>
                            <div className="text-[11px] text-[#303030]/80 line-clamp-1 mt-0.5">
                              <TranslatedText text={p.description} />
                            </div>
                          </div>
                          <ArrowRight className="w-4 h-4 text-[#F47721] shrink-0" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Government Schemes */}
                {searchResults.schemes.length > 0 && (
                  <div>
                    <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#17613A] mb-2 flex items-center gap-1.5">
                      <Landmark className="w-3.5 h-3.5" />
                      <span>{t('chatbot.govSchemesCount', { count: searchResults.schemes.length })}</span>
                    </h4>
                    <div className="space-y-2">
                      {searchResults.schemes.map((s) => (
                        <div
                          key={s.id}
                          className="bg-white border border-[#E5E7EB] rounded-lg p-3 flex items-start justify-between gap-2"
                        >
                          <button
                            type="button"
                            onClick={() => navigateToPath(`/schemes/${s.slug}`)}
                            className="text-start min-w-0 flex-1"
                          >
                            <div className="text-[10px] font-bold text-[#207747] uppercase">
                              {tEnum(t, 'govLevels', s.governmentLevel)} · {tEnum(t, 'schemeCategories', s.category)}
                            </div>
                            <div className="text-xs font-bold text-[#17613A] hover:underline mt-0.5">
                              <TranslatedText text={s.name} />
                            </div>
                            <div className="text-[11px] text-[#303030]/80 line-clamp-2 mt-0.5">
                              <TranslatedText text={s.benefits} />
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void submitChatText(
                                t('chatbot.schemeDetailsPrompt', { name: tr(s.name) })
                              )
                            }
                            className="px-2 py-1 text-[10px] font-bold bg-[#F5F8F5] hover:bg-[#17613A] text-[#17613A] hover:text-white border border-[#E5E7EB] rounded shrink-0"
                          >
                            {t('chatbot.askAiShort')}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Agriculture Knowledge Items */}
                {searchResults.agriculture.length > 0 && (
                  <div>
                    <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#207747] mb-2 flex items-center gap-1.5">
                      <Sprout className="w-3.5 h-3.5" />
                      <span>{t('chatbot.agriKnowledgeCount', { count: searchResults.agriculture.length })}</span>
                    </h4>
                    <div className="space-y-2">
                      {searchResults.agriculture.map((a) => (
                        <div
                          key={a.id}
                          className="bg-white border border-[#E5E7EB] rounded-lg p-2.5 flex items-center gap-2.5"
                        >
                          <div className="w-11 h-11 rounded overflow-hidden border border-[#E5E7EB] shrink-0 bg-[#F5F8F5]">
                            <AgricultureImage
                              src={a.imageUrl}
                              section={a.section}
                              alt={a.title}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              navigateToPath(
                                a.section === 'technology' ? '/technologies' : `/agriculture/${a.section}`
                              )
                            }
                            className="text-start min-w-0 flex-1"
                          >
                            <div className="text-[10px] font-bold text-[#F47721] uppercase">
                              {a.section === 'technology'
                                ? t('nav.technologies')
                                : t(`agriculture.sections.${a.section}.label`, { defaultValue: a.section })}
                            </div>
                            <div className="text-xs font-bold text-[#17613A] hover:underline truncate">
                              <TranslatedText text={a.title} />
                            </div>
                            <div className="text-[11px] text-[#303030]/80 line-clamp-1">
                              <TranslatedText text={a.summary} />
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void submitChatText(
                                t('chatbot.agriDetailsPrompt', {
                                  title: tr(a.title),
                                  section: t(`agriculture.sections.${a.section}.label`, {
                                    defaultValue: a.section,
                                  }),
                                })
                              )
                            }
                            className="px-2 py-1 text-[10px] font-bold bg-[#F5F8F5] hover:bg-[#17613A] text-[#17613A] hover:text-white border border-[#E5E7EB] rounded shrink-0"
                          >
                            {t('chatbot.askAiShort')}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : null}
          </div>
        </div>
      )}

      {confirmClearOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="chatbot-clear-confirm-msg"
          onClick={() => {
            if (!clearingChat) setConfirmClearOpen(false);
          }}
          className="absolute inset-0 z-20 bg-black/40 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xs bg-white border border-[#E5E7EB] rounded-xl shadow-xl p-4"
          >
            <p
              id="chatbot-clear-confirm-msg"
              className="text-sm font-medium text-[#303030] leading-relaxed"
            >
              {t('chatbot.clearChatConfirm')}
            </p>
            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={clearingChat}
                onClick={() => setConfirmClearOpen(false)}
                className="px-3 py-1.5 text-xs font-semibold text-[#303030] bg-[#F5F8F5] hover:bg-[#E5E7EB]/60 border border-[#E5E7EB] rounded-lg transition-colors disabled:opacity-50"
              >
                {t('chatbot.cancelBtn')}
              </button>
              <button
                type="button"
                disabled={clearingChat}
                onClick={() => void handleConfirmClearChat()}
                className="px-3 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                {clearingChat && <Loader2 className="w-3 h-3 animate-spin" />}
                <span>{t('chatbot.clearChatBtn')}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  if (embedded) return chatBody;

  return (
    <div
      className={`fixed bottom-4 end-4 ${
        open ? 'z-[70]' : 'z-30'
      } max-w-[calc(100vw-2rem)]`}
    >
      {open ? (
        chatBody
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={t('chatbot.openAssistantAria')}
          className="group inline-flex items-center gap-2.5 ps-2 pe-4 py-2 bg-[#F47721] hover:bg-[#d96312] text-white font-bold text-sm rounded-full shadow-xl border-2 border-white/90 transition-all"
        >
          <span className="w-10 h-10 rounded-full bg-white flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
            <ChatbotIcon className="w-8 h-8 text-[#17613A]" />
          </span>
          <span className="flex flex-col items-start leading-tight text-start">
            <span>{t('chatbot.askBrandBtn')}</span>
            <span className="text-[10px] font-medium text-white/90 inline-flex items-center gap-1">
              <Mic className="w-2.5 h-2.5" aria-hidden="true" />
              <span>{t('chatbot.voiceAndSearchBadge')}</span>
            </span>
          </span>
        </button>
      )}
    </div>
  );
};
