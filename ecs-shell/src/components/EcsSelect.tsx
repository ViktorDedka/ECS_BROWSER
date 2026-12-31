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
        className={`ecs-btn-anim flex w-full items-center justify-between gap-2 border font-mono text-left outline-none transition-colors ${
          isSmall ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1.5 text-[11.5px]'
        } ${
          open
            ? 'border-[#B00203] bg-[#1A1715] text-[#F4ECDC]'
            : 'border-[#2A2522] bg-[#070606] text-[#F4ECDC] hover:border-[#B00203] focus-visible:border-[#B00203]'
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
          className={`h-3.5 w-3.5 shrink-0 text-[#8C8478] transition-transform duration-150 ${
            open ? 'rotate-180 text-[#FF3B2F]' : ''
          }`}
          strokeWidth={2.2}
        />
      </button>

      {open && (
        <div
          ref={listRef}
          role="listbox"
          aria-label={ariaLabel}
          data-testid={testId ? `${testId}-listbox` : undefined}
          className={`pixel-popover ecs-popover-enter pixel-scroll absolute z-[80] max-h-[320px] min-w-full w-max max-w-[320px] overflow-y-auto overflow-x-hidden p-1 pr-1.5 ${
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
                className={`ecs-menu-row flex w-full items-center gap-2 px-2.5 py-1.5 text-left font-mono ${
                  isSmall ? 'text-[11px]' : 'text-[11.5px]'
                } ${
                  isSelected || isActive
                    ? 'bg-[rgb(79,18,32)] text-[#F4ECDC]'
                    : 'text-[#CFC6B4] hover:bg-[rgb(79,18,32)] hover:text-[#F4ECDC]'
                }`}
              >
                {opt.icon && (
                  <span className="flex h-3.5 w-3.5 shrink-0 items-center justify-center">
                    {opt.icon}
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className={`block truncate ${isSelected ? 'font-bold text-[#F4ECDC]' : ''}`}>
                    {opt.label}
                  </span>
                  {opt.description && (
                    <span className="block truncate text-[10px] text-[#8C8478]">
                      {opt.description}
                    </span>
                  )}
                </span>
                {isSelected && (
                  <Check className="h-3.5 w-3.5 shrink-0 text-[#FF3B2F]" strokeWidth={2.5} />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
