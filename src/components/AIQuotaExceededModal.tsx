import React from 'react';
import { Sparkles, X } from 'lucide-react';

export interface AIQuotaExceededModalProps {
  isOpen: boolean;
  destination: string;
  onClose: () => void;
  onUseCurated: () => void;
  onSelfPlan: () => void;
}

export const AIQuotaExceededModal: React.FC<AIQuotaExceededModalProps> = ({
  isOpen,
  destination,
  onClose,
  onUseCurated,
  onSelfPlan
}) => {
  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" style={{ zIndex: 9999 }}>
      <div
        className="modal-content"
        style={{
          maxWidth: '560px',
          textAlign: 'center',
          padding: '2.5rem 2rem',
          borderRadius: 'var(--radius-xl)',
          background: 'var(--bg-surface-elevated)',
          border: '1px solid rgba(255, 107, 74, 0.35)',
          boxShadow: '0 20px 40px rgba(0,0,0,0.4)',
          position: 'relative'
        }}
      >
        {/* Close Button */}
        <button
          type="button"
          className="btn-icon"
          onClick={onClose}
          style={{ position: 'absolute', top: '1.25rem', right: '1.25rem' }}
          title="Close"
        >
          <X size={18} />
        </button>

        {/* Icon & Limit Badge */}
        <div
          style={{
            width: '64px',
            height: '64px',
            borderRadius: '50%',
            background: 'linear-gradient(135deg, rgba(255, 107, 74, 0.2) 0%, rgba(244, 63, 94, 0.15) 100%)',
            border: '2px solid rgba(255, 107, 74, 0.4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 1.25rem'
          }}
        >
          <Sparkles size={30} color="var(--accent-sunset)" />
        </div>

        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            padding: '0.3rem 0.85rem',
            borderRadius: '9999px',
            background: 'rgba(255, 107, 74, 0.12)',
            border: '1px solid rgba(255, 107, 74, 0.3)',
            color: 'var(--accent-sunset-light)',
            fontSize: '0.78rem',
            fontWeight: 700,
            marginBottom: '1rem',
            textTransform: 'uppercase',
            letterSpacing: '0.05em'
          }}
        >
          Daily AI Trip Limit Reached
        </div>

        <h2 style={{ fontSize: '1.6rem', fontWeight: 900, marginBottom: '0.6rem', color: 'var(--text-primary)' }}>
          Free AI Credits Expired
        </h2>

        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.55, marginBottom: '2rem' }}>
          Each user and device is limited to <strong>5 free AI trip blueprints</strong>. You've reached your free allowance, but you can continue planning <strong>{destination}</strong> with unlimited freedom using our options below:
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.75rem' }}>
          {/* Option 1: Curated Template */}
          <div
            onClick={() => {
              onClose();
              onUseCurated();
            }}
            style={{
              background: 'var(--bg-surface)',
              border: '1.5px solid var(--border-accent)',
              borderRadius: 'var(--radius-lg)',
              padding: '1.25rem 1rem',
              cursor: 'pointer',
              textAlign: 'center',
              transition: 'all 0.2s ease'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-3px)';
              e.currentTarget.style.borderColor = 'var(--accent-sunset)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'none';
              e.currentTarget.style.borderColor = 'var(--border-accent)';
            }}
          >
            <div style={{ fontSize: '1.8rem', marginBottom: '0.4rem' }}>🌟</div>
            <h4 style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--accent-sunset-light)', marginBottom: '0.3rem' }}>
              Curated Blueprint
            </h4>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.4 }}>
              Use our handpicked {destination} blueprint with verified routes.
            </p>
          </div>

          {/* Option 2: Self Plan from Scratch */}
          <div
            onClick={() => {
              onClose();
              onSelfPlan();
            }}
            style={{
              background: 'var(--bg-surface)',
              border: '1.5px solid var(--border-medium)',
              borderRadius: 'var(--radius-lg)',
              padding: '1.25rem 1rem',
              cursor: 'pointer',
              textAlign: 'center',
              transition: 'all 0.2s ease'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-3px)';
              e.currentTarget.style.borderColor = 'var(--accent-azure)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'none';
              e.currentTarget.style.borderColor = 'var(--border-medium)';
            }}
          >
            <div style={{ fontSize: '1.8rem', marginBottom: '0.4rem' }}>🗺️</div>
            <h4 style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '0.3rem' }}>
              Self-Plan from Scratch
            </h4>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.4 }}>
              Create a blank trip studio canvas and add custom places freely.
            </p>
          </div>
        </div>

        {/* Creator Support CTA */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0.75rem 1rem',
            borderRadius: 'var(--radius-md)',
            background: 'linear-gradient(135deg, rgba(255, 107, 74, 0.08) 0%, rgba(255, 107, 74, 0.02) 100%)',
            border: '1px solid rgba(255, 107, 74, 0.25)',
            textAlign: 'left'
          }}
        >
          <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
            Want more AI generations? Support our server costs:
          </div>
          <a
            href="https://buymeacoffee.com/singhamit18"
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-sm"
            style={{
              background: 'linear-gradient(135deg, #ffdd00 0%, #fbb034 100%)',
              color: '#111827',
              fontWeight: 800,
              fontSize: '0.75rem',
              padding: '0.35rem 0.75rem',
              borderRadius: '9999px',
              textDecoration: 'none',
              flexShrink: 0
            }}
          >
            ☕ Buy Coffee
          </a>
        </div>
      </div>
    </div>
  );
};
