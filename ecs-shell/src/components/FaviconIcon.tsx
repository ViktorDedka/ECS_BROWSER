import { useState } from 'react';
import { Globe, Search } from 'lucide-react';
import type { FaviconKey, SearchEngineId } from '../types/browser';

interface FaviconIconProps {
  favicon: FaviconKey;
  faviconUrl?: string;
  className?: string;
}

export function EcsBrandMark({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="1.5"
        y="1.5"
        width="17"
        height="17"
        rx="5"
        fill="var(--bg-surface)"
        stroke="var(--border-strong)"
        strokeWidth="1.25"
      />
      <rect x="5" y="7" width="10" height="1.8" rx="0.9" fill="var(--text-primary)" />
      <rect x="5" y="11" width="6" height="1.8" rx="0.9" fill="var(--text-secondary)" />
      <circle cx="13.8" cy="11.9" r="1.5" fill="var(--accent)" />
    </svg>
  );
}

export function FaviconIcon({ favicon, faviconUrl, className = 'w-3.5 h-3.5' }: FaviconIconProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  if (faviconUrl && /^https?:\/\//i.test(faviconUrl) && failedUrl !== faviconUrl) {
    return (
      <img
        src={faviconUrl}
        alt=""
        aria-hidden="true"
        onError={() => setFailedUrl(faviconUrl)}
        className={`${className} shrink-0 rounded-[3px] object-contain`}
      />
    );
  }
  switch (favicon) {
    case 'ecs':
      return <EcsBrandMark className={className} />;
    case 'electron':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <ellipse
            cx="10"
            cy="10"
            rx="8"
            ry="3.3"
            transform="rotate(30 10 10)"
            stroke="var(--text-primary)"
            strokeWidth="1.3"
          />
          <ellipse
            cx="10"
            cy="10"
            rx="8"
            ry="3.3"
            transform="rotate(150 10 10)"
            stroke="var(--text-secondary)"
            strokeWidth="1.3"
          />
          <circle cx="10" cy="10" r="1.7" fill="var(--accent)" />
        </svg>
      );
    case 'github':
      return (
        <svg viewBox="0 0 20 20" fill="currentColor" className={`${className} text-[var(--text-primary)]`} aria-hidden="true">
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M10 1.8a8.2 8.2 0 00-2.59 15.98c.41.08.56-.18.56-.4v-1.4c-2.28.5-2.76-1.1-2.76-1.1-.37-.95-.91-1.2-.91-1.2-.75-.51.06-.5.06-.5.82.06 1.26.85 1.26.85.73 1.25 1.92.89 2.39.68.07-.53.29-.89.52-1.1-1.82-.2-3.73-.91-3.73-4.05 0-.9.32-1.63.84-2.2-.08-.2-.37-1.04.08-2.17 0 0 .69-.22 2.26.84a7.8 7.8 0 014.12 0c1.57-1.06 2.25-.84 2.25-.84.45 1.13.17 1.97.09 2.17.52.57.84 1.3.84 2.2 0 3.15-1.92 3.84-3.74 4.04.3.25.56.75.56 1.52v2.25c0 .22.15.48.57.4A8.2 8.2 0 0010 1.8z"
          />
        </svg>
      );
    case 'mdn':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <rect x="2" y="2" width="16" height="16" rx="4" fill="var(--bg-hover)" stroke="var(--border-strong)" strokeWidth="1" />
          <path d="M5.5 14L8.5 6H10.1L7.1 14H5.5ZM10.4 14L13.4 6H15L12 14H10.4Z" fill="var(--text-primary)" />
        </svg>
      );
    case 'nodejs':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <path
            d="M10 2l6.9 4v8L10 18l-6.9-4V6L10 2z"
            fill="var(--bg-hover)"
            stroke="var(--text-secondary)"
            strokeWidth="1.25"
            strokeLinejoin="round"
          />
          <path d="M7.6 12.6V7.5l4.8 5V7.4" stroke="var(--accent)" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'figma':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <rect x="5" y="2.5" width="5" height="5" rx="2.5" fill="var(--text-primary)" />
          <rect x="10" y="2.5" width="5" height="5" rx="2.5" fill="var(--accent)" />
          <rect x="5" y="7.5" width="5" height="5" rx="2.5" fill="var(--text-secondary)" />
          <circle cx="12.5" cy="10" r="2.5" fill="var(--accent)" opacity="0.72" />
          <path d="M5 15a2.5 2.5 0 012.5-2.5H10V15a2.5 2.5 0 01-5 0z" fill="var(--text-secondary)" />
        </svg>
      );
    case 'wiki':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <rect x="2" y="2" width="16" height="16" rx="4" fill="var(--bg-hover)" stroke="var(--border-strong)" strokeWidth="1" />
          <path
            d="M4.8 6.5l2.3 7 2-4.8 2 4.8 2.3-7"
            stroke="var(--text-primary)"
            strokeWidth="1.35"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'search':
      return <Search className={`${className} text-[var(--text-secondary)]`} strokeWidth={1.6} aria-hidden="true" />;
    case 'globe':
    default:
      return <Globe className={`${className} text-[var(--text-secondary)]`} strokeWidth={1.5} aria-hidden="true" />;
  }
}

export function SearchEngineIcon({
  engineId,
  className = 'w-3.5 h-3.5',
}: {
  engineId: SearchEngineId;
  className?: string;
}) {
  switch (engineId) {
    case 'duckduckgo':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <circle cx="10" cy="10" r="8.2" fill="#DE5833" />
          <path
            d="M10.4 4.8c2.2 0 3.7 1.5 3.7 3.8 0 1.4-.5 2.7-.5 3.8 0 1.2.4 2.1.4 2.8H7.1c.1-1.3-.3-2.6-.7-4-.3-1.2-.5-2.1-.5-3 0-1.9 1.6-3.4 4.5-3.4z"
            fill="#F8F9FB"
          />
          <path d="M12.2 9.4c1.3.1 2.7.5 3 1.2.2.4-.3 1-1.3 1.2-1 .2-2.2 0-2.5-.5-.3-.5.2-1.9.8-1.9z" fill="#F6B93B" />
          <circle cx="11.4" cy="7.9" r="0.8" fill="#1F242D" />
        </svg>
      );
    case 'google':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <path
            d="M17.4 10.2c0-.6-.05-1.1-.15-1.6H10v3.1h4.15c-.18.95-.72 1.75-1.55 2.3v1.9h2.5c1.46-1.34 2.3-3.32 2.3-5.7z"
            fill="#4285F4"
          />
          <path
            d="M10 17.7c2.08 0 3.82-.7 5.1-1.88l-2.5-1.9c-.68.46-1.56.74-2.6.74-2 0-3.7-1.35-4.3-3.17H3.12v1.98C4.4 16 7 17.7 10 17.7z"
            fill="#34A853"
          />
          <path
            d="M5.7 11.49a4.6 4.6 0 010-2.98V6.53H3.12a7.7 7.7 0 000 6.94l2.58-1.98z"
            fill="#FBBC05"
          />
          <path
            d="M10 5.34c1.13 0 2.15.4 2.95 1.15l2.2-2.2C13.82 3.04 12.08 2.3 10 2.3 7 2.3 4.4 4 3.12 6.53l2.58 1.98C6.3 6.7 8 5.34 10 5.34z"
            fill="#EA4335"
          />
        </svg>
      );
    case 'brave':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <path
            d="M10 2l5.6 1.9 1.2 4.3-1.4 6.2L10 18l-5.4-3.6-1.4-6.2 1.2-4.3L10 2z"
            fill="#FB542B"
          />
          <path
            d="M10 5.1l2.8 1.2-.5 2.4L11 9.5l.6 2.1L10 13.7l-1.6-2.1.6-2.1-1.3-.8-.5-2.4L10 5.1z"
            fill="#FFFFFF"
          />
        </svg>
      );
    case 'yandex':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <circle cx="10" cy="10" r="8.2" fill="#FC3F1D" />
          <path
            d="M11.6 14.8H13V5.2H10.6c-2.2 0-3.5 1.2-3.5 3 0 1.4.7 2.3 1.9 2.9l-2.3 3.7h1.6l2.1-3.4h1.2v3.4zm0-4.6h-.9c-1.3 0-2.1-.6-2.1-1.9 0-1.1.8-1.8 2-1.8h1v3.7z"
            fill="#FFFFFF"
          />
        </svg>
      );
    case 'kagi':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <rect x="2.2" y="2.2" width="15.6" height="15.6" rx="4.2" fill="#2A2F3A" stroke="#FFB319" strokeWidth="1.35" />
          <circle cx="10" cy="10" r="3.4" fill="#FFB319" />
          <path d="M10 4.5v1.6M10 13.9v1.6M4.5 10h1.6M13.9 10h1.6" stroke="#FFB319" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );
    case 'github':
      return <FaviconIcon favicon="github" className={className} />;
    default:
      return <Search className={`${className} text-[var(--text-secondary)]`} strokeWidth={1.6} aria-hidden="true" />;
  }
}
