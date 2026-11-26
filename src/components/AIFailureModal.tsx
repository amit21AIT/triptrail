import React from 'react';
import { RefreshCw, Edit3, X, Sparkles } from 'lucide-react';
import { formatCurrency } from '../types/trip';

interface AIFailureModalProps {
  isOpen: boolean;
  destination: string;
  daysCount: number;
  partyType: string;
  budget: number;
  currency?: string;
  errorMessage?: string;
  onRetry: () => void;
  onBlankCanvas: () => void;
  onClose: () => void;
}

export const AIFailureModal: React.FC<AIFailureModalProps> = ({
  isOpen,
  destination,
  daysCount,
  partyType,
  budget,
  currency = 'INR',
  errorMessage,
  onRetry,
  onBlankCanvas,
  onClose
}) => {
  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" style={{ zIndex: 1250, backdropFilter: 'blur(10px)' }}>
      <div
        className="modal-content"
        style={{
          maxWidth: '490px',
          width: '90%',
          padding: '2.2rem 2rem 1.8rem',
          borderRadius: 'var(--radius-xl)',
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-medium)',
          boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.6)'
        }}
      >
        {/* Top Header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '1.2rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '50%',
                background: 'rgba(255, 107, 74, 0.12)',
                border: '1px solid rgba(255, 107, 74, 0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
            >
              <Sparkles size={22} color="var(--accent-sunset)" />
            </div>
            <div>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                AI Generation Busy
              </h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: '0.2rem 0 0 0' }}>
                {destination} • {daysCount} Days • <span style={{ textTransform: 'capitalize' }}>{partyType}</span> • {formatCurrency(budget, currency)}
              </p>
            </div>
          </div>

          <button className="modal-close-btn" onClick={onClose} title="Close">
            <X size={16} />
          </button>
        </div>

        {/* Message */}
        <div
          style={{
            background: 'var(--bg-surface-elevated)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-md)',
            padding: '1rem 1.1rem',
            marginBottom: '1.4rem',
            fontSize: '0.85rem',
            lineHeight: '1.55',
            color: 'var(--text-secondary)'
          }}
        >
          <span>
            {errorMessage || 'The AI engine is experiencing high traffic or took longer to generate live routes. You can retry the AI generation in a moment, or jump straight into the blank canvas.'}
          </span>
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <button
            type="button"
            className="btn btn-primary"
            onClick={onRetry}
            style={{
              padding: '0.85rem 1.25rem',
              fontWeight: 800,
              fontSize: '0.92rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
              width: '100%'
            }}
          >
            <RefreshCw size={16} />
            <span>Retry AI Generation</span>
          </button>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={onBlankCanvas}
            style={{
              padding: '0.8rem 1.25rem',
              fontWeight: 700,
              fontSize: '0.88rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
              width: '100%'
            }}
          >
            <Edit3 size={15} />
            <span>Blank Canvas</span>
          </button>
        </div>
      </div>
    </div>
  );
};
