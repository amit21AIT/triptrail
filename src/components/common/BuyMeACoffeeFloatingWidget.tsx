import React, { useState } from 'react';

export const BuyMeACoffeeFloatingWidget: React.FC = () => {
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  const isActive = isHovered || isFocused;

  return (
    <div
      className="no-print buymeacoffee-floating-container"
      style={{
        position: 'fixed',
        bottom: '22px',
        right: '22px',
        zIndex: 9990,
        display: 'flex',
        alignItems: 'center'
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
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          height: '46px',
          padding: isActive ? '5px 14px 5px 6px' : '5px',
          borderRadius: '9999px',
          background: 'linear-gradient(135deg, #ffdd00 0%, #fbb034 100%)',
          color: '#0f172a',
          textDecoration: 'none',
          fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
          fontSize: '0.85rem',
          fontWeight: 800,
          letterSpacing: '-0.01em',
          boxShadow: isActive
            ? '0 10px 25px -3px rgba(251, 176, 52, 0.55), 0 4px 12px rgba(0, 0, 0, 0.25)'
            : '0 4px 14px rgba(251, 176, 52, 0.4), 0 2px 6px rgba(0, 0, 0, 0.15)',
          transform: isActive ? 'translateY(-2px) scale(1.03)' : 'translateY(0) scale(1)',
          transition: 'all 0.35s cubic-bezier(0.34, 1.56, 0.64, 1)',
          border: '1.5px solid rgba(255, 255, 255, 0.5)',
          backdropFilter: 'blur(8px)',
          cursor: 'pointer',
          userSelect: 'none',
          outline: 'none'
        }}
      >
        {/* Coffee Cup Badge */}
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '34px',
            height: '34px',
            minWidth: '34px',
            borderRadius: '50%',
            background: '#ffffff',
            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)',
            fontSize: '1.1rem',
            lineHeight: 1,
            transform: isActive ? 'rotate(-10deg) scale(1.08)' : 'rotate(0deg) scale(1)',
            transition: 'transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1)'
          }}
        >
          ☕
        </span>

        {/* Smooth Expandable Text Label */}
        <span
          style={{
            display: 'inline-block',
            maxWidth: isActive ? '140px' : '0px',
            opacity: isActive ? 1 : 0,
            overflow: 'hidden',
            whiteSpace: 'nowrap',
            marginLeft: isActive ? '8px' : '0px',
            transition: 'max-width 0.35s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.25s ease, margin-left 0.35s ease',
            color: '#111827',
            fontWeight: 800
          }}
        >
          Buy me a coffee
        </span>
      </a>
    </div>
  );
};
