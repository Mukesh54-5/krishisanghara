const VALID_FALLBACK_SECTIONS = new Set([
  'crop',
  'soil',
  'animal',
  'organic',
  'inorganic',
  'technology',
]);

export function getFallbackImageForSection(section?: string | null): string {
  const normalized = (section || '').trim().toLowerCase();
  if (VALID_FALLBACK_SECTIONS.has(normalized)) {
    return `/assets/fallbacks/${normalized}.svg`;
  }
  return '/assets/fallbacks/default.svg';
}

export function resolveAgricultureImageUrl(rawUrl?: string | null): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;

  let cleaned = rawUrl.trim().replace(/\\/g, '/');
  if (!cleaned) return null;

  if (
    cleaned.startsWith('https://') ||
    cleaned.startsWith('http://') ||
    cleaned.startsWith('data:image/')
  ) {
    return cleaned;
  }

  // Normalize missing leading slash on local or storage paths
  if (
    cleaned.startsWith('src/assets/') ||
    cleaned.startsWith('assets/') ||
    cleaned.startsWith('storage/v1/object/')
  ) {
    cleaned = `/${cleaned}`;
  }

  // Ensure paths without leading slash still resolve from root
  if (!cleaned.startsWith('/')) {
    cleaned = `/${cleaned}`;
  }

  return cleaned;
}
