import React from 'react';
import { RefreshCw, Edit3, X, AlertCircle, Sparkles, Key } from 'lucide-react';
import { formatBudgetINR } from '../types/trip';

interface AIFailureModalProps {
  isOpen: boolean;
  destination: string;
  daysCount: number;
  partyType: string;
  budget: number;
  errorMessage?: string;
  onRetry: () => void;
  onUseCurated: () => void;
  onBlankCanvas: () => void;
  onConfigureApiKey?: () => void;
  onClose: () => void;
}

export const AIFailureModal: React.FC<AIFailureModalProps> = ({
  isOpen,
  destination,
  daysCount,
  partyType,
  budget,
  errorMessage,
  onRetry,
  onUseCurated,
  onBlankCanvas,
  onConfigureApiKey,
  onClose
}) => {
  if (!isOpen) return null;

  const isQuotaError = errorMessage?.includes('429') ||
    errorMessage?.toLowerCase().includes('quota') ||
    errorMessage?.toLowerCase().includes('rate') ||
    errorMessage?.toLowerCase().includes('resource_exhausted');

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
              <AlertCircle size={22} color="var(--accent-sunset)" />
            </div>
            <div>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                {isQuotaError ? 'Gemini AI Rate Limit / Quota (429)' : 'AI Service Busy'}
              </h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: '0.2rem 0 0 0' }}>
                {destination} • {daysCount} Days • <span style={{ textTransform: 'capitalize' }}>{partyType}</span> • {formatBudgetINR(budget)}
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
            marginBottom: '1.3rem',
            fontSize: '0.85rem',
            lineHeight: '1.55',
            color: 'var(--text-secondary)'
          }}
        >
          {isQuotaError ? (
            <div>
              <p style={{ margin: '0 0 0.5rem 0' }}>
                Google Gemini API returned <strong>429 Resource Exhausted</strong>.
              </p>
              <ul style={{ margin: '0 0 0.5rem 1.2rem', padding: 0, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                <li>If you recently added credits, verify your key is generated from your <strong>billed Google Cloud project</strong> in Google AI Studio.</li>
                <li>You may have hit the temporary requests-per-minute (RPM) burst threshold. Waiting a few seconds and clicking <strong>Retry</strong> will usually succeed.</li>
              </ul>
            </div>
          ) : (
            <span>
              The AI model endpoint took longer to respond or is experiencing high traffic. Choose how you would like to proceed below.
            </span>
          )}
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
          <button
            type="button"
            className="btn btn-primary"
            onClick={onUseCurated}
            style={{
              padding: '0.72rem 1.25rem',
              fontWeight: 800,
              fontSize: '0.9rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem'
            }}
          >
            <Sparkles size={16} />
            <span>Load Curated {destination} Blueprints</span>
          </button>

          <div className="modal-form-grid-2" style={{ gap: '0.65rem', marginBottom: 0 }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onRetry}
              style={{
                padding: '0.65rem 0.85rem',
                fontWeight: 700,
                fontSize: '0.84rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.4rem'
              }}
            >
              <RefreshCw size={14} />
              <span>Retry AI</span>
            </button>

            {onConfigureApiKey ? (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={onConfigureApiKey}
                style={{
                  padding: '0.65rem 0.85rem',
                  fontWeight: 700,
                  fontSize: '0.84rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.4rem'
                }}
              >
                <Key size={14} />
                <span>Check API Key</span>
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={onBlankCanvas}
                style={{
                  padding: '0.65rem 0.85rem',
                  fontWeight: 700,
                  fontSize: '0.84rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.4rem'
                }}
              >
                <Edit3 size={14} />
                <span>Blank Canvas</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
