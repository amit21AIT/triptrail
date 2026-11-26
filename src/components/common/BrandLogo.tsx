import React from 'react';

interface BrandLogoProps {
  size?: 'default' | 'compact';
  subtitle?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'default',
  subtitle = 'Travel Planning Studio'
}) => {
  const iconSize = size === 'compact' ? 34 : 38;
  const svgSize = size === 'compact' ? 19 : 21;

  return (
    <>
      <div
        className="brand-icon-wrapper"
        style={{ width: `${iconSize}px`, height: `${iconSize}px` }}
        aria-hidden="true"
      >
        <svg
          width={svgSize}
          height={svgSize}
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Minimalist winding travel trail connecting origin to destination pin */}
          <path
            d="M5 17.5C5 14.5 7.5 13 10.5 13H13.5C16.2 13 18.5 11.2 18.5 8.5C18.5 6.4 16.9 5 14.8 5"
            stroke="#FFFFFF"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Origin point */}
          <circle cx="5" cy="18" r="2.2" fill="#FFFFFF" fillOpacity="0.9" />
          {/* Destination compass star / pin */}
          <circle cx="14.5" cy="5" r="2.4" fill="#FFFFFF" />
          <path
            d="M17.5 16.5L20 19M20 19L17.5 21.5M20 19H14.5"
            stroke="#FFFFFF"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeOpacity="0.82"
          />
        </svg>
      </div>

      <div className="brand-text-stack">
        <div className="brand-title" style={size === 'compact' ? { fontSize: '1.15rem' } : undefined}>
          <span className="brand-title-primary">Trip</span>
          <span className="brand-title-accent">Trail</span>
        </div>
        {subtitle && (
          <div className="brand-subtitle" style={size === 'compact' ? { fontSize: '0.62rem' } : undefined}>
            {subtitle}
          </div>
        )}
      </div>
    </>
  );
};
