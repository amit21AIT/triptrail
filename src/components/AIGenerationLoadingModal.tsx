import React, { useMemo } from 'react';
import { Compass, Sparkles, X } from 'lucide-react';
import { formatBudgetINR } from '../types/trip';

interface AIGenerationLoadingModalProps {
  isOpen: boolean;
  destination: string;
  daysCount: number;
  partyType: string;
  budget?: number;
  specialInstructions?: string;
  onCancel?: () => void;
}

const INSPIRING_TRAVEL_QUOTES = [
  {
    quote: 'The journey of a thousand miles begins with a single step.',
    author: 'Lao Tzu'
  },
  {
    quote: 'Jobs fill your pocket, but adventures fill your soul.',
    author: 'Jaime Lyn Beatty'
  },
  {
    quote: 'To travel is to live, to uncover wonders you never dreamed of.',
    author: 'Hans Christian Andersen'
  },
  {
    quote: 'Not all those who wander are lost. Some are finding themselves.',
    author: 'J.R.R. Tolkien'
  },
  {
    quote: 'Travel makes one modest. You see what a tiny place you occupy in the world.',
    author: 'Gustave Flaubert'
  },
  {
    quote: 'Live in the sunshine, swim in the sea, and drink the wild air.',
    author: 'Ralph Waldo Emerson'
  },
  {
    quote: 'Wherever you go, go with all your heart.',
    author: 'Confucius'
  }
];

export const AIGenerationLoadingModal: React.FC<AIGenerationLoadingModalProps> = ({
  isOpen,
  destination,
  daysCount,
  partyType,
  budget = 75000,
  specialInstructions,
  onCancel
}) => {
  const quote = useMemo(() => {
    const idx = Math.floor(Math.random() * INSPIRING_TRAVEL_QUOTES.length);
    return INSPIRING_TRAVEL_QUOTES[idx];
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" style={{ zIndex: 1200, backdropFilter: 'blur(12px)' }}>
      <div
        className="modal-content"
        style={{
          maxWidth: '490px',
          width: '90%',
          textAlign: 'center',
          padding: '2.6rem 2.2rem 2rem',
          borderRadius: 'var(--radius-xl)',
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-medium)',
          boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.6), 0 0 35px rgba(255, 107, 74, 0.12)',
          position: 'relative',
          overflow: 'hidden'
        }}
      >
        {/* Top Close / Cancel 'X' Button */}
        {onCancel && (
          <button
            className="modal-close-btn"
            onClick={onCancel}
            title="Cancel AI Generation"
            style={{
              position: 'absolute',
              top: '1.2rem',
              right: '1.2rem',
              zIndex: 10
            }}
          >
            <X size={16} />
          </button>
        )}

        {/* Animated Top Orbital Compass */}
        <div style={{ position: 'relative', width: '90px', height: '90px', margin: '0 auto 1.6rem' }}>
          {/* Outer Rotating Conic Gradient Ring */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: '50%',
              padding: '2.5px',
              background: 'conic-gradient(from 0deg, transparent 0%, var(--accent-sunset) 50%, var(--accent-gold) 100%)',
              WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
              WebkitMaskComposite: 'xor',
              maskComposite: 'exclude',
              animation: 'aiSpinOrbit 2.4s linear infinite'
            }}
          />

          {/* Inner Counter-Rotating Dashed Orbit */}
          <div
            style={{
              position: 'absolute',
              inset: '8px',
              borderRadius: '50%',
              border: '1.5px dashed rgba(255, 255, 255, 0.25)',
              animation: 'aiSpinOrbitReverse 8s linear infinite'
            }}
          />

          {/* Pulsing Core Compass Button */}
          <div
            style={{
              position: 'absolute',
              inset: '14px',
              borderRadius: '50%',
              background: 'linear-gradient(135deg, var(--accent-sunset) 0%, var(--accent-gold) 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              animation: 'aiGlowPulse 2s ease-in-out infinite'
            }}
          >
            <Compass size={30} color="#ffffff" style={{ animation: 'spin 16s linear infinite' }} />
          </div>
        </div>

        {/* Title */}
        <h3
          style={{
            fontSize: '1.35rem',
            fontWeight: 800,
            marginBottom: '0.45rem',
            color: 'var(--text-primary)',
            letterSpacing: '-0.02em'
          }}
        >
          Curating Your {destination} Journey
        </h3>

        {/* Destination Specs Pill */}
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: specialInstructions?.trim() ? '0.85rem' : '1.5rem' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              fontSize: '0.84rem',
              padding: '0.35rem 1rem',
              borderRadius: 'var(--radius-full)',
              background: 'var(--bg-surface-elevated)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--text-secondary)'
            }}
          >
            <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{daysCount} Days</span>
            <span>•</span>
            <span style={{ textTransform: 'capitalize' }}>{partyType}</span>
            <span>•</span>
            <span style={{ color: 'var(--accent-sunset-light)', fontWeight: 700 }}>{formatBudgetINR(budget)}</span>
          </div>
        </div>

        {/* Special Instructions Glowing Pill */}
        {specialInstructions && specialInstructions.trim() && (
          <div
            style={{
              background: 'rgba(255, 107, 74, 0.09)',
              border: '1px solid rgba(255, 107, 74, 0.25)',
              borderRadius: 'var(--radius-md)',
              padding: '0.55rem 0.9rem',
              marginBottom: '1.25rem',
              fontSize: '0.78rem',
              color: 'var(--text-secondary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.45rem'
            }}
          >
            <Sparkles size={14} color="var(--accent-sunset)" />
            <span>
              Applying: <strong style={{ color: 'var(--accent-sunset-light)' }}>"{specialInstructions.trim()}"</strong>
            </span>
          </div>
        )}

        {/* Clean Travel Quote Card */}
        <div
          style={{
            background: 'var(--bg-surface-elevated)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-lg)',
            padding: '1.2rem 1.4rem',
            marginBottom: '1.4rem',
            textAlign: 'center'
          }}
        >
          <p
            style={{
              fontSize: '0.94rem',
              fontStyle: 'italic',
              color: 'var(--text-primary)',
              lineHeight: '1.5',
              margin: '0 0 0.45rem 0'
            }}
          >
            "{quote.quote}"
          </p>
          <span
            style={{
              fontSize: '0.78rem',
              fontWeight: 700,
              color: 'var(--text-muted)'
            }}
          >
            — {quote.author}
          </span>
        </div>

        {/* Status Text with Shimmering Star */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.45rem',
            fontSize: '0.78rem',
            color: 'var(--text-muted)',
            marginBottom: onCancel ? '1.25rem' : '0'
          }}
        >
          <Sparkles size={13} color="var(--accent-sunset)" style={{ animation: 'pulse 1.4s infinite' }} />
          <span>Generating routes, boutique stays & morning-to-night flow...</span>
        </div>

        {/* Explicit Cancel Button */}
        {onCancel && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onCancel}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.48rem 1.2rem',
              fontSize: '0.82rem',
              fontWeight: 650,
              borderRadius: 'var(--radius-full)',
              color: 'var(--text-secondary)',
              border: '1px solid var(--border-medium)',
              background: 'var(--bg-surface-elevated)',
              cursor: 'pointer',
              transition: 'all var(--transition-fast)'
            }}
          >
            <X size={14} />
            <span>Cancel Generation</span>
          </button>
        )}
      </div>
    </div>
  );
};

