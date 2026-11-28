import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Sprout } from 'lucide-react';
import {
  getFallbackImageForSection,
  resolveAgricultureImageUrl,
} from '../utils/agricultureImage';

interface AgricultureImageProps {
  src?: string | null;
  section?: string | null;
  alt: string;
  className?: string;
  loading?: 'lazy' | 'eager';
  FallbackIcon?: React.ComponentType<{ className?: string }>;
  fallbackTitle?: string;
}

export const AgricultureImage: React.FC<AgricultureImageProps> = ({
  src,
  section,
  alt,
  className = 'w-full h-full object-cover',
  loading = 'lazy',
  FallbackIcon = Sprout,
  fallbackTitle,
}) => {
  const primarySrc = useMemo(() => resolveAgricultureImageUrl(src), [src]);
  const fallbackSrc = useMemo(() => getFallbackImageForSection(section), [section]);

  const [stage, setStage] = useState<'primary' | 'fallback' | 'icon'>(() =>
    primarySrc ? 'primary' : 'fallback'
  );
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    setStage(primarySrc ? 'primary' : 'fallback');
  }, [primarySrc, fallbackSrc]);

  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth === 0) {
      setStage((prev) => (prev === 'primary' ? 'fallback' : 'icon'));
    }
  }, [stage, primarySrc, fallbackSrc]);

  if (stage === 'icon') {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center p-2 text-center bg-gradient-to-br from-[#F5F8F5] to-[#E6EFE9]">
        <FallbackIcon className="w-7 h-7 text-[#17613A]" aria-hidden="true" />
        {fallbackTitle && (
          <span className="mt-1.5 text-xs font-bold text-[#17613A] leading-snug line-clamp-2">
            {fallbackTitle}
          </span>
        )}
      </div>
    );
  }

  const activeSrc = stage === 'primary' && primarySrc ? primarySrc : fallbackSrc;

  return (
    <img
      ref={imgRef}
      src={activeSrc}
      alt={alt}
      loading={loading}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => {
        setStage((prev) => (prev === 'primary' ? 'fallback' : 'icon'));
      }}
      className={className}
    />
  );
};
