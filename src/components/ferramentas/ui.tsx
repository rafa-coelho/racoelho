'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { cardClasses, Eyebrow } from '@/components/rc';

// Peças comuns dos simuladores.

export const TICK_MS = 100;

// Relógio da simulação: chama `onTick` a cada TICK_MS enquanto `running`.
export function useTicker(running: boolean, onTick: () => void) {
  const callback = useRef(onTick);
  callback.current = onTick;

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => callback.current(), TICK_MS);
    return () => window.clearInterval(id);
  }, [running]);
}

export function Panel({ title, children, className }: { title?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cardClasses({ className: cn('min-w-0 p-3.5 md:p-5', className) })}>
      {title && <Eyebrow className="mb-3 block">{title}</Eyebrow>}
      {children}
    </div>
  );
}

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  display,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  display: string;
  onChange: (value: number) => void;
}) {
  return (
    <label className="block min-w-0">
      <span className="flex items-baseline justify-between gap-2 text-[13.5px] text-rc-ink-3">
        <span>{label}</span>
        <span className="whitespace-nowrap font-mono text-[12px] text-rc-ink">{display}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-9 w-full cursor-pointer accent-[#2f6bff]"
      />
    </label>
  );
}

export function Toggle({ label, checked, onChange }: { label: ReactNode; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 text-[14px] text-rc-ink-2">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="h-5 w-5 shrink-0 accent-[#2f6bff]" />
      <span>{label}</span>
    </label>
  );
}

const statTones = {
  neutral: 'text-rc-ink',
  green: 'text-rc-green',
  amber: 'text-rc-amber',
  red: 'text-rc-red',
  blue: 'text-rc-blue-soft',
};

export function Stat({ label, value, tone = 'neutral' }: { label: string; value: ReactNode; tone?: keyof typeof statTones }) {
  return (
    <div className="min-w-0 rounded-[11px] border border-rc-border-card bg-rc-sunken px-3 py-2.5">
      <div className={cn('font-mono text-[18px] tabular-nums', statTones[tone])}>{value}</div>
      <div className="mt-0.5 text-[12px] leading-tight text-rc-ink-5">{label}</div>
    </div>
  );
}

export function EventLog({ entries }: { entries: { id: number; text: string }[] }) {
  return (
    <ul className="h-40 overflow-y-auto font-mono text-[11.5px] leading-[1.7] text-rc-ink-4">
      {entries.length === 0 && <li>nada aconteceu ainda</li>}
      {entries.map((entry) => (
        <li key={entry.id} className="break-words">
          {entry.text}
        </li>
      ))}
    </ul>
  );
}

export const seconds = (ms: number) => `${(ms / 1000).toFixed(1).replace('.', ',')}s`;
