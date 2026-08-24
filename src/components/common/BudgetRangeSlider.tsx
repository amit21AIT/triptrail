import React from 'react';
import { Wallet } from 'lucide-react';
import { formatCurrency, formatBudgetCompact, getCurrencyBudgetConfig } from '../../types/trip';

interface BudgetRangeSliderProps {
  budget: number;
  onChange: (value: number) => void;
  currency?: string;
  min?: number;
  max?: number;
  step?: number;
  label?: string;
}

export const BudgetRangeSlider: React.FC<BudgetRangeSliderProps> = ({
  budget,
  onChange,
  currency = 'INR',
  min,
  max,
  step,
  label = 'Trip Budget'
}) => {
  const config = getCurrencyBudgetConfig(currency);
  const effectiveMin = min ?? config.min;
  const effectiveMax = max ?? config.max;
  const effectiveStep = step ?? config.step;

  const safeBudget = Math.max(effectiveMin, Math.min(effectiveMax, budget || config.defaultBudget));
  const percentage = Math.max(0, Math.min(100, ((safeBudget - effectiveMin) / (effectiveMax - effectiveMin)) * 100));

  return (
    <div className="budget-slider-container">
      <div className="budget-header-inline">
        <label className="form-label" style={{ marginBottom: 0 }}>
          <Wallet size={18} /> {label}
        </label>
        <span className="budget-value-badge">
          {formatCurrency(safeBudget, currency)}
        </span>
      </div>

      <div className="budget-slider-track-wrap">
        <input
          type="range"
          min={effectiveMin}
          max={effectiveMax}
          step={effectiveStep}
          value={safeBudget}
          onChange={(e) => onChange(Number(e.target.value))}
          className="budget-range-input"
          style={{
            background: `linear-gradient(to right, #ff6b4a 0%, #f59e0b ${percentage}%, var(--bg-surface-hover) ${percentage}%, var(--bg-surface-hover) 100%)`
          }}
          aria-label="Trip budget excluding flight"
        />
        <div className="budget-scale-ticks">
          <span>{formatBudgetCompact(effectiveMin, currency)}</span>
          <span>{formatBudgetCompact(effectiveMax, currency)}</span>
        </div>
      </div>
    </div>
  );
};
