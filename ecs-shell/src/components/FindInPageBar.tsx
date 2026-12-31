import React, { useEffect, useRef } from 'react';
import { ChevronDown, ChevronUp, X } from 'lucide-react';
import type { LocaleCode, TabLayout } from '../types/browser';
import { getShellStrings } from '../utils/i18n';

interface FindInPageBarProps {
  open: boolean;
  query: string;
  matchCase: boolean;
  activeMatchIndex: number;
  totalMatches: number;
  tabLayout: TabLayout;
  locale: LocaleCode;
  splitViewEnabled?: boolean;
  onQueryChange: (value: string) => void;
  onToggleMatchCase: () => void;
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
}

export function FindInPageBar({
  open,
  query,
  matchCase,
  activeMatchIndex,
  totalMatches,
  tabLayout,
  locale,
  splitViewEnabled = false,
  onQueryChange,
  onToggleMatchCase,
  onPrev,
  onNext,
  onClose,
}: FindInPageBarProps) {
  const t = getShellStrings(locale);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      const id = window.requestAnimationFrame(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      });
      return () => window.cancelAnimationFrame(id);
    }
  }, [open]);

  if (!open) return null;

  const hasQuery = query.trim().length > 0;
  const readout = hasQuery
    ? totalMatches > 0
      ? `${activeMatchIndex + 1} / ${totalMatches}`
      : '0 / 0'
    : '0 / 0';

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (e.shiftKey) onPrev();
      else onNext();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  return (
    <div
      role="dialog"
      aria-label={t.findInPage}
      data-testid="find-in-page-bar"
      onMouseDown={(e) => e.stopPropagation()}
      className={`pixel-popover ecs-popover-enter fixed right-3 z-50 flex h-[40px] w-[364px] max-w-[calc(100vw-24px)] items-center gap-1.5 px-2 text-[#F4ECDC] focus-within:border-[#B00203] ${
        tabLayout === 'vertical'
          ? splitViewEnabled
            ? 'top-[86px]'
            : 'top-[54px]'
          : splitViewEnabled
            ? 'top-[128px]'
            : 'top-[96px]'
      }`}
    >
      <input
        ref={inputRef}
        type="text"
        value={query}
        onChange={(e) => onQueryChange(e.target.value)}
        onKeyDown={handleKeyDown}
        spellCheck={false}
        autoComplete="off"
        aria-label={t.findInPage}
        placeholder={t.findInPage}
        data-testid="find-in-page-input"
        className="ecs-bare-input min-w-0 flex-1 bg-transparent px-1 font-mono text-[12px] text-[#F4ECDC] outline-none placeholder:text-[#8C8478] caret-[#F2C811]"
      />

      <span
        data-testid="find-in-page-count"
        className={`shrink-0 px-1 font-mono text-[11px] font-bold tabular-nums ${
          hasQuery && totalMatches === 0 ? 'text-[#FF3B2F]' : 'text-[#CFC6B4]'
        }`}
      >
        {readout}
      </span>

      <div className="h-[16px] w-px shrink-0 bg-[rgba(244,236,220,0.14)]" aria-hidden="true" />

      <button
        type="button"
        onClick={onToggleMatchCase}
        aria-pressed={matchCase}
        aria-label={t.matchCase}
        title={t.matchCase}
        className={`ecs-btn-anim pixel-btn-sm flex h-[24px] w-[26px] shrink-0 items-center justify-center font-mono text-[11px] font-bold ${
          matchCase
            ? 'bg-[#B00203] text-[#F4ECDC]'
            : 'text-[#CFC6B4] hover:bg-[rgb(79,18,32)] hover:text-[#F4ECDC]'
        }`}
      >
        Aa
      </button>

      <button
        type="button"
        onClick={onPrev}
        disabled={totalMatches === 0}
        aria-label={t.prevMatch}
        title={`${t.prevMatch} (Shift+Enter)`}
        className={`ecs-btn-anim ecs-icon-pop pixel-btn-sm flex h-[24px] w-[24px] shrink-0 items-center justify-center ${
          totalMatches > 0
            ? 'text-[#CFC6B4] hover:bg-[rgb(79,18,32)] hover:text-[#F4ECDC]'
            : 'cursor-default text-[#4C4641]'
        }`}
      >
        <ChevronUp className="h-3.5 w-3.5" strokeWidth={2.2} />
      </button>

      <button
        type="button"
        onClick={onNext}
        disabled={totalMatches === 0}
        aria-label={t.nextMatch}
        title={`${t.nextMatch} (Enter)`}
        className={`ecs-btn-anim ecs-icon-pop pixel-btn-sm flex h-[24px] w-[24px] shrink-0 items-center justify-center ${
          totalMatches > 0
            ? 'text-[#CFC6B4] hover:bg-[rgb(79,18,32)] hover:text-[#F4ECDC]'
            : 'cursor-default text-[#4C4641]'
        }`}
      >
        <ChevronDown className="h-3.5 w-3.5" strokeWidth={2.2} />
      </button>

      <button
        type="button"
        onClick={onClose}
        aria-label={t.closeFindBar}
        title={`${t.close} (Esc)`}
        className="ecs-btn-anim ecs-x-spin pixel-btn-sm flex h-[24px] w-[24px] shrink-0 items-center justify-center text-[#8C8478] hover:bg-[#B00203] hover:text-[#F4ECDC]"
      >
        <X className="h-3.5 w-3.5" strokeWidth={2.2} />
      </button>
    </div>
  );
}
