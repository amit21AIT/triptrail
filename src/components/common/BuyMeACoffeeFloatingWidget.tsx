import React, { useState } from 'react';

export const BuyMeACoffeeFloatingWidget: React.FC = () => {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <div
      className="no-print buymeacoffee-floating-container"
      style={{
        position: 'fixed',
        bottom: '20px',
        right: '20px',
        zIndex: 9990,
        display: 'flex',
        alignItems: 'center',
        gap: '8px'
      }}
    >
      <a
        href="https://buymeacoffee.com/singhamit18"
        target="_blank"
        rel="noopener noreferrer"
        title="Support the creator on Buy Me a Coffee ☕"
        aria-label="Buy me a coffee"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px',
          padding: '8px 14px 8px 10px',
          borderRadius: '9999px',
          background: 'linear-gradient(135deg, #ffdd00 0%, #fbb034 100%)',
          color: '#0d0c22',
          textDecoration: 'none',
          fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
          fontSize: '0.85rem',
          fontWeight: 700,
          letterSpacing: '-0.01em',
          boxShadow: isHovered
            ? '0 10px 25px -3px rgba(251, 176, 52, 0.55), 0 4px 12px rgba(0, 0, 0, 0.2)'
            : '0 4px 14px rgba(251, 176, 52, 0.4), 0 2px 6px rgba(0, 0, 0, 0.15)',
          transform: isHovered ? 'translateY(-2px) scale(1.03)' : 'none',
          transition: 'all 0.25s cubic-bezier(0.34, 1.56, 0.64, 1)',
          border: '1.5px solid rgba(255, 255, 255, 0.4)',
          backdropFilter: 'blur(8px)',
          cursor: 'pointer',
          userSelect: 'none'
        }}
      >
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '26px',
            height: '26px',
            borderRadius: '50%',
            background: '#ffffff',
            boxShadow: '0 2px 6px rgba(0,0,0,0.12)',
            fontSize: '1rem',
            lineHeight: 1,
            transform: isHovered ? 'rotate(-10deg) scale(1.1)' : 'rotate(0deg)',
            transition: 'transform 0.25s ease'
          }}
        >
          ☕
        </span>
        <span style={{ whiteSpace: 'nowrap' }}>Buy me a coffee</span>
      </a>
    </div>
  );
};
