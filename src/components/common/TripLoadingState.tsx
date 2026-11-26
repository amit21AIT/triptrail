import React from 'react';
import { Loader2 } from 'lucide-react';

interface TripLoadingStateProps {
  message?: string;
}

export const TripLoadingState: React.FC<TripLoadingStateProps> = ({
  message = 'Loading your trip workspace...'
}) => {
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--bg-canvas)',
        color: 'var(--text-primary)',
        gap: '0.9rem',
        padding: '2rem'
      }}
      role="status"
      aria-live="polite"
    >
      <Loader2 size={36} className="spin" color="var(--accent-sunset)" />
      <span style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
        {message}
      </span>
    </div>
  );
};
