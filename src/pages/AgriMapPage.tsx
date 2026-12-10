import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  MapPin,
  Search,
  LocateFixed,
  Navigation,
  ExternalLink,
  AlertTriangle,
  Building2,
  Sprout,
  Tractor,
  FlaskConical,
  Store,
  CloudSun,
  Phone,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Plus,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { TranslatedText, useTranslatedTexts } from '../context/DynamicTranslationContext';
import {
  createVerifiedAgriService,
  fetchDirectionsRoute,
  fetchWeather,
  geocodeLocation,
  searchNearbyAgriPlacesWithMeta,
} from '../services/api';
import { getNormalizedLang } from '../translations/i18n';
import { hasWrongIndianScript, localizePortalTermsInText } from '../translations/languages';
import { AgriServicesMap } from '../components/AgriServicesMap';
import type { AgriPlaceItem, RouteInfo, WeatherReport } from '../types';

interface ServiceCategory {
  id: string;
  query: string;
  queries: string[];
  icon: React.FC<{ className?: string }>;
}

const AGRI_CATEGORIES: ServiceCategory[] = [
  {
    id: 'mandi',
    query: 'APMC',
    queries: ['APMC', 'agricultural produce market'],
    icon: Store,
  },
  {
    id: 'rsk',
    query: 'Raitha Samparka Kendra',
    queries: ['Raitha Samparka Kendra', 'agriculture department office'],
    icon: Building2,
  },
  {
    id: 'kvk',
    query: 'Krishi Vigyan Kendra',
    queries: ['Krishi Vigyan Kendra', 'soil testing laboratory'],
    icon: FlaskConical,
  },
  {
    id: 'seeds',
    query: 'fertilizer store',
    queries: ['fertilizer store', 'agriculture seeds shop'],
    icon: Sprout,
  },
  {
    id: 'machinery',
    query: 'tractor dealer',
    queries: ['tractor dealer', 'agricultural machinery'],
    icon: Tractor,
  },
];

const DEFAULT_AGRI_MAP_LOCATION = 'Mandya, Karnataka, India';
const DEFAULT_CENTER = { lat: 12.5238888, lng: 76.8961961 };
const PAGE_SIZE = 10;
const TALUK_SEGMENT_RE =
  /(?:\b(?:taluk|taluka|taluku)\b|ತಾಲೂಕು|ತಾಲ್ಲೂಕು|तालुका|तालुक|তালুক|তালুকা|તાલુકો|તાલુકા|తాలూకా|தாலுகா|താലൂക്ക്|ତାଲୁକ|ତାଲୁକା|ਤਾਲੁਕਾ)/i;

function formatAgriMapLocationDisplay(raw?: string | null): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  const parts = trimmed
    .split(',')
    .map((part) => part.trim())
    .filter((part) => Boolean(part) && !TALUK_SEGMENT_RE.test(part));

  const deduped: string[] = [];
  const seen = new Set<string>();
  for (const part of parts) {
    const key = part.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      deduped.push(part);
    }
  }
  return deduped.length > 0 ? deduped.join(', ') : trimmed;
}

export const AgriMapPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const currentLang = getNormalizedLang(i18n.language);
  const { token } = useAuth();

  const initialLocation = DEFAULT_AGRI_MAP_LOCATION;

  const [locationInput, setLocationInput] = useState(initialLocation);
  const [customQuery, setCustomQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ServiceCategory>(AGRI_CATEGORIES[0]);
  const [radiusMeters, setRadiusMeters] = useState<number>(25000);

  const [center, setCenter] = useState<{ lat: number; lng: number }>(DEFAULT_CENTER);
  const [centerLabel, setCenterLabel] = useState<string>(initialLocation);
  const [canonicalCenterLabel, setCanonicalCenterLabel] = useState<string>(initialLocation);
  const [weatherSummary, setWeatherSummary] = useState<WeatherReport | null>(null);
  const [places, setPlaces] = useState<AgriPlaceItem[]>([]);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
  const [activeRoute, setActiveRoute] = useState<RouteInfo | null>(null);
  const [loadingRouteId, setLoadingRouteId] = useState<string | null>(null);

  const [loadingPlaces, setLoadingPlaces] = useState(false);
  const [locating, setLocating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [partialWarning, setPartialWarning] = useState<string | null>(null);

  const [showAddForm, setShowAddForm] = useState(false);
  const [newSvcName, setNewSvcName] = useState('');
  const [newSvcAddress, setNewSvcAddress] = useState('');
  const [newSvcVillage, setNewSvcVillage] = useState('');
  const [newSvcDistrict, setNewSvcDistrict] = useState('');
  const [newSvcPhone, setNewSvcPhone] = useState('');
  const [newSvcCategory, setNewSvcCategory] = useState('mandi');
  const [savingSvc, setSavingSvc] = useState(false);
  const [svcFeedback, setSvcFeedback] = useState<string | null>(null);

  const initializedRef = useRef(false);
  const hasResolvedLocationRef = useRef(false);
  const lastLocationSourceRef = useRef<'text' | 'gps'>('text');
  const lastGeocodedInputRef = useRef(initialLocation.trim());
  const searchSeqRef = useRef(0);
  const weatherSeqRef = useRef(0);

  const haversineKm = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
    const earthRadiusKm = 6371;
    const toRad = (deg: number) => (deg * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return earthRadiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  };

  const runSearchForCenter = async (
    coords: { lat: number; lng: number },
    queryInputParam: string | string[],
    radius = radiusMeters,
    lang = currentLang,
    categoryId?: string,
    bypassCache = false
  ) => {
    const seq = ++searchSeqRef.current;
    setPlaces([]);
    setLoadingPlaces(true);
    setErrorMsg(null);
    setPartialWarning(null);
    setSelectedPlaceId(null);
    setActiveRoute(null);
    setCurrentPage(1);

    try {
      const textQueries = Array.isArray(queryInputParam)
        ? queryInputParam
        : [queryInputParam];
      const { places: results, partialWarning: warning } = await searchNearbyAgriPlacesWithMeta({
        categoryId,
        textQuery: textQueries[0],
        textQueries,
        lat: coords.lat,
        lng: coords.lng,
        radiusMeters: radius,
        languageCode: lang,
        bypassCache,
      });

      if (seq !== searchSeqRef.current) return;

      const maxKm = radius / 1000;
      const filteredSorted = results
        .map((p) => {
          const computedKm = haversineKm(coords.lat, coords.lng, p.latitude, p.longitude);
          return {
            ...p,
            distanceKm: Number(computedKm.toFixed(1)),
            _rawDistanceKm: computedKm,
          };
        })
        .filter((p) => Number.isFinite(p._rawDistanceKm) && p._rawDistanceKm <= maxKm)
        .sort((a, b) => a._rawDistanceKm - b._rawDistanceKm)
        .map(({ _rawDistanceKm: _, ...rest }) => rest);
      setPlaces(filteredSorted);
      setPartialWarning(warning || null);
    } catch (err) {
      if (seq !== searchSeqRef.current) return;
      setErrorMsg(
        err instanceof Error ? err.message : t('agriMap.placesError')
      );
      setPlaces([]);
    } finally {
      if (seq === searchSeqRef.current) {
        setLoadingPlaces(false);
      }
    }
  };

  const resolveLocationAndSearch = async (
    params: { location?: string; lat?: number; lng?: number },
    queryInputParam: string | string[],
    radius = radiusMeters,
    lang = currentLang,
    categoryId?: string
  ) => {
    const seq = ++searchSeqRef.current;
    setPlaces([]);
    setLoadingPlaces(true);
    setErrorMsg(null);
    setPartialWarning(null);
    setSelectedPlaceId(null);
    setActiveRoute(null);
    setCurrentPage(1);

    try {
      const geo = await geocodeLocation({ ...params, lang });
      if (seq !== searchSeqRef.current) return;

      const nextCenter = { lat: geo.latitude, lng: geo.longitude };
      const isGpsLookup = params.lat !== undefined && params.lng !== undefined;
      const cleanDisplay = formatAgriMapLocationDisplay(geo.locationName);
      const cleanCanonical = formatAgriMapLocationDisplay(
        geo.canonicalLocationName || geo.locationName
      );

      hasResolvedLocationRef.current = true;
      lastLocationSourceRef.current = isGpsLookup ? 'gps' : 'text';
      lastGeocodedInputRef.current = (cleanDisplay || params.location || '').trim();
      setCenter(nextCenter);
      setCenterLabel(cleanDisplay);
      setCanonicalCenterLabel(cleanCanonical);
      if (cleanDisplay) {
        setLocationInput(cleanDisplay);
        lastGeocodedInputRef.current = cleanDisplay.trim();
      }

      // Fetch weather non-blockingly using exact same coordinates & canonical location name
      const wSeq = ++weatherSeqRef.current;
      void fetchWeather({
        lat: nextCenter.lat,
        lng: nextCenter.lng,
        locationName: cleanCanonical,
        lang,
      })
        .then((weatherData) => {
          if (seq === searchSeqRef.current && wSeq === weatherSeqRef.current) {
            setWeatherSummary(weatherData);
          }
        })
        .catch(() => {
          // Keep existing summary cleared only if search fails completely
        });

      await runSearchForCenter(nextCenter, queryInputParam, radius, lang, categoryId);
    } catch (err) {
      if (seq !== searchSeqRef.current) return;
      setPlaces([]);
      setWeatherSummary(null);
      setErrorMsg(err instanceof Error ? err.message : t('agriMap.locationError'));
      setLoadingPlaces(false);
    }
  };

  const activeCategoryId = customQuery.trim() ? undefined : selectedCategory.id;
  const activeQueryParam: string | string[] = customQuery.trim()
    ? customQuery.trim()
    : selectedCategory.queries;

  useEffect(() => {
    if (!initializedRef.current) {
      initializedRef.current = true;
      void resolveLocationAndSearch(
        { location: initialLocation },
        AGRI_CATEGORIES[0].queries,
        25000,
        currentLang,
        AGRI_CATEGORIES[0].id
      );
    } else if (hasResolvedLocationRef.current) {
      // Refresh localized weather & center label cleanly on language switch without changing the selected location coordinates
      const wSeq = ++weatherSeqRef.current;
      void fetchWeather({
        lat: center.lat,
        lng: center.lng,
        locationName: canonicalCenterLabel,
        lang: currentLang,
      })
        .then((w) => {
          if (wSeq === weatherSeqRef.current) {
            setWeatherSummary(w);
          }
        })
        .catch(() => {});

      const geocodeParams =
        lastLocationSourceRef.current === 'gps'
          ? { lat: center.lat, lng: center.lng, lang: currentLang }
          : { location: canonicalCenterLabel, lang: currentLang };

      void geocodeLocation(geocodeParams)
        .then((geo) => {
          const prevDisplay = centerLabel.trim();
          const nextDisplay = formatAgriMapLocationDisplay(geo.locationName);
          setCenterLabel(nextDisplay);
          if (geo.canonicalLocationName && lastLocationSourceRef.current === 'gps') {
            setCanonicalCenterLabel(formatAgriMapLocationDisplay(geo.canonicalLocationName));
          }
          if (
            locationInput.trim() === prevDisplay ||
            locationInput.trim() === lastGeocodedInputRef.current
          ) {
            setLocationInput(nextDisplay);
            lastGeocodedInputRef.current = nextDisplay.trim();
          }
        })
        .catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentLang]);

  const totalPages = Math.max(1, Math.ceil(places.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const pageStartIdx = (safePage - 1) * PAGE_SIZE;
  const paginatedPlaces = useMemo(
    () => places.slice(pageStartIdx, pageStartIdx + PAGE_SIZE),
    [places, pageStartIdx]
  );

  const dynamicTexts = useMemo(() => {
    const placeMap = new Map<string, AgriPlaceItem>();
    for (const p of [...paginatedPlaces, ...places]) {
      placeMap.set(p.id, p);
    }
    return [
      canonicalCenterLabel,
      weatherSummary?.locationName ? formatAgriMapLocationDisplay(weatherSummary.locationName) : undefined,
      weatherSummary?.current?.conditionText || 'Clear',
      activeRoute?.provider,
      customQuery.trim() || undefined,
      ...Array.from(placeMap.values()).flatMap((p) => [
        p.name,
        formatAgriMapLocationDisplay(p.address),
        p.primaryType,
        p.village ? formatAgriMapLocationDisplay(p.village) : undefined,
        p.district ? formatAgriMapLocationDisplay(p.district) : undefined,
      ]),
    ];
  }, [canonicalCenterLabel, weatherSummary, activeRoute?.provider, customQuery, paginatedPlaces, places]);

  const tr = useTranslatedTexts(dynamicTexts);

  const translatedPlacesForMap = useMemo(
    () =>
      places.map((p) => {
        const cleanAddr = formatAgriMapLocationDisplay(p.address);
        const cleanVillage = p.village ? formatAgriMapLocationDisplay(p.village) : '';
        const cleanDistrict = p.district ? formatAgriMapLocationDisplay(p.district) : '';
        return {
          ...p,
          name: localizePortalTermsInText(tr(p.name), currentLang),
          address: formatAgriMapLocationDisplay(localizePortalTermsInText(tr(cleanAddr), currentLang)),
          primaryType: p.primaryType ? localizePortalTermsInText(tr(p.primaryType), currentLang) : p.primaryType,
          village: cleanVillage ? formatAgriMapLocationDisplay(localizePortalTermsInText(tr(cleanVillage), currentLang)) : undefined,
          district: cleanDistrict ? formatAgriMapLocationDisplay(localizePortalTermsInText(tr(cleanDistrict), currentLang)) : undefined,
        };
      }),
    [places, tr, currentLang]
  );

  const handleSelectPlaceFromMap = (place: AgriPlaceItem | null) => {
    if (!place) {
      setSelectedPlaceId(null);
      return;
    }
    setSelectedPlaceId(place.id);
    const idx = places.findIndex((p) => p.id === place.id);
    if (idx !== -1) {
      setCurrentPage(Math.floor(idx / PAGE_SIZE) + 1);
    }
  };

  const handleLocationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!locationInput.trim()) return;
    void resolveLocationAndSearch(
      { location: locationInput.trim() },
      activeQueryParam,
      radiusMeters,
      currentLang,
      activeCategoryId
    );
  };

  const needsLocationResolve = () =>
    Boolean(
      locationInput.trim() &&
        locationInput.trim().toLowerCase() !== lastGeocodedInputRef.current.toLowerCase()
    );

  const handleCustomQuerySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customQuery.trim()) return;
    if (needsLocationResolve()) {
      void resolveLocationAndSearch(
        { location: locationInput.trim() },
        customQuery.trim(),
        radiusMeters,
        currentLang,
        undefined
      );
    } else {
      void runSearchForCenter(center, customQuery.trim(), radiusMeters, currentLang, undefined);
    }
  };

  const handleCategoryClick = (cat: ServiceCategory) => {
    setSelectedCategory(cat);
    setNewSvcCategory(cat.id);
    setCustomQuery('');
    if (needsLocationResolve()) {
      void resolveLocationAndSearch(
        { location: locationInput.trim() },
        cat.queries,
        radiusMeters,
        currentLang,
        cat.id
      );
    } else {
      void runSearchForCenter(center, cat.queries, radiusMeters, currentLang, cat.id);
    }
  };

  const handleRadiusChange = (nextRadius: number) => {
    setRadiusMeters(nextRadius);
    if (needsLocationResolve()) {
      void resolveLocationAndSearch(
        { location: locationInput.trim() },
        activeQueryParam,
        nextRadius,
        currentLang,
        activeCategoryId
      );
    } else {
      void runSearchForCenter(center, activeQueryParam, nextRadius, currentLang, activeCategoryId);
    }
  };

  const handleRetrySearch = () => {
    if (!hasResolvedLocationRef.current && locationInput.trim()) {
      void resolveLocationAndSearch(
        { location: locationInput.trim() },
        activeQueryParam,
        radiusMeters,
        currentLang,
        activeCategoryId
      );
    } else {
      void runSearchForCenter(
        center,
        activeQueryParam,
        radiusMeters,
        currentLang,
        activeCategoryId,
        true
      );
    }
  };

  const handleShowRoute = async (place: AgriPlaceItem) => {
    setSelectedPlaceId(place.id);
    setLoadingRouteId(place.id);
    setErrorMsg(null);
    try {
      const route = await fetchDirectionsRoute({
        fromLat: center.lat,
        fromLng: center.lng,
        toLat: place.latitude,
        toLng: place.longitude,
      });
      setActiveRoute(route);
    } catch (err) {
      setActiveRoute(null);
      setErrorMsg(err instanceof Error ? err.message : t('agriMap.placesError'));
    } finally {
      setLoadingRouteId(null);
    }
  };

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setErrorMsg(t('agriMap.geoUnavailable'));
      return;
    }
    setLocating(true);
    setErrorMsg(null);

    const onSuccess = (pos: GeolocationPosition) => {
      setLocating(false);
      const coords = {
        lat: Number(pos.coords.latitude.toFixed(5)),
        lng: Number(pos.coords.longitude.toFixed(5)),
      };
      void resolveLocationAndSearch(
        coords,
        activeQueryParam,
        radiusMeters,
        currentLang,
        activeCategoryId
      );
    };

    const handleFinalError = (err: GeolocationPositionError) => {
      setLocating(false);
      if (err.code === err.PERMISSION_DENIED) {
        setErrorMsg(t('agriMap.geoDenied'));
      } else if (err.code === err.TIMEOUT) {
        setErrorMsg(t('agriMap.geoTimeout'));
      } else {
        setErrorMsg(t('agriMap.geoUnavailablePos'));
      }
    };

    navigator.geolocation.getCurrentPosition(
      onSuccess,
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          handleFinalError(err);
          return;
        }
        // Fallback to network/low-accuracy geolocation if high-accuracy GPS fails or times out
        navigator.geolocation.getCurrentPosition(onSuccess, handleFinalError, {
          enableHighAccuracy: false,
          timeout: 10000,
          maximumAge: 300000,
        });
      },
      { enableHighAccuracy: true, timeout: 9000, maximumAge: 60000 }
    );
  };

  const handleSaveVerifiedService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      setSvcFeedback(t('agriMap.loginToAddVerified'));
      return;
    }
    setSavingSvc(true);
    setSvcFeedback(null);
    try {
      await createVerifiedAgriService(
        {
          category: newSvcCategory,
          name: newSvcName.trim(),
          address: newSvcAddress.trim(),
          village: newSvcVillage.trim() || undefined,
          district: newSvcDistrict.trim() || undefined,
          phone: newSvcPhone.trim() || undefined,
          latitude: center.lat,
          longitude: center.lng,
        },
        token
      );
      setNewSvcName('');
      setNewSvcAddress('');
      setNewSvcVillage('');
      setNewSvcDistrict('');
      setNewSvcPhone('');
      setShowAddForm(false);
      setSvcFeedback(t('agriMap.verifiedSavedMsg'));
      await runSearchForCenter(
        center,
        activeQueryParam,
        radiusMeters,
        currentLang,
        activeCategoryId,
        true
      );
    } catch (err) {
      setSvcFeedback(err instanceof Error ? err.message : t('agriMap.placesError'));
    } finally {
      setSavingSvc(false);
    }
  };

  const translatedCanonicalCenter = tr(canonicalCenterLabel);
  const rawDisplayCenter =
    currentLang === 'en'
      ? canonicalCenterLabel
      : translatedCanonicalCenter !== canonicalCenterLabel
      ? translatedCanonicalCenter
      : hasWrongIndianScript(centerLabel, currentLang)
      ? canonicalCenterLabel
      : centerLabel;
  const displayCenterLabel = formatAgriMapLocationDisplay(
    localizePortalTermsInText(rawDisplayCenter, currentLang)
  );

  const cleanWeatherLocation = weatherSummary?.locationName
    ? formatAgriMapLocationDisplay(weatherSummary.locationName)
    : '';
  const localizedWeatherName = cleanWeatherLocation
    ? !hasWrongIndianScript(cleanWeatherLocation, currentLang)
      ? formatAgriMapLocationDisplay(
          localizePortalTermsInText(tr(cleanWeatherLocation), currentLang)
        )
      : displayCenterLabel
    : displayCenterLabel;

  const localizedWeatherCondition = weatherSummary?.current?.conditionText
    ? !hasWrongIndianScript(weatherSummary.current.conditionText, currentLang)
      ? tr(weatherSummary.current.conditionText)
      : t('weather.statuses.Optimal')
    : tr('Clear');

  const formatRouteProvider = (provider: string) => {
    const lower = provider.trim().toLowerCase();
    if (lower === 'openrouteservice') return t('agriMap.providerOrs');
    if (lower === 'openstreetmap osrm') return t('agriMap.providerOsrm');
    if (lower === 'direct estimate') return t('agriMap.providerDirect');
    return <TranslatedText text={provider} />;
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-7 sm:py-8 space-y-5">
      {/* Header & Weather Strip */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white border border-[#E5E7EB] rounded-xl p-5 sm:p-6">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#17613A]">
            {t('agriMap.title')}
          </h1>
          <p className="mt-1.5 text-sm text-[#303030]/85 max-w-2xl">
            {t('agriMap.subtitle')}
          </p>
        </div>

        {weatherSummary?.current && (
          <div className="bg-[#F5F8F5] border border-[#E5E7EB] rounded-lg px-4 py-3 flex items-center gap-4 shrink-0 max-w-full">
            <CloudSun className="w-8 h-8 text-[#F47721] shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#17613A] line-clamp-1 max-w-[220px]">
                {localizedWeatherName}
              </div>
              <div className="text-sm font-bold text-[#303030] tabular-nums">
                {weatherSummary.current.temperatureC !== null &&
                weatherSummary.current.temperatureC !== undefined
                  ? `${Math.round(weatherSummary.current.temperatureC)}°C`
                  : '--'}{' '}
                · {localizedWeatherCondition}
              </div>
              <div className="text-[11px] text-[#207747] tabular-nums">
                {t('agriMap.rainChance', { pct: weatherSummary.current.rainProbability ?? 0 })} ·{' '}
                {Math.abs(center.lat).toFixed(2)}°
                {center.lat >= 0 ? t('agriMap.northShort') : t('agriMap.southShort')},{' '}
                {Math.abs(center.lng).toFixed(2)}°
                {center.lng >= 0 ? t('agriMap.eastShort') : t('agriMap.westShort')}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Location & Category Controls */}
      <div className="bg-white border border-[#E5E7EB] rounded-xl p-5 sm:p-6 space-y-4">
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-3 sm:gap-4 items-start">
          {/* Location Lookup */}
          <form
            onSubmit={handleLocationSubmit}
            className="min-w-0 flex flex-wrap items-center gap-2"
          >
            <div className="relative w-full sm:w-auto sm:flex-1 min-w-0 sm:min-w-[200px]">
              <MapPin
                className="w-4 h-4 text-[#17613A]/60 absolute start-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="text"
                value={locationInput}
                onChange={(e) => setLocationInput(e.target.value)}
                placeholder={t('agriMap.areaPlaceholder')}
                aria-label={t('agriMap.areaAria')}
                className="w-full min-h-[38px] ps-9 pe-3 py-2 text-sm border border-[#E5E7EB] rounded focus:outline-none focus:border-[#17613A]"
              />
            </div>
            <button
              type="submit"
              disabled={loadingPlaces || locating}
              className="min-h-[38px] max-w-full px-4 py-2 bg-[#17613A] hover:bg-[#207747] disabled:opacity-60 text-white text-sm font-semibold rounded inline-flex items-center justify-center gap-1.5 text-center leading-snug"
            >
              {loadingPlaces && <Loader2 className="w-3.5 h-3.5 shrink-0 animate-spin" aria-hidden="true" />}
              <span>{t('agriMap.setAreaBtn')}</span>
            </button>
            <button
              type="button"
              onClick={handleUseGps}
              disabled={locating || loadingPlaces}
              className="min-h-[38px] max-w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-[#F5F8F5] hover:bg-[#E6EFE9] disabled:opacity-60 border border-[#E5E7EB] text-[#17613A] text-sm font-semibold rounded text-center leading-snug"
            >
              {locating ? (
                <Loader2 className="w-4 h-4 shrink-0 animate-spin" aria-hidden="true" />
              ) : (
                <LocateFixed className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span>{locating ? t('agriMap.locating') : t('agriMap.useGps')}</span>
            </button>
          </form>

          {/* Keyword Search + Radius */}
          <form
            onSubmit={handleCustomQuerySubmit}
            className="min-w-0 flex flex-wrap items-center gap-2"
          >
            <div className="relative w-full sm:w-auto sm:flex-1 min-w-0 sm:min-w-[180px]">
              <Search
                className="w-4 h-4 text-[#303030]/50 absolute start-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="text"
                value={customQuery}
                onChange={(e) => setCustomQuery(e.target.value)}
                placeholder={t('agriMap.customSearchPlaceholder')}
                aria-label={t('agriMap.customSearchAria')}
                className="w-full min-h-[38px] ps-9 pe-3 py-2 text-sm border border-[#E5E7EB] rounded focus:outline-none focus:border-[#17613A]"
              />
            </div>
            <select
              aria-label={t('agriMap.radiusAria')}
              value={radiusMeters}
              onChange={(e) => handleRadiusChange(Number(e.target.value))}
              className="min-h-[38px] min-w-0 max-w-full flex-1 sm:flex-initial px-3 py-2 text-sm border border-[#E5E7EB] rounded bg-white text-[#303030]"
            >
              <option value={5000}>{t('agriMap.within5Km')}</option>
              <option value={10000}>{t('agriMap.within10Km')}</option>
              <option value={25000}>{t('agriMap.within25Km')}</option>
              <option value={50000}>{t('agriMap.within50Km')}</option>
              <option value={100000}>{t('agriMap.within100Km')}</option>
              <option value={200000}>{t('agriMap.within200Km')}</option>
            </select>
            <button
              type="submit"
              disabled={loadingPlaces}
              className="min-h-[38px] max-w-full px-4 py-2 bg-[#F47721] hover:bg-[#d96312] disabled:opacity-60 text-white text-sm font-semibold rounded inline-flex items-center justify-center text-center leading-snug"
            >
              {t('agriMap.findBtn')}
            </button>
          </form>
        </div>

        {/* Service Category Filters (Exact 5 categories) */}
        <div className="flex flex-wrap items-stretch gap-2.5 pt-1">
          {AGRI_CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const active = !customQuery.trim() && selectedCategory.id === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleCategoryClick(cat)}
                className={`flex-auto sm:flex-1 min-w-0 max-w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded text-xs sm:text-sm font-semibold border text-center leading-snug transition-colors ${
                  active
                    ? 'bg-[#17613A] text-white border-[#17613A]'
                    : 'bg-[#F5F8F5] text-[#17613A] border-[#E5E7EB] hover:border-[#17613A]/50'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{t(`agriMap.categories.${cat.id}`)}</span>
              </button>
            );
          })}
        </div>
      </div>

      {errorMsg && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex flex-wrap items-center justify-between gap-3 text-sm text-red-800">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              <TranslatedText text={errorMsg} />
            </span>
          </div>
          <button
            type="button"
            onClick={handleRetrySearch}
            disabled={loadingPlaces}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-red-300 hover:bg-red-100 text-red-800 text-xs font-semibold rounded"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('agriMap.retryBtn')}</span>
          </button>
        </div>
      )}

      {partialWarning && !errorMsg && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-900">
          <span>
            <TranslatedText text={partialWarning} />
          </span>
          <button
            type="button"
            onClick={handleRetrySearch}
            disabled={loadingPlaces}
            className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-amber-300 hover:bg-amber-100 text-amber-900 font-semibold rounded"
          >
            <RefreshCw className="w-3 h-3" aria-hidden="true" />
            <span>{t('agriMap.retryBtn')}</span>
          </button>
        </div>
      )}

      {/* Map + Results Split View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 min-w-0 bg-white border border-[#E5E7EB] rounded-xl p-3">
          <AgriServicesMap
            center={center}
            centerLabel={displayCenterLabel}
            places={translatedPlacesForMap}
            selectedPlaceId={selectedPlaceId}
            onSelectPlace={handleSelectPlaceFromMap}
            onShowRoute={handleShowRoute}
            routeCoordinates={activeRoute?.coordinates || null}
            radiusMeters={radiusMeters}
            heightClassName="h-[440px] sm:h-[540px]"
            zoom={12}
          />
          {activeRoute && (
            <div className="mt-2.5 px-3 py-2 bg-[#F5F8F5] border border-[#E5E7EB] rounded-lg flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#17613A] tabular-nums">
                {t('agriMap.routeSummary', {
                  km: activeRoute.distanceKm.toFixed(1),
                  min: Math.max(1, Math.round(activeRoute.durationMin)),
                })}{' '}
                <span className="font-normal text-[#303030]/70">
                  ({formatRouteProvider(activeRoute.provider)})
                </span>
              </span>
              <button
                type="button"
                onClick={() => setActiveRoute(null)}
                className="text-xs font-semibold text-[#F47721] hover:underline"
              >
                {t('agriMap.clearRoute')}
              </button>
            </div>
          )}
          <div className="mt-2.5 px-1 flex flex-wrap items-center justify-between gap-2 text-xs text-[#303030]/75">
            <span>
              {t('agriMap.centeredOn')}{' '}
              <strong className="text-[#17613A]">{displayCenterLabel}</strong>
            </span>
          </div>
        </div>

        {/* Places Results List */}
        <div className="lg:col-span-5 min-w-0 bg-white border border-[#E5E7EB] rounded-xl p-5">
          <div className="flex items-center justify-between pb-3 border-b border-[#E5E7EB] gap-2">
            <div>
              <h2 className="text-base font-bold text-[#17613A]">
                {customQuery.trim()
                  ? t('agriMap.resultsFor', {
                      query: localizePortalTermsInText(tr(customQuery.trim()), currentLang),
                    })
                  : t(`agriMap.categories.${selectedCategory.id}`)}
              </h2>
              <p className="text-xs text-[#303030]/70">
                {loadingPlaces
                  ? t('agriMap.searchingPlaces')
                  : errorMsg ? (
                      <TranslatedText text={errorMsg} />
                    )
                  : t('agriMap.placesFound', {
                      count: places.length,
                      location: displayCenterLabel,
                    })}
              </p>
            </div>
            {!loadingPlaces && places.length > 0 && (
              <span className="text-[11px] font-semibold text-[#17613A] tabular-nums shrink-0">
                {t('agriMap.showingRange', {
                  start: pageStartIdx + 1,
                  end: Math.min(pageStartIdx + PAGE_SIZE, places.length),
                  total: places.length,
                })}
              </span>
            )}
          </div>

          <div className="mt-3 space-y-3 max-h-[480px] overflow-y-auto pe-1">
            {loadingPlaces ? (
              Array.from({ length: 4 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-24 bg-[#F5F8F5] border border-[#E5E7EB] rounded-lg animate-pulse"
                />
              ))
            ) : errorMsg ? (
              <div className="p-6 text-center bg-red-50/70 rounded-lg border border-red-200 space-y-2.5">
                <p className="text-sm font-semibold text-red-800">
                  <TranslatedText text={errorMsg} />
                </p>
                <button
                  type="button"
                  onClick={handleRetrySearch}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#17613A] hover:bg-[#207747] text-white text-xs font-semibold rounded"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t('agriMap.retryBtn')}</span>
                </button>
              </div>
            ) : places.length === 0 ? (
              <div className="p-6 text-center bg-[#F5F8F5] rounded-lg border border-[#E5E7EB] space-y-3">
                <div>
                  <p className="text-sm font-semibold text-[#17613A]">
                    {t('agriMap.noPlacesTitle')}
                  </p>
                  <p className="mt-1 text-xs text-[#303030]/80">
                    {t('agriMap.noPlacesHint')}
                  </p>
                </div>
                {radiusMeters < 200000 && (
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                    {[50000, 100000, 200000]
                      .filter((r) => r > radiusMeters)
                      .map((nextR) => (
                        <button
                          key={nextR}
                          type="button"
                          onClick={() => handleRadiusChange(nextR)}
                          className="px-3 py-1.5 text-xs font-semibold bg-white border border-[#17613A]/30 hover:bg-[#E6EFE9] text-[#17613A] rounded"
                        >
                          {nextR === 50000
                            ? t('agriMap.within50Km')
                            : nextR === 100000
                            ? t('agriMap.within100Km')
                            : t('agriMap.within200Km')}
                        </button>
                      ))}
                  </div>
                )}
              </div>
            ) : (
              paginatedPlaces.map((place, index) => {
                const selected = selectedPlaceId === place.id;
                const globalNumber = pageStartIdx + index + 1;
                const cleanVillage = place.village ? formatAgriMapLocationDisplay(place.village) : '';
                const cleanDistrict = place.district ? formatAgriMapLocationDisplay(place.district) : '';
                const cleanAddress = formatAgriMapLocationDisplay(place.address);
                const locationMeta = Array.from(
                  new Set(
                    [
                      cleanVillage ? formatAgriMapLocationDisplay(tr(cleanVillage)) : null,
                      cleanDistrict ? formatAgriMapLocationDisplay(tr(cleanDistrict)) : null,
                    ].filter(Boolean) as string[]
                  )
                ).join(' · ');

                return (
                  <div
                    key={place.id}
                    onClick={() => setSelectedPlaceId(place.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedPlaceId(place.id);
                      }
                    }}
                    className={`p-4 rounded-lg border transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#F5F8F5] border-[#F47721] ring-1 ring-[#F47721]/40'
                        : 'bg-white border-[#E5E7EB] hover:border-[#207747]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[11px] font-bold uppercase tracking-wider text-[#F47721]">
                          #{globalNumber} ·{' '}
                          {place.primaryType
                            ? tr(place.primaryType)
                            : t('agriMap.defaultType')}
                        </div>
                        <h3 className="text-sm font-bold text-[#17613A] mt-0.5 leading-snug">
                          {tr(place.name)}
                        </h3>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {typeof place.distanceKm === 'number' && (
                          <span className="text-[11px] font-bold px-2 py-0.5 bg-[#F5F8F5] border border-[#E5E7EB] text-[#17613A] rounded tabular-nums">
                            {place.distanceKm.toFixed(1)} {t('agriMap.kmUnit')}
                          </span>
                        )}
                        {place.source === 'supabase' ? (
                          <span className="text-[10px] font-semibold px-2 py-0.5 bg-[#FFF4EC] text-[#B84D08] border border-[#F47721]/30 rounded">
                            {t('agriMap.supabaseVerified')}
                          </span>
                        ) : (
                          place.businessStatus === 'OPERATIONAL' && (
                            <span className="text-[10px] font-semibold px-2 py-0.5 bg-[#E6EFE9] text-[#17613A] rounded">
                              {t('agriMap.openListing')}
                            </span>
                          )
                        )}
                      </div>
                    </div>

                    <p className="mt-1.5 text-xs text-[#303030]/80 leading-relaxed">
                      {formatAgriMapLocationDisplay(tr(cleanAddress))}
                    </p>

                    {(locationMeta || place.phone) && (
                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#303030]/80">
                        {locationMeta && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-[#207747]" aria-hidden="true" />
                            <span>{locationMeta}</span>
                          </span>
                        )}
                        {place.phone && (
                          <a
                            href={`tel:${place.phone.replace(/\s+/g, '')}`}
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 font-semibold text-[#17613A] hover:text-[#F47721] tabular-nums"
                          >
                            <Phone className="w-3 h-3" aria-hidden="true" />
                            <span>{place.phone}</span>
                          </a>
                        )}
                      </div>
                    )}

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleShowRoute(place);
                        }}
                        disabled={loadingRouteId === place.id}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#17613A] hover:bg-[#207747] disabled:opacity-60 text-white text-xs font-semibold rounded"
                      >
                        <Navigation className="w-3 h-3" aria-hidden="true" />
                        <span>
                          {loadingRouteId === place.id
                            ? t('agriMap.loadingRoute')
                            : t('agriMap.showRoute')}
                        </span>
                      </button>
                      {place.directionsUri && (
                        <a
                          href={place.directionsUri}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#F47721] hover:bg-[#d96312] text-white text-xs font-semibold rounded"
                        >
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                          <span>{t('agriMap.getDirections')}</span>
                        </a>
                      )}
                      {place.osmUri && (
                        <a
                          href={place.osmUri}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#E5E7EB] bg-white hover:bg-[#F5F8F5] text-[#17613A] text-xs font-semibold rounded"
                        >
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                          <span>{t('agriMap.openStreetMap')}</span>
                        </a>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Pagination Controls */}
          {!loadingPlaces && totalPages > 1 && (
            <div className="mt-3 pt-3 border-t border-[#E5E7EB] flex items-center justify-between gap-2 text-xs">
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={safePage <= 1}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[#E5E7EB] rounded bg-[#F5F8F5] hover:bg-[#E6EFE9] disabled:opacity-45 font-semibold text-[#17613A]"
              >
                <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t('agriMap.prevPage')}</span>
              </button>
              <span className="font-semibold text-[#303030]/80 tabular-nums">
                {t('agriMap.pageOf', { page: safePage, totalPages })}
              </span>
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={safePage >= totalPages}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[#E5E7EB] rounded bg-[#F5F8F5] hover:bg-[#E6EFE9] disabled:opacity-45 font-semibold text-[#17613A]"
              >
                <span>{t('agriMap.nextPage')}</span>
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          {/* Optional Supabase Verified Agricultural Service Contribution */}
          <div className="mt-3 pt-3 border-t border-[#E5E7EB]">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowAddForm((v) => !v);
                  setSvcFeedback(null);
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#17613A] hover:text-[#F47721]"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t('agriMap.addVerifiedBtn')}</span>
              </button>
              {svcFeedback && (
                <span className="text-[11px] font-medium text-[#207747]">
                  <TranslatedText text={svcFeedback} />
                </span>
              )}
            </div>

            {showAddForm && (
              <form
                onSubmit={handleSaveVerifiedService}
                className="mt-3 p-3.5 bg-[#F5F8F5] border border-[#E5E7EB] rounded-lg space-y-2.5 text-xs"
              >
                <div className="font-bold text-[#17613A]">{t('agriMap.addVerifiedTitle')}</div>
                {!token ? (
                  <Link
                    to="/login"
                    className="inline-block font-semibold text-[#F47721] underline"
                  >
                    {t('agriMap.loginToAddVerified')}
                  </Link>
                ) : (
                  <>
                    <select
                      value={newSvcCategory}
                      onChange={(e) => setNewSvcCategory(e.target.value)}
                      className="w-full px-2.5 py-1.5 border border-[#E5E7EB] rounded bg-white text-[#303030]"
                    >
                      {AGRI_CATEGORIES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {t(`agriMap.categories.${c.id}`)}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      required
                      value={newSvcName}
                      onChange={(e) => setNewSvcName(e.target.value)}
                      placeholder={t('agriMap.namePlaceholder')}
                      className="w-full px-2.5 py-1.5 border border-[#E5E7EB] rounded bg-white"
                    />
                    <input
                      type="text"
                      required
                      value={newSvcAddress}
                      onChange={(e) => setNewSvcAddress(e.target.value)}
                      placeholder={t('agriMap.addressPlaceholder')}
                      className="w-full px-2.5 py-1.5 border border-[#E5E7EB] rounded bg-white"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={newSvcVillage}
                        onChange={(e) => setNewSvcVillage(e.target.value)}
                        placeholder={t('agriMap.villagePlaceholder')}
                        className="w-full px-2.5 py-1.5 border border-[#E5E7EB] rounded bg-white"
                      />
                      <input
                        type="text"
                        value={newSvcDistrict}
                        onChange={(e) => setNewSvcDistrict(e.target.value)}
                        placeholder={t('agriMap.districtPlaceholder')}
                        className="w-full px-2.5 py-1.5 border border-[#E5E7EB] rounded bg-white"
                      />
                    </div>
                    <input
                      type="text"
                      value={newSvcPhone}
                      onChange={(e) => setNewSvcPhone(e.target.value)}
                      placeholder={t('agriMap.phonePlaceholder')}
                      className="w-full px-2.5 py-1.5 border border-[#E5E7EB] rounded bg-white"
                    />
                    <button
                      type="submit"
                      disabled={savingSvc}
                      className="w-full py-1.5 bg-[#17613A] hover:bg-[#207747] disabled:opacity-60 text-white font-semibold rounded"
                    >
                      {savingSvc ? t('agriMap.savingVerified') : t('agriMap.saveVerifiedBtn')}
                    </button>
                  </>
                )}
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
