import type { ReactNode } from "react";

export type SegmentedOption<T extends string> = {
  value: T;
  /** What the button shows. */
  label: ReactNode;
  /** The button's accessible name, when `label` alone doesn't say it (an abbreviation, an icon). */
  name?: string;
};

/**
 * The site's switch group (`.segmented`): a labelled group of toggle buttons,
 * the chosen one `aria-pressed`. `plain` drops the frame, for a switch that
 * sits in a bar (`.segmented-plain`, e.g. a code frame's package managers);
 * `compact` tightens the buttons for a toolbar (`.segmented-compact`).
 */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  plain = false,
  compact = false,
  className = "",
}: {
  label: string;
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  plain?: boolean;
  compact?: boolean;
  className?: string;
}) {
  return (
    <div role="group" aria-label={label} className={`segmented ${plain ? "segmented-plain" : ""} ${compact ? "segmented-compact" : ""} ${className}`}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          aria-label={option.name}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
