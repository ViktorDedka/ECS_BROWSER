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
      className={`ecs-popover ecs-popover-enter fixed right-3 z-50 flex h-[40px] w-[356px] max-w-[calc(100vw-24px)] items-center gap-1 rounded-[10px] px-2.5 text-[var(--text-primary)] ${
        tabLayout === 'vertical'
          ? splitViewEnabled
            ? 'top-[82px]'
            : 'top-[52px]'
          : splitViewEnabled
            ? 'top-[122px]'
            : 'top-[92px]'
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
        className="ecs-bare-input min-w-0 flex-1 bg-transparent px-1 text-[13px] text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] caret-[var(--text-primary)]"
      />

      <span
        data-testid="find-in-page-count"
        className={`shrink-0 px-1 font-mono text-[11.5px] tabular-nums ${
          hasQuery && totalMatches === 0 ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
        }`}
      >
        {readout}
      </span>

      <div className="mx-0.5 h-[16px] w-px shrink-0 bg-[var(--border-subtle)]" aria-hidden="true" />

      <button
        type="button"
        onClick={onToggleMatchCase}
        aria-pressed={matchCase}
        aria-label={t.matchCase}
        title={t.matchCase}
        className={`ecs-btn-anim flex h-[26px] w-[28px] shrink-0 items-center justify-center rounded-[6px] font-mono text-[11.5px] font-medium ${
          matchCase
            ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
            : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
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
        className={`ecs-btn-anim flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-[6px] ${
          totalMatches > 0
            ? 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
            : 'cursor-default text-[var(--text-muted)] opacity-45'
        }`}
      >
        <ChevronUp className="h-3.5 w-3.5" strokeWidth={1.6} />
      </button>

      <button
        type="button"
        onClick={onNext}
        disabled={totalMatches === 0}
        aria-label={t.nextMatch}
        title={`${t.nextMatch} (Enter)`}
        className={`ecs-btn-anim flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-[6px] ${
          totalMatches > 0
            ? 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
            : 'cursor-default text-[var(--text-muted)] opacity-45'
        }`}
      >
        <ChevronDown className="h-3.5 w-3.5" strokeWidth={1.6} />
      </button>

      <button
        type="button"
        onClick={onClose}
        aria-label={t.closeFindBar}
        title={`${t.close} (Esc)`}
        className="ecs-btn-anim flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-[6px] text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
      >
        <X className="h-3.5 w-3.5" strokeWidth={1.6} />
      </button>
    </div>
  );
}
