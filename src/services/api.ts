import type {
  AgriPlaceItem,
  AgricultureItem,
  AssistantNavLink,
  ChatMessageItem,
  EligibilityResult,
  FarmerProfile,
  RecommendationItem,
  Scheme,
  SchemeNotificationItem,
  WeatherReport,
  WebsiteSearchResults,
} from '../types';
import {
  isValidDynamicTranslation,
  localizePortalTermsInText,
  normalizePortalLangCode,
  type SupportedPortalLang,
} from '../translations/languages';

function authHeaders(token?: string | null): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

const API_CACHE_TTL_MS = 5 * 60 * 1000;
const schemeListCache = new Map<string, { expiresAt: number; data: Scheme[] }>();
const schemeListPromiseCache = new Map<string, Promise<Scheme[]>>();
const schemeDetailCache = new Map<string, { expiresAt: number; data: Scheme }>();
const agriSectionCache = new Map<string, { expiresAt: number; data: AgricultureItem[] }>();
const agriSectionPromiseCache = new Map<string, Promise<AgricultureItem[]>>();

export function invalidateSchemeCache(): void {
  schemeListCache.clear();
  schemeListPromiseCache.clear();
  schemeDetailCache.clear();
}

export async function fetchSchemes(params?: {
  search?: string;
  level?: string;
  category?: string;
  state?: string;
  farmerCategory?: string;
  sort?: string;
  lang?: string;
}): Promise<Scheme[]> {
  const qs = new URLSearchParams();
  if (params?.search) qs.set('search', params.search);
  if (params?.level && params.level !== 'All') qs.set('level', params.level);
  if (params?.category && params.category !== 'All') qs.set('category', params.category);
  if (params?.state && params.state !== 'All') qs.set('state', params.state);
  if (params?.farmerCategory && params.farmerCategory !== 'All')
    qs.set('farmerCategory', params.farmerCategory);
  if (params?.sort) qs.set('sort', params.sort);
  if (params?.lang) qs.set('lang', params.lang);

  const hasSearch = Boolean(params?.search?.trim());
  const cacheKey = `${params?.level || 'All'}|${params?.category || 'All'}|${params?.state || 'All'}|${params?.farmerCategory || 'All'}|${params?.sort || 'popular'}`;

  if (!hasSearch) {
    const cached = schemeListCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data;
    }
    const inflight = schemeListPromiseCache.get(cacheKey);
    if (inflight) {
      return inflight;
    }
  }

  const reqPromise = (async () => {
    const res = await fetch(`/api/schemes?${qs.toString()}`);
    if (!res.ok) throw new Error('Failed to load government schemes');
    const data = await res.json();
    const rows = data.schemes as Scheme[];
    if (!hasSearch) {
      schemeListCache.set(cacheKey, {
        expiresAt: Date.now() + API_CACHE_TTL_MS,
        data: rows,
      });
    }
    return rows;
  })();

  if (!hasSearch) {
    schemeListPromiseCache.set(cacheKey, reqPromise);
    reqPromise.finally(() => schemeListPromiseCache.delete(cacheKey));
  }

  return reqPromise;
}

export async function fetchSchemeBySlugOrId(idOrSlug: string): Promise<Scheme> {
  const cached = schemeDetailCache.get(idOrSlug);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }
  const res = await fetch(`/api/schemes/${encodeURIComponent(idOrSlug)}`);
  if (!res.ok) throw new Error('Scheme not found');
  const data = await res.json();
  const scheme = data.scheme as Scheme;
  schemeDetailCache.set(idOrSlug, {
    expiresAt: Date.now() + API_CACHE_TTL_MS,
    data: scheme,
  });
  return scheme;
}

export async function recordSchemeView(schemeId: number, token: string): Promise<void> {
  await fetch(`/api/schemes/${schemeId}/view`, {
    method: 'POST',
    headers: authHeaders(token),
  }).catch(() => {});
}

export async function checkEligibility(
  payload: {
    schemeId?: number;
    language?: string;
    profileOverrides?: {
      state?: string;
      farmerCategory?: string;
      landHoldingAcres?: string;
      mainCrop?: string;
      farmingType?: string;
    };
  },
  token?: string | null
): Promise<EligibilityResult[]> {
  const res = await fetch('/api/eligibility/check', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error('Failed to evaluate eligibility');
  const data = await res.json();
  return data.results;
}

export async function fetchDashboard(
  token: string,
  lang?: string
): Promise<{
  profile: FarmerProfile | null;
  recentlyViewed: Scheme[];
  recommendations: RecommendationItem[];
}> {
  const qs = lang ? `?lang=${encodeURIComponent(lang)}` : '';
  const res = await fetch(`/api/dashboard${qs}`, {
    headers: authHeaders(token),
  });
  if (!res.ok) throw new Error('Failed to load dashboard');
  return res.json();
}

export async function updateFarmerProfile(
  profile: Partial<FarmerProfile> & { fullName: string; mobileNumber?: string },
  token: string
): Promise<{ profile: FarmerProfile; isNewProfile: boolean }> {
  const res = await fetch('/api/profile', {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify(profile),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to update profile');
  return {
    profile: data.profile,
    isNewProfile: data.status === 'created',
  };
}

export async function fetchAgricultureItems(section = 'all'): Promise<AgricultureItem[]> {
  const cached = agriSectionCache.get(section);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  if (section !== 'all') {
    const allCached = agriSectionCache.get('all');
    if (allCached && allCached.expiresAt > Date.now()) {
      const sliced = allCached.data.filter((item) => item.section === section);
      agriSectionCache.set(section, {
        expiresAt: allCached.expiresAt,
        data: sliced,
      });
      return sliced;
    }
  }

  const inflight = agriSectionPromiseCache.get(section);
  if (inflight) {
    return inflight;
  }

  const reqPromise = (async () => {
    const res = await fetch(`/api/agriculture?section=${encodeURIComponent(section)}`);
    if (!res.ok) throw new Error('Failed to load agriculture information');
    const data = await res.json();
    const rows = (data.items || []) as AgricultureItem[];
    agriSectionCache.set(section, {
      expiresAt: Date.now() + API_CACHE_TTL_MS,
      data: rows,
    });
    return rows;
  })();

  agriSectionPromiseCache.set(section, reqPromise);
  reqPromise.finally(() => agriSectionPromiseCache.delete(section));
  return reqPromise;
}

export async function fetchWeather(params: {
  location?: string;
  lat?: number;
  lng?: number;
  locationName?: string;
  lang?: string;
}): Promise<WeatherReport> {
  const qs = new URLSearchParams();
  if (params.lat !== undefined && params.lng !== undefined) {
    qs.set('lat', String(params.lat));
    qs.set('lng', String(params.lng));
    if (params.locationName?.trim()) {
      qs.set('locationName', params.locationName.trim());
    }
  } else if (params.location?.trim()) {
    qs.set('location', params.location.trim());
  }
  if (params.lang) {
    qs.set('lang', params.lang);
  }

  const { res, data } = await fetchJsonWithRetry<
    Partial<WeatherReport> & { error?: string }
  >(`/api/weather?${qs.toString()}`, { cache: 'no-store' }, 2);

  if (res.status === 429) {
    throw new Error(
      typeof data?.error === 'string'
        ? data.error
        : 'Weather service rate limit reached. Please try again in a moment.'
    );
  }

  if (!res.ok) {
    throw new Error(data?.error || 'Unable to load local weather forecast.');
  }

  if (
    !data ||
    typeof data !== 'object' ||
    !data.current ||
    typeof data.latitude !== 'number' ||
    typeof data.longitude !== 'number'
  ) {
    throw new Error(
      (typeof data?.error === 'string' && data.error) ||
        'Unable to load local weather forecast.'
    );
  }

  return {
    ...data,
    advisories: Array.isArray(data.advisories) ? data.advisories : [],
    hourly: Array.isArray(data.hourly) ? data.hourly : [],
    daily: Array.isArray(data.daily) ? data.daily : [],
  } as WeatherReport;
}

const clientGeocodeCache = new Map<
  string,
  {
    expiresAt: number;
    data: {
      latitude: number;
      longitude: number;
      locationName: string;
      canonicalLocationName: string;
    };
  }
>();
const clientPlacesCache = new Map<
  string,
  { expiresAt: number; data: { places: AgriPlaceItem[]; partialWarning?: string } }
>();

async function fetchJsonWithRetry<T>(
  input: RequestInfo | URL,
  init?: RequestInit,
  maxRetries = 2
): Promise<{ res: Response; data: T }> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const res = await fetch(input, init);
      const data = (await res.json().catch(() => ({}))) as T;
      if (res.status >= 500 && res.status <= 504 && attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
        continue;
      }
      if (res.status === 429 && attempt === 0) {
        await new Promise((r) => setTimeout(r, 1200));
        continue;
      }
      return { res, data };
    } catch (err) {
      lastErr = err;
      if (attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
        continue;
      }
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error('Network error while contacting map service.');
}

export async function geocodeLocation(params: {
  location?: string;
  lat?: number;
  lng?: number;
  lang?: string;
}): Promise<{
  latitude: number;
  longitude: number;
  locationName: string;
  canonicalLocationName: string;
}> {
  const qs = new URLSearchParams();
  if (params.lat !== undefined && params.lng !== undefined) {
    qs.set('lat', String(params.lat));
    qs.set('lng', String(params.lng));
  } else if (params.location?.trim()) {
    qs.set('location', params.location.trim());
  }
  if (params.lang) {
    qs.set('lang', params.lang);
  }

  const cacheKey = qs.toString().toLowerCase();
  const cached = clientGeocodeCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const { res, data } = await fetchJsonWithRetry<{
    latitude?: number;
    longitude?: number;
    locationName?: string;
    canonicalLocationName?: string;
    error?: string;
  }>(`/api/maps/geocode?${qs.toString()}`);

  if (res.status === 429) {
    throw new Error(
      data?.error || 'Location search rate limit reached. Please wait a second and try again.'
    );
  }

  if (!res.ok || typeof data.latitude !== 'number' || typeof data.longitude !== 'number') {
    throw new Error(data?.error || 'Unable to resolve the requested location.');
  }

  const resolvedLocationName = data.locationName || params.location || 'India';
  const canonicalName = data.canonicalLocationName || resolvedLocationName;
  const normLang = normalizePortalLangCode(params.lang);
  if (normLang !== 'en' && canonicalName && resolvedLocationName && canonicalName !== resolvedLocationName) {
    mergeIntoBundleMemoryCache(normLang, { [canonicalName]: resolvedLocationName });
  }

  const result = {
    latitude: data.latitude,
    longitude: data.longitude,
    locationName: resolvedLocationName,
    canonicalLocationName: canonicalName,
  };
  clientGeocodeCache.set(cacheKey, {
    expiresAt: Date.now() + 15 * 60 * 1000,
    data: result,
  });
  return result;
}

export async function searchNearbyAgriPlacesWithMeta(payload: {
  categoryId?: string;
  textQuery?: string;
  textQueries?: string[];
  lat: number;
  lng: number;
  radiusMeters?: number;
  languageCode?: string;
  bypassCache?: boolean;
}): Promise<{ places: AgriPlaceItem[]; partialWarning?: string }> {
  const cacheKey = `${payload.lat.toFixed(3)}:${payload.lng.toFixed(3)}:${Math.round(payload.radiusMeters || 25000)}:${payload.categoryId || (payload.textQueries || [payload.textQuery || '']).join('|').toLowerCase()}:${payload.languageCode || 'en'}`;
  if (!payload.bypassCache) {
    const cached = clientPlacesCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data;
    }
  }

  const { res, data } = await fetchJsonWithRetry<{
    places?: AgriPlaceItem[];
    partialWarning?: string;
    preTranslations?: Record<string, string>;
    error?: string | { status?: string; message?: string };
  }>('/api/maps/places', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (res.status === 429) {
    const errMessage =
      typeof data?.error === 'string'
        ? data.error
        : 'Map search rate limit reached. Please wait a few seconds and try again.';
    throw new Error(errMessage);
  }

  if (!res.ok) {
    const errMessage =
      typeof data?.error === 'string'
        ? data.error
        : data?.error?.message || 'Unable to search nearby agricultural services.';
    throw new Error(errMessage);
  }

  const normLang = normalizePortalLangCode(payload.languageCode);
  if (normLang !== 'en' && data?.preTranslations && typeof data.preTranslations === 'object') {
    mergeIntoBundleMemoryCache(normLang, data.preTranslations);
  }

  const out = {
    places: Array.isArray(data?.places) ? data.places : [],
    partialWarning: typeof data?.partialWarning === 'string' ? data.partialWarning : undefined,
  };
  if (!out.partialWarning) {
    clientPlacesCache.set(cacheKey, {
      expiresAt: Date.now() + 5 * 60 * 1000,
      data: out,
    });
  }
  return out;
}

export async function searchNearbyAgriPlaces(payload: {
  categoryId?: string;
  textQuery?: string;
  textQueries?: string[];
  lat: number;
  lng: number;
  radiusMeters?: number;
  languageCode?: string;
}): Promise<AgriPlaceItem[]> {
  const res = await searchNearbyAgriPlacesWithMeta(payload);
  return res.places;
}

export async function createVerifiedAgriService(
  payload: {
    category: string;
    name: string;
    address: string;
    village?: string;
    district?: string;
    state?: string;
    phone?: string;
    latitude: number;
    longitude: number;
  },
  token: string
): Promise<void> {
  const res = await fetch('/api/maps/verified-services', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) {
    throw new Error(data.error || 'Unable to save verified agricultural service.');
  }
  clientPlacesCache.clear();
}

export async function fetchDirectionsRoute(payload: {
  fromLat: number;
  fromLng: number;
  toLat: number;
  toLng: number;
}): Promise<{
  coordinates: Array<[number, number]>;
  distanceKm: number;
  durationMin: number;
  provider: string;
}> {
  const { res, data } = await fetchJsonWithRetry<{
    coordinates?: Array<[number, number]>;
    distanceKm?: number;
    durationMin?: number;
    provider?: string;
    error?: string;
  }>('/api/maps/directions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  }, 1);
  if (!res.ok || !Array.isArray(data.coordinates)) {
    throw new Error(data?.error || 'Unable to calculate driving directions right now.');
  }
  return {
    coordinates: data.coordinates,
    distanceKm: Number(data.distanceKm ?? 0),
    durationMin: Number(data.durationMin ?? 0),
    provider: data.provider || 'OpenRouteService',
  };
}


export async function sendContactMessage(payload: {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
}): Promise<{ message: string }> {
  const res = await fetch('/api/contact', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to send message');
  return data;
}

export async function fetchChatHistory(
  sessionKey: string,
  token?: string | null
): Promise<ChatMessageItem[]> {
  const res = await fetch(`/api/chatbot/history?sessionKey=${encodeURIComponent(sessionKey)}`, {
    headers: authHeaders(token),
  });
  if (!res.ok) return [];
  const data = await res.json();
  return data.messages || [];
}

export async function clearChatHistory(
  sessionKey: string,
  token?: string | null
): Promise<void> {
  const res = await fetch(`/api/chatbot/history?sessionKey=${encodeURIComponent(sessionKey)}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Failed to clear conversation history.');
  }
}

export async function sendChatMessage(
  payload: { message: string; language: string; sessionKey: string },
  token?: string | null
): Promise<{ reply: string; links: AssistantNavLink[] }> {
  const res = await fetch('/api/chatbot/message', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to get response');
  return {
    reply: data.reply,
    links: Array.isArray(data.links) ? data.links : [],
  };
}

export async function transcribeVoiceAudio(
  payload: { audioBase64: string; mimeType: string; language: string },
  token?: string | null
): Promise<string> {
  const res = await fetch('/api/chatbot/transcribe', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to transcribe voice audio');
  return data.transcript || '';
}

export async function refineVoiceTranscript(
  payload: { transcript: string; language: string },
  token?: string | null
): Promise<string> {
  const res = await fetch('/api/chatbot/refine-transcript', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  if (!res.ok) return payload.transcript;
  const data = await res.json();
  return typeof data.transcript === 'string' && data.transcript.trim()
    ? data.transcript.trim()
    : payload.transcript;
}

export async function searchWebsite(
  query: string,
  lang?: string
): Promise<WebsiteSearchResults> {
  const qs = new URLSearchParams({ q: query });
  if (lang) qs.set('lang', lang);
  const res = await fetch(`/api/search?${qs.toString()}`);
  if (!res.ok) throw new Error('Search failed');
  return res.json();
}

const bundlePromiseMap = new Map<SupportedPortalLang, Promise<Record<string, string>>>();
const bundleMemoryMap = new Map<SupportedPortalLang, Record<string, string>>();

export function getCachedDynamicBundleSync(
  targetLanguage: SupportedPortalLang
): Record<string, string> | undefined {
  if (targetLanguage === 'en') return undefined;
  return bundleMemoryMap.get(targetLanguage);
}

export async function fetchDynamicTranslationBundle(
  targetLanguage: SupportedPortalLang,
  forceRefresh = false
): Promise<Record<string, string>> {
  if (targetLanguage === 'en') return {};
  if (!forceRefresh) {
    const cached = bundleMemoryMap.get(targetLanguage);
    if (cached) return cached;
    const inflight = bundlePromiseMap.get(targetLanguage);
    if (inflight) return inflight;
  }

  const p = (async () => {
    try {
      const res = await fetch(
        `/api/translations/bundle?lang=${encodeURIComponent(targetLanguage)}`
      );
      if (!res.ok) return {};
      const data = (await res.json().catch(() => ({}))) as {
        translations?: Record<string, string>;
      };
      const map = data.translations && typeof data.translations === 'object' ? data.translations : {};
      bundleMemoryMap.set(targetLanguage, map);
      return map;
    } catch {
      return {};
    } finally {
      bundlePromiseMap.delete(targetLanguage);
    }
  })();

  bundlePromiseMap.set(targetLanguage, p);
  return p;
}

export function mergeIntoBundleMemoryCache(
  targetLanguage: SupportedPortalLang,
  entries: Record<string, string>
) {
  if (targetLanguage === 'en') return;
  let existing = bundleMemoryMap.get(targetLanguage);
  if (!existing) {
    existing = {};
    bundleMemoryMap.set(targetLanguage, existing);
  }
  for (const [k, v] of Object.entries(entries)) {
    if (typeof v !== 'string' || !v.trim()) continue;
    const normalized = localizePortalTermsInText(v, targetLanguage);
    if (isValidDynamicTranslation(k, normalized, targetLanguage)) {
      existing[k] = normalized;
    }
  }
}

export async function translateBatchTexts(
  targetLanguage: SupportedPortalLang,
  texts: string[]
): Promise<Record<string, string>> {
  if (texts.length === 0) return {};
  const { res, data } = await fetchJsonWithRetry<{
    translations?: Record<string, string>;
  }>(
    '/api/translate',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ targetLanguage, texts }),
    },
    2
  );
  if (!res.ok && !data?.translations) {
    throw new Error('Translation unavailable');
  }
  const map = data?.translations || {};
  mergeIntoBundleMemoryCache(targetLanguage, map);
  return map;
}

function notificationHeaders(token?: string | null): Record<string, string> {
  return {
    ...authHeaders(token),
    'X-Requested-With': 'XMLHttpRequest',
  };
}

export async function fetchNotifications(
  token?: string | null
): Promise<{ notifications: SchemeNotificationItem[]; unreadCount: number }> {
  const res = await fetch('/api/notifications', {
    credentials: 'same-origin',
    headers: notificationHeaders(token),
  });
  if (!res.ok) {
    throw new Error('Failed to load scheme notifications');
  }
  const data = (await res.json()) as {
    notifications?: SchemeNotificationItem[];
    unreadCount?: number;
  };
  return {
    notifications: Array.isArray(data.notifications) ? data.notifications : [],
    unreadCount: typeof data.unreadCount === 'number' ? data.unreadCount : 0,
  };
}

export async function markNotificationAsRead(
  eventKey: string,
  token?: string | null
): Promise<void> {
  const res = await fetch(`/api/notifications/${encodeURIComponent(eventKey)}/read`, {
    method: 'PATCH',
    credentials: 'same-origin',
    keepalive: true,
    headers: notificationHeaders(token),
  });
  if (!res.ok) {
    throw new Error('Failed to mark notification as read');
  }
}

export async function markAllNotificationsAsRead(token?: string | null): Promise<void> {
  const res = await fetch('/api/notifications/read-all', {
    method: 'POST',
    credentials: 'same-origin',
    keepalive: true,
    headers: notificationHeaders(token),
  });
  if (!res.ok) {
    throw new Error('Failed to mark all notifications as read');
  }
}

export async function dismissNotificationApi(
  eventKey: string,
  token?: string | null
): Promise<void> {
  const res = await fetch(`/api/notifications/${encodeURIComponent(eventKey)}`, {
    method: 'DELETE',
    credentials: 'same-origin',
    keepalive: true,
    headers: notificationHeaders(token),
  });
  if (!res.ok) {
    throw new Error('Failed to dismiss notification');
  }
}

export async function clearAllNotificationsApi(token?: string | null): Promise<void> {
  const res = await fetch('/api/notifications', {
    method: 'DELETE',
    credentials: 'same-origin',
    keepalive: true,
    headers: notificationHeaders(token),
  });
  if (!res.ok) {
    throw new Error('Failed to clear notifications');
  }
}

export async function fetchVapidPublicKey(): Promise<string | null> {
  try {
    const res = await fetch('/api/notifications/vapid-public-key', {
      cache: 'no-store',
      credentials: 'same-origin',
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { configured?: boolean; publicKey?: string | null };
    return data.configured && typeof data.publicKey === 'string' && data.publicKey.trim()
      ? data.publicKey.trim()
      : null;
  } catch {
    return null;
  }
}

export async function subscribeWebPushApi(
  subscription: PushSubscriptionJSON,
  token?: string | null
): Promise<void> {
  const res = await fetch('/api/notifications/push/subscribe', {
    method: 'POST',
    credentials: 'same-origin',
    headers: {
      ...notificationHeaders(token),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ subscription }),
  });
  if (!res.ok) {
    throw new Error('Failed to register push subscription');
  }
}

export async function unsubscribeWebPushApi(
  endpoint: string,
  token?: string | null
): Promise<void> {
  await fetch('/api/notifications/push/unsubscribe', {
    method: 'POST',
    credentials: 'same-origin',
    headers: {
      ...notificationHeaders(token),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ endpoint }),
  });
}

