import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

export interface EcsSelectOption<T extends string | number = string> {
  value: T;
  label: string;
  description?: string;
  icon?: React.ReactNode;
}

interface EcsSelectProps<T extends string | number = string> {
  value: T;
  options: EcsSelectOption<T>[];
  onChange: (value: T) => void;
  ariaLabel: string;
  testId?: string;
  size?: 'sm' | 'md';
  minWidthClassName?: string;
  align?: 'left' | 'right';
}

export function EcsSelect<T extends string | number = string>({
  value,
  options,
  onChange,
  ariaLabel,
  testId,
  size = 'md',
  minWidthClassName = 'min-w-[180px]',
  align = 'right',
}: EcsSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const [openUp, setOpenUp] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );
  const selectedOption = options[selectedIndex];

  useEffect(() => {
    if (!open) return;
    setActiveIndex(selectedIndex);

    const rect = containerRef.current?.getBoundingClientRect();
    if (rect) {
      const spaceBelow = window.innerHeight - rect.bottom;
      setOpenUp(spaceBelow < 220 && rect.top > spaceBelow);
    }

    const handleMouseDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    };
    window.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [open, selectedIndex]);

  useEffect(() => {
    if (!open) return;
    const activeEl = listRef.current?.querySelector(`[data-option-index="${activeIndex}"]`);
    if (activeEl instanceof HTMLElement) {
      activeEl.scrollIntoView({ block: 'nearest' });
    }
  }, [open, activeIndex]);

  const commit = (idx: number) => {
    const opt = options[idx];
    if (opt) {
      onChange(opt.value);
    }
    setOpen(false);
  };

  const handleButtonKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setOpen(true);
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % options.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + options.length) % options.length);
    } else if (e.key === 'Home') {
      e.preventDefault();
      setActiveIndex(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      setActiveIndex(options.length - 1);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      commit(activeIndex);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
    }
  };

  const isSmall = size === 'sm';

  return (
    <div ref={containerRef} className={`relative inline-block ${minWidthClassName}`}>
      <button
        type="button"
        data-testid={testId}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        onKeyDown={handleButtonKeyDown}
        className={`ecs-btn-anim flex w-full items-center justify-between gap-2 rounded-[7px] border text-left outline-none ${
          isSmall ? 'px-2.5 py-1 text-[12px]' : 'px-3 py-1.5 text-[13px]'
        } ${
          open
            ? 'border-[var(--border-strong)] bg-[var(--bg-hover)] text-[var(--text-primary)]'
            : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:border-[var(--border-strong)] focus-visible:border-[var(--border-strong)]'
        }`}
      >
        <span className="flex min-w-0 items-center gap-2">
          {selectedOption?.icon && (
            <span className="flex h-3.5 w-3.5 shrink-0 items-center justify-center">
              {selectedOption.icon}
            </span>
          )}
          <span className="truncate">{selectedOption?.label ?? String(value)}</span>
        </span>
        <ChevronDown
          aria-hidden="true"
          className={`h-3.5 w-3.5 shrink-0 text-[var(--text-muted)] transition-transform duration-150 ${
            open ? 'rotate-180 text-[var(--text-secondary)]' : ''
          }`}
          strokeWidth={1.6}
        />
      </button>

      {open && (
        <div
          ref={listRef}
          role="listbox"
          aria-label={ariaLabel}
          data-testid={testId ? `${testId}-listbox` : undefined}
          className={`ecs-popover ecs-popover-enter ecs-scroll absolute z-[80] max-h-[300px] min-w-full w-max max-w-[320px] overflow-y-auto overflow-x-hidden rounded-[10px] p-1 ${
            align === 'right' ? 'right-0' : 'left-0'
          } ${openUp ? 'bottom-[calc(100%+4px)]' : 'top-[calc(100%+4px)]'}`}
        >
          {options.map((opt, idx) => {
            const isSelected = opt.value === value;
            const isActive = idx === activeIndex;
            return (
              <button
                key={String(opt.value)}
                type="button"
                role="option"
                data-option-index={idx}
                aria-selected={isSelected}
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => commit(idx)}
                className={`ecs-menu-row flex w-full items-center gap-2 px-2.5 py-1.5 text-left ${
                  isSmall ? 'text-[12px]' : 'text-[13px]'
                } ${
                  isSelected || isActive
                    ? 'bg-[var(--bg-hover)] text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                }`}
              >
                {opt.icon && (
                  <span className="flex h-3.5 w-3.5 shrink-0 items-center justify-center">
                    {opt.icon}
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className={`block truncate ${isSelected ? 'font-medium text-[var(--text-primary)]' : ''}`}>
                    {opt.label}
                  </span>
                  {opt.description && (
                    <span className="block truncate text-[11.5px] text-[var(--text-muted)]">
                      {opt.description}
                    </span>
                  )}
                </span>
                {isSelected && (
                  <Check className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" strokeWidth={1.8} />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
