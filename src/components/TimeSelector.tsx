import { useId } from 'react';
import { DAY_END_MINUTES } from '../constants';
import { minutesToLabel } from '../time';

interface TimeSelectorProps {
  label: string;
  value: number;
  onChange: (v: number) => void;
}

/**
 * A numeric input for a time in minutes from midnight (0–1440).
 * The raw value is passed through unchanged: an empty or non-numeric entry
 * becomes NaN and an out-of-range entry is NOT clamped, so the checker's
 * validation (validation.ts) rejects it with a visible INVALID_INPUT message
 * instead of silently checking a different interval than the user typed.
 */
export default function TimeSelector({ label, value, onChange }: TimeSelectorProps) {
  const inputId = useId();

  const handleChange = (raw: string) => {
    onChange(raw.trim() === '' ? Number.NaN : Number(raw));
  };

  const inRange = Number.isFinite(value) && value >= 0 && value <= DAY_END_MINUTES;

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={inputId} className="text-sm font-medium text-slate-600">
        {label}
      </label>
      <input
        id={inputId}
        type="number"
        inputMode="numeric"
        min={0}
        max={DAY_END_MINUTES}
        step={1}
        value={Number.isFinite(value) ? value : ''}
        onChange={(e) => handleChange(e.target.value)}
        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
      />
      <span className="text-xs text-slate-400">{inRange ? minutesToLabel(value) : 'Enter 0–1440'}</span>
    </div>
  );
}
