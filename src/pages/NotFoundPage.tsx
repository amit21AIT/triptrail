import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Compass, ArrowLeft } from 'lucide-react';

export const NotFoundPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'var(--bg-canvas)',
      color: 'var(--text-primary)',
      padding: '2rem',
      textAlign: 'center',
      gap: '1.5rem'
    }}>
      <div style={{
        width: '72px',
        height: '72px',
        borderRadius: '50%',
        background: 'rgba(255, 107, 74, 0.15)',
        border: '1px solid rgba(255, 107, 74, 0.3)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: '0 0 30px rgba(255, 107, 74, 0.2)'
      }}>
        <Compass size={36} color="var(--accent-sunset)" />
      </div>

      <div>
        <h1 style={{ fontSize: '3rem', fontWeight: 900, margin: 0, letterSpacing: '-0.03em' }}>
          404
        </h1>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 700, margin: '0.5rem 0', color: 'var(--text-primary)' }}>
          Lost in the Clouds
        </h2>
        <p style={{ color: 'var(--text-secondary)', maxWidth: '420px', margin: '0 auto', fontSize: '0.92rem' }}>
          The destination you are looking for doesn't exist or has moved to new coordinates. Let's get you back on track!
        </p>
      </div>

      <button
        type="button"
        className="btn btn-primary"
        onClick={() => navigate('/')}
        style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.8rem 1.6rem' }}
      >
        <ArrowLeft size={16} />
        <span>Return to Trip Studio</span>
      </button>
    </div>
  );
};
