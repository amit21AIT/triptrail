import React from 'react';
import { Wallet } from 'lucide-react';
import { formatBudgetINR } from '../../types/trip';

interface BudgetRangeSliderProps {
  budget: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  label?: string;
}

export const BudgetRangeSlider: React.FC<BudgetRangeSliderProps> = ({
  budget,
  onChange,
  min = 10000,
  max = 500000,
  step = 5000,
  label = 'Trip Budget'
}) => {
  const safeBudget = Math.max(min, Math.min(max, budget || 50000));
  const percentage = Math.max(0, Math.min(100, ((safeBudget - min) / (max - min)) * 100));

  return (
    <div className="budget-slider-container">
      <div className="budget-header-inline">
        <label className="form-label" style={{ marginBottom: 0 }}>
          <Wallet size={18} /> {label}
        </label>
        <span className="budget-value-badge">
          {formatBudgetINR(safeBudget)}
        </span>
      </div>

      <div className="budget-slider-track-wrap">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={safeBudget}
          onChange={(e) => onChange(Number(e.target.value))}
          className="budget-range-input"
          style={{
            background: `linear-gradient(to right, #ff6b4a 0%, #f59e0b ${percentage}%, var(--bg-surface-hover) ${percentage}%, var(--bg-surface-hover) 100%)`
          }}
          aria-label="Trip budget excluding flight"
        />
        <div className="budget-scale-ticks">
          <span>₹10,000</span>
          <span>₹5,00,000</span>
        </div>
      </div>
    </div>
  );
};
