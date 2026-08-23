import React from 'react';
import {
  Compass,
  Eye,
  Edit3,
  Sun,
  Moon,
  Camera,
  LogIn,
  Receipt
} from 'lucide-react';
import type { Trip } from '../types/trip';
import type { User } from '../types/auth';

interface NavbarProps {
  currentTrip: Trip | null;
  currentUser: User | null;
  viewMode: 'landing' | 'planner' | 'itinerary' | 'expenses' | 'memories' | 'roammap';
  theme: 'dark' | 'light';
  visitedCountriesCount?: number;
  onToggleTheme: () => void;
  onNavigateLanding: () => void;
  onNavigateRoamMap: () => void;
  onSwitchViewMode: (mode: 'planner' | 'itinerary' | 'expenses' | 'memories') => void;
  onOpenAuth: (mode?: 'signin' | 'signup') => void;
  onOpenProfile: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTrip,
  currentUser,
  viewMode,
  theme,
  onToggleTheme,
  onNavigateLanding,
  onNavigateRoamMap,
  onSwitchViewMode,
  onOpenAuth,
  onOpenProfile
}) => {
  return (
    <>
      <header className="navbar no-print">
      {/* Left: Brand Logo */}
      <div className="nav-brand" onClick={onNavigateLanding} title="TripTrail Home">
        <div className="brand-icon-wrapper">
          <Compass size={24} color="#ffffff" />
        </div>
        <div>
          <div className="brand-title">TripTrail</div>
          <div className="brand-subtitle">The Joyful DIY Trip Studio</div>
        </div>
      </div>

      {/* Center: Active Trip Switcher Tabs (Only visible when a trip is loaded and not on roammap/landing) */}
      {currentTrip && viewMode !== 'landing' && viewMode !== 'roammap' && (
        <div className="nav-segmented-controls" data-tour="nav-view-switcher">
          <button
            className={`nav-segment-btn ${viewMode === 'planner' ? 'active' : ''}`}
            onClick={() => onSwitchViewMode('planner')}
            data-tour="nav-tab-planner"
          >
            <Edit3 size={15} />
            <span>Trip Canvas</span>
          </button>

          <button
            className={`nav-segment-btn ${viewMode === 'itinerary' ? 'active' : ''}`}
            onClick={() => onSwitchViewMode('itinerary')}
            data-tour="nav-tab-itinerary"
          >
            <Eye size={15} />
            <span>Itinerary Magazine</span>
          </button>

          <button
            className={`nav-segment-btn ${viewMode === 'expenses' ? 'active' : ''}`}
            onClick={() => onSwitchViewMode('expenses')}
            data-tour="nav-tab-expenses"
          >
            <Receipt size={15} />
            <span>Trip Expenses</span>
          </button>

          <button
            className={`nav-segment-btn ${viewMode === 'memories' ? 'active' : ''}`}
            onClick={() => onSwitchViewMode('memories')}
            data-tour="nav-tab-memories"
          >
            <Camera size={15} />
            <span>Trip Memories</span>
          </button>
        </div>
      )}

      {/* Right: My Atlas / Trip Studio, User Auth & Theme Toggle */}
      <div className="nav-right-actions">
        {/* Dynamic Capsule Button: Shows 'Trip Studio' with Colored Briefcase when in My Atlas, else shows 'My Atlas' with Colored Globe */}
        {viewMode === 'roammap' ? (
          <button
            type="button"
            className="roammap-nav-btn"
            onClick={onNavigateLanding}
            title="Back to Trip Studio"
          >
            <span className="roammap-world-icon-wrapper" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  <linearGradient id="briefcaseBodyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#fb923c" />
                    <stop offset="50%" stopColor="#f97316" />
                    <stop offset="100%" stopColor="#ea580c" />
                  </linearGradient>
                  <linearGradient id="briefcaseHandleGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#fdba74" />
                    <stop offset="100%" stopColor="#ea580c" />
                  </linearGradient>
                </defs>
                <rect x="4" y="11" width="28" height="21" rx="4.5" fill="url(#briefcaseBodyGrad)" />
                <path d="M12 11V7C12 5.34315 13.3431 4 15 4H21C22.6569 4 24 5.34315 24 7V11" stroke="url(#briefcaseHandleGrad)" strokeWidth="2.5" strokeLinecap="round" />
                <path d="M4 17.5H32" stroke="#ffffff" strokeWidth="1.2" strokeOpacity="0.4" strokeDasharray="2 2" />
                <rect x="15.5" y="15" width="5" height="5" rx="1.5" fill="#ffffff" />
              </svg>
            </span>
            <span>Trip Studio</span>
          </button>
        ) : (
          <button
            type="button"
            className="roammap-nav-btn"
            onClick={onNavigateRoamMap}
            title="Open Interactive My Atlas"
            data-tour="nav-atlas-btn"
          >
            <span className="roammap-world-icon-wrapper" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  <radialGradient id="globeGrad" cx="35%" cy="35%" r="65%">
                    <stop offset="0%" stopColor="#38bdf8" />
                    <stop offset="60%" stopColor="#0284c7" />
                    <stop offset="100%" stopColor="#0369a1" />
                  </radialGradient>
                </defs>
                <circle cx="18" cy="18" r="16" fill="url(#globeGrad)" />
                <path d="M11 7C11.8 7 13.5 8.2 13.5 9.5C13.5 10.5 12.5 11 11.5 11.5C10.5 12 9 13.5 9 15C9 16.5 10.5 17 11.5 18C12.5 19 13 21 12 22.5C11 24 9.5 25.5 8.5 25.5C7.5 25.5 6.5 24 6.5 22C6.5 20 5.5 19 4 19C3 19 2.5 17.5 2.5 16.5C2.5 14 3.5 11 5 9C7 6.5 9.5 7 11 7Z" fill="#22c55e" opacity="0.95" />
                <path d="M19 5.5C21 5.5 24 7 25 8.5C26 10 27.5 11 29 11.5C30.5 12 32.5 11.5 33 13C33.5 14.5 32 16 30 16.5C28 17 26.5 15.5 24.5 15.5C22.5 15.5 21 17 21 19C21 21 23 23 24.5 24.5C26 26 25.5 28 24 29C22.5 30 20.5 30.5 19 29C17.5 27.5 17 25.5 17.5 23.5C18 21.5 17 20 16 19C15 18 15 16 16 14C17 12 17 9.5 17 8C17 6.5 17.5 5.5 19 5.5Z" fill="#22c55e" opacity="0.95" />
                <path d="M26 25C27.5 25 29.5 26 29.5 27.5C29.5 29 28 30 26.5 30C25 30 24 28.5 24 27.5C24 26.5 24.5 25 26 25Z" fill="#22c55e" opacity="0.95" />
                <circle cx="18" cy="18" r="15.5" stroke="rgba(255,255,255,0.25)" strokeWidth="1" />
                <ellipse cx="18" cy="18" rx="7" ry="15.5" stroke="rgba(255,255,255,0.15)" strokeWidth="0.8" />
                <line x1="2.5" y1="18" x2="33.5" y2="18" stroke="rgba(255,255,255,0.15)" strokeWidth="0.8" />
              </svg>
            </span>
            <span>My Atlas</span>
          </button>
        )}

        {/* Buy Me a Coffee Support Link */}
        <a
          href="https://buymeacoffee.com/singhamit18"
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-sm nav-coffee-btn"
          title="Buy the Creator a Coffee ☕"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            padding: '0.35rem 0.75rem',
            borderRadius: '9999px',
            fontSize: '0.78rem',
            fontWeight: 700,
            background: 'linear-gradient(135deg, #ffdd00 0%, #fbb034 100%)',
            color: '#111827',
            textDecoration: 'none',
            boxShadow: '0 2px 8px rgba(251, 176, 52, 0.35)',
            border: 'none',
            cursor: 'pointer',
            transition: 'transform 0.15s ease, box-shadow 0.15s ease'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'translateY(-1px) scale(1.03)';
            e.currentTarget.style.boxShadow = '0 4px 12px rgba(251, 176, 52, 0.5)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'none';
            e.currentTarget.style.boxShadow = '0 2px 8px rgba(251, 176, 52, 0.35)';
          }}
        >
          <span style={{ fontSize: '0.9rem' }}>☕</span>
          <span className="nav-coffee-text">Buy Me a Coffee</span>
        </a>

        {/* Theme Toggle Button */}
        <button
          className="btn-icon theme-toggle-btn"
          onClick={onToggleTheme}
          title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
        >
          {theme === 'dark' ? <Sun size={18} color="#f59e0b" /> : <Moon size={18} color="#6366f1" />}
        </button>

        {/* User Profile Avatar or Sign In CTA */}
        {currentUser ? (
          <div
            className="nav-user-profile"
            onClick={onOpenProfile}
            title={`${currentUser.name} (${currentUser.email})`}
          >
            {currentUser.avatarUrl ? (
              <img src={currentUser.avatarUrl} alt={currentUser.name} className="nav-user-avatar" />
            ) : (
              <div className="nav-user-avatar-fallback">
                {currentUser.name.charAt(0).toUpperCase()}
              </div>
            )}
            <span className="nav-user-name">{currentUser.name.split(' ')[0]}</span>
          </div>
        ) : (
          <button
            className="btn btn-sm btn-primary nav-signin-btn"
            onClick={() => onOpenAuth('signin')}
          >
            <LogIn size={15} />
            <span>Sign In</span>
          </button>
        )}
      </div>
    </header>

    {/* Mobile Bottom Navigation Bar (Active on screens <= 768px when trip is loaded) */}
    {currentTrip && viewMode !== 'landing' && viewMode !== 'roammap' && (
      <nav className="mobile-bottom-nav no-print" aria-label="Mobile Trip Navigation">
        <button
          className={`mobile-bottom-nav-item ${viewMode === 'planner' ? 'active' : ''}`}
          onClick={() => onSwitchViewMode('planner')}
          type="button"
        >
          <div className="mobile-nav-icon-wrap">
            <Edit3 size={18} />
          </div>
          <span>Canvas</span>
        </button>

        <button
          className={`mobile-bottom-nav-item ${viewMode === 'itinerary' ? 'active' : ''}`}
          onClick={() => onSwitchViewMode('itinerary')}
          type="button"
        >
          <div className="mobile-nav-icon-wrap">
            <Eye size={18} />
          </div>
          <span>Magazine</span>
        </button>

        <button
          className={`mobile-bottom-nav-item ${viewMode === 'expenses' ? 'active' : ''}`}
          onClick={() => onSwitchViewMode('expenses')}
          type="button"
        >
          <div className="mobile-nav-icon-wrap">
            <Receipt size={18} />
          </div>
          <span>Expenses</span>
        </button>

        <button
          className={`mobile-bottom-nav-item ${viewMode === 'memories' ? 'active' : ''}`}
          onClick={() => onSwitchViewMode('memories')}
          type="button"
        >
          <div className="mobile-nav-icon-wrap">
            <Camera size={18} />
          </div>
          <span>Memories</span>
        </button>
      </nav>
    )}
    </>
  );
};
