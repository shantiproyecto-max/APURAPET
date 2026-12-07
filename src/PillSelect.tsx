import React from "react";

export interface PillSelectOption<T extends string = string> {
  value: T;
  label: string;
}

interface PillSelectProps<T extends string> {
  ariaLabel?: string;
  className?: string;
  value: T;
  options: readonly PillSelectOption<T>[];
  onChange: (nextValue: T) => void;
}

export function PillSelect<T extends string>({
  ariaLabel,
  className = "",
  value,
  options,
  onChange,
}: PillSelectProps<T>) {
  const selectedLabel =
    options.find((option) => option.value === value)?.label ?? options[0]?.label ?? "";

  return (
    <span className={`pill-select ${className}`.trim()}>
      <span className="pill-select-value" aria-hidden="true">
        {selectedLabel}
      </span>
      <svg className="pill-select-arrow" viewBox="0 0 12 8" fill="none" aria-hidden="true">
        <path
          d="M1.5 1.75L6 6.25L10.5 1.75"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <select
        aria-label={ariaLabel}
        value={value}
        onChange={(event) => onChange(event.target.value as T)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </span>
  );
}

export default PillSelect;
