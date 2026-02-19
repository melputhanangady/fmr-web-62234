import React from 'react';

const TIMELINE_LABELS = [
  'Within a year',
  '1 year',
  '2 years',
  '3+ years',
];

/** Map marriageTimelineYears (0, 1, 1.5, 2, … 6) to segment index 0–3. */
function valueToSegmentIndex(value: number): number {
  if (value >= 3) return 3;
  return Math.min(3, Math.floor(value));
}

interface MarriageTimelineVisualProps {
  /** From profile.preferences.marriageTimelineYears */
  value: number | undefined | null;
  className?: string;
}

/**
 * Read-only timeline visualization for “Intending to marry” (marriage timeline).
 * Renders a horizontal scale with segments; the user’s value is highlighted.
 */
const MarriageTimelineVisual: React.FC<MarriageTimelineVisualProps> = ({ value, className = '' }) => {
  if (value === undefined || value === null) return null;

  const activeIndex = valueToSegmentIndex(value);

  return (
    <div className={`space-y-3 w-full min-w-0 max-w-full overflow-x-auto ${className}`}>
      <p className="text-sm font-medium text-muted-foreground">Intending to marry</p>
      <div className="flex flex-col gap-3 w-full min-w-[320px]">
        {/* Timeline track: segments */}
        <div className="flex w-full min-w-0 rounded-full overflow-hidden bg-muted/60 h-3">
          {TIMELINE_LABELS.map((_, index) => (
            <div
              key={index}
              className="flex-1 min-w-0 transition-colors"
              style={{
                backgroundColor: index === activeIndex ? 'hsl(var(--primary))' : undefined,
                opacity: index === activeIndex ? 1 : 0.25,
              }}
              title={TIMELINE_LABELS[index]}
            />
          ))}
        </div>
        {/* Labels under the track: one per segment, centered, can wrap */}
        <div className="flex w-full min-w-0">
          {TIMELINE_LABELS.map((label, index) => (
            <div
              key={index}
              className="flex-1 min-w-0 flex justify-center px-0.5"
              style={{ minWidth: 0 }}
            >
              <span
                className={`text-xs font-medium text-center break-words line-clamp-2 ${
                  index === activeIndex ? 'text-primary' : 'text-muted-foreground'
                }`}
                title={label}
              >
                {label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default MarriageTimelineVisual;
