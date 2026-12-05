import React from 'react';

export interface ModalProgressBarProps {
  current?: number;
  total?: number;
  percent?: number;
  barColorClass?: string;
  label?: string;
}

export const ModalProgressBar: React.FC<ModalProgressBarProps> = ({
  current,
  total,
  percent,
  barColorClass,
  label,
}) => {
  const hasSteps = typeof current === 'number' && typeof total === 'number' && total > 0;
  const computedPercent = hasSteps ? (current / total) * 100 : (percent ?? 0);
  const clampedPercent = Math.max(0, Math.min(100, computedPercent));
  const valueMax = hasSteps ? total : 100;
  const valueNow = hasSteps ? current : Math.round(clampedPercent);

  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={valueMax}
      aria-valuenow={valueNow}
      aria-valuetext={label}
      aria-label={label ?? 'Step progress'}
      className="h-[10px] w-full bg-citizen-border shrink-0 overflow-hidden"
    >
      {hasSteps && <span className="sr-only">{`${current}/${total}`}</span>}
      <div
        className={`h-full transition-all duration-200 ${barColorClass ?? 'bg-citizen-primary'}`}
        style={{ width: `${clampedPercent}%` }}
      />
    </div>
  );
};
