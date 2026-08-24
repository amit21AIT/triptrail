import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  Printer,
  X,
  Compass,
  Share2,
  Copy,
  Image as ImageIcon
} from 'lucide-react';
import type { Trip, DayMemory, MemoryPhoto } from '../types/trip';
import { playPageTurnSound } from '../services/soundEffects';
import { getRandomPlacePhoto } from '../services/destinationsData';

interface ScrapbookViewProps {
  trip: Trip;
  onOpenShareModal?: () => void;
  onCloneTrip?: () => void;
  onPrint?: () => void;
}

export const ScrapbookView: React.FC<ScrapbookViewProps> = ({
  trip,
  onOpenShareModal,
  onCloneTrip,
  onPrint
}) => {
  const [currentSpread, setCurrentSpread] = useState<number>(0);
  const [isFlipping, setIsFlipping] = useState<boolean>(false);
  const [flipDirection, setFlipDirection] = useState<'forward' | 'backward'>('forward');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [selectedPhoto, setSelectedPhoto] = useState<MemoryPhoto | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const touchStartXRef = useRef<number | null>(null);

  // Normalize day memories
  const dayMemories: { dayNumber: number; title: string; theme?: string; memory: DayMemory }[] = trip.days.map(d => {
    const existing = trip.memories?.find(m => m.dayNumber === d.dayNumber);
    return {
      dayNumber: d.dayNumber,
      title: d.title || `Day ${d.dayNumber}`,
      theme: d.theme || undefined,
      memory: existing || {
        dayNumber: d.dayNumber,
        photos: [],
        highlightStory: '',
        favoriteMoment: '',
        moodEmoji: '✨'
      }
    };
  });

  // Total spreads: Spread 0 (Cover), Spreads 1..N (Days), Spread N+1 (Back Cover)
  const totalSpreads = dayMemories.length + 2;

  // Turn to specific spread with 3D animation
  const goToSpread = useCallback((targetIndex: number) => {
    if (isFlipping || targetIndex === currentSpread || targetIndex < 0 || targetIndex >= totalSpreads) {
      return;
    }

    const direction = targetIndex > currentSpread ? 'forward' : 'backward';
    setFlipDirection(direction);
    setIsFlipping(true);

    if (soundEnabled) {
      playPageTurnSound();
    }

    // Animation transition duration
    setTimeout(() => {
      setCurrentSpread(targetIndex);
      setIsFlipping(false);
    }, 650);
  }, [isFlipping, currentSpread, totalSpreads, soundEnabled]);

  const handleNext = useCallback(() => {
    if (currentSpread < totalSpreads - 1) {
      goToSpread(currentSpread + 1);
    }
  }, [currentSpread, totalSpreads, goToSpread]);

  const handlePrev = useCallback(() => {
    if (currentSpread > 0) {
      goToSpread(currentSpread - 1);
    }
  }, [currentSpread, goToSpread]);

  // Keyboard navigation (Arrow keys)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (selectedPhoto) {
        if (e.key === 'Escape') setSelectedPhoto(null);
        return;
      }
      if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        handlePrev();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleNext, handlePrev, selectedPhoto]);

  // Touch Swipe Handlers for mobile & tablets
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null) return;
    const touchEndX = e.changedTouches[0].clientX;
    const diffX = touchStartXRef.current - touchEndX;

    if (diffX > 50) {
      handleNext();
    } else if (diffX < -50) {
      handlePrev();
    }
    touchStartXRef.current = null;
  };

  // Fullscreen Toggle
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  // --------------------------------------------------------------------------
  // RENDER SPREADS
  // --------------------------------------------------------------------------

  // 1. FRONT HARDCOVER SPREAD (Spread 0)
  const renderCoverSpread = () => (
    <div className="scrapbook-cover-face">
      <div className="cover-gold-frame" />

      {/* Top Vintage Badges */}
      <div style={{ display: 'flex', gap: '0.85rem', flexWrap: 'wrap', justifyContent: 'center', marginBottom: '1.25rem', zIndex: 2 }}>
        <span className="stamp-badge stamp-badge-gold">
          ★ OFFICIAL TRAVEL SCRAPBOOK ★
        </span>
        <span className="stamp-badge stamp-badge-teal">
          AIR MAIL • EXPEDITION
        </span>
      </div>

      <div style={{ zIndex: 2 }}>
        <span style={{ fontSize: '0.95rem', letterSpacing: '0.2em', textTransform: 'uppercase', color: 'var(--scrapbook-cover-gold)', fontWeight: 700 }}>
          {trip.daysCount} DAYS EXPEDITION • POLAROID COLLECTION
        </span>
        <h1 className="cover-title-main">
          {trip.destination}
        </h1>
        {trip.country && (
          <div className="cover-subtitle">
            ~ {trip.country} ~
          </div>
        )}
      </div>

      {/* Creator Stamp */}
      <div style={{
        margin: '1.5rem 0',
        padding: '0.75rem 1.5rem',
        background: 'rgba(0, 0, 0, 0.35)',
        border: '1px dashed rgba(229, 185, 95, 0.4)',
        borderRadius: '8px',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.75rem',
        zIndex: 2
      }}>
        {trip.creatorAvatar ? (
          <img
            src={trip.creatorAvatar}
            alt={trip.creatorName || 'Traveler'}
            style={{ width: '38px', height: '38px', borderRadius: '50%', border: '2px solid var(--scrapbook-cover-gold)' }}
          />
        ) : (
          <div style={{ width: '38px', height: '38px', borderRadius: '50%', background: 'var(--scrapbook-cover-gold)', color: '#0f172a', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800 }}>
            {(trip.creatorName || 'T')[0]}
          </div>
        )}
        <div style={{ textAlign: 'left' }}>
          <div style={{ fontSize: '0.75rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Handcrafted By</div>
          <div style={{ fontSize: '1rem', fontWeight: 800, color: '#ffffff' }}>{trip.creatorName || 'Adventurer'}</div>
        </div>
      </div>

      {/* Interactive Open Scrapbook Ribbon */}
      <button
        type="button"
        className="open-scrapbook-cta"
        onClick={() => goToSpread(1)}
        style={{ zIndex: 5 }}
      >
        <Sparkles size={18} />
        <span>Open Polaroid Scrapbook</span>
        <ChevronRight size={18} />
      </button>

      {/* Decorative Compass watermark */}
      <div style={{ position: 'absolute', bottom: '15px', right: '20px', opacity: 0.15, pointerEvents: 'none' }}>
        <Compass size={120} color="var(--scrapbook-cover-gold)" />
      </div>
    </div>
  );

  // 2. DAY SPREADS (Spreads 1 .. N)
  const renderDaySpread = (dayIndex: number) => {
    const dayData = dayMemories[dayIndex];
    if (!dayData) return null;

    const { dayNumber, title, theme, memory } = dayData;
    const photos = memory.photos || [];

    // Split photos between left page and right page
    const leftPhotos = photos.slice(0, Math.ceil(photos.length / 2));
    const rightPhotos = photos.slice(Math.ceil(photos.length / 2));

    const leftPageNum = dayIndex * 2 + 1;
    const rightPageNum = dayIndex * 2 + 2;

    return (
      <>
        {/* LEFT PAGE: Day Header, Highlight Note, Left Photo Cluster */}
        <div className="scrapbook-page scrapbook-page-left">
          <div className="day-vintage-header">
            <span className="day-vintage-tag">DAY {dayNumber < 10 ? `0${dayNumber}` : dayNumber}</span>
            <span style={{ fontSize: '0.82rem', color: '#64748b', fontStyle: 'italic', fontFamily: 'serif' }}>
              {trip.destination} Memories
            </span>
          </div>

          <h2 className="day-vintage-title">{title}</h2>
          {theme && (
            <p style={{ fontSize: '0.88rem', color: '#8c7b64', fontStyle: 'italic', margin: '0.2rem 0 1rem' }}>
              ✦ {theme}
            </p>
          )}

          {/* Handwritten Highlight Note Card */}
          {memory.highlightStory ? (
            <div className="scrapbook-note-card">
              <div className="washi-tape-strip" />
              <p className="note-story-text">
                “{memory.highlightStory}”
              </p>
            </div>
          ) : (
            <div className="scrapbook-note-card" style={{ opacity: 0.75 }}>
              <div className="washi-tape-strip" />
              <p className="note-story-text" style={{ fontStyle: 'italic' }}>
                “Exploring the sights and authentic vibes of Day {dayNumber} in {trip.destination}.”
              </p>
            </div>
          )}

          {/* Left Page Photo Cluster */}
          {leftPhotos.length === 0 ? (
            <div style={{ margin: 'auto 0', textAlign: 'center', opacity: 0.5, padding: '2rem 0' }}>
              <Compass size={40} color="#8c7b64" style={{ margin: '0 auto 0.5rem' }} />
              <p style={{ fontStyle: 'italic', fontSize: '0.9rem', color: '#8c7b64', margin: 0 }}>
                Day {dayNumber} Story Notes
              </p>
            </div>
          ) : (
            <div className={`layout-photos-container ${leftPhotos.length === 1 ? 'layout-single-hero' : 'layout-duo-grid'}`}>
              {leftPhotos.map((photo, pIdx) => {
                const rot = pIdx % 2 === 0 ? '-2.5deg' : '2.5deg';
                return (
                  <div
                    key={photo.id}
                    className="scrapbook-polaroid"
                    style={{ transform: `rotate(${rot})` }}
                    onClick={() => setSelectedPhoto(photo)}
                    title="Click to view full size"
                  >
                    <div className="polaroid-tape-corner polaroid-tape-tl" />
                    <div className="scrapbook-polaroid-img-wrapper">
                      <img
                        src={photo.url}
                        alt={photo.caption || 'Memory'}
                        className="scrapbook-polaroid-img"
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.src = getRandomPlacePhoto(photo.caption || title, 'sightseeing');
                        }}
                      />
                    </div>
                    {photo.caption && (
                      <div className="scrapbook-polaroid-caption">{photo.caption}</div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <div className="scrapbook-page-footer">
            <span>TripTrail Scrapbook</span>
            <span className="scrapbook-page-num">{leftPageNum}</span>
          </div>
        </div>

        {/* RIGHT PAGE: Right Photo Spread */}
        <div className="scrapbook-page scrapbook-page-right">
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '0.85rem' }}>
            <span className="stamp-badge stamp-badge-gold" style={{ fontSize: '0.68rem', padding: '2px 8px' }}>
              📍 {trip.destination.toUpperCase()}
            </span>
          </div>

          {rightPhotos.length === 0 && leftPhotos.length === 0 ? (
            <div style={{ margin: 'auto 0', textAlign: 'center', opacity: 0.6, padding: '3rem 1rem' }}>
              <ImageIcon size={48} color="#d4cbaf" style={{ margin: '0 auto 0.75rem' }} />
              <h4 style={{ fontSize: '1.1rem', color: '#64748b', marginBottom: '0.25rem' }}>
                Day {dayNumber} Moments
              </h4>
              <p style={{ fontSize: '0.88rem', color: '#8c7b64', fontStyle: 'italic', margin: 0 }}>
                Awaiting polaroid snapshots from this day's adventure.
              </p>
            </div>
          ) : rightPhotos.length === 0 ? (
            // If only 1 total photo on this day, display vintage souvenir stamp on right page
            <div style={{ margin: 'auto 0', textAlign: 'center', padding: '2rem 1rem' }}>
              <div style={{
                display: 'inline-block',
                padding: '1.5rem 2rem',
                border: '2px dashed rgba(229, 185, 95, 0.7)',
                borderRadius: '8px',
                background: 'rgba(255, 255, 255, 0.6)',
                transform: 'rotate(2deg)',
                boxShadow: '0 4px 12px rgba(0, 0, 0, 0.05)'
              }}>
                <span style={{ fontSize: '2.5rem', display: 'block', marginBottom: '0.4rem' }}>✨</span>
                <h4 style={{ fontSize: '1.15rem', color: '#1e293b', margin: '0 0 0.25rem 0' }}>{trip.destination}</h4>
                <p style={{ fontSize: '0.85rem', color: '#64748b', margin: 0, fontStyle: 'italic' }}>
                  Unforgettable travel moment
                </p>
              </div>
            </div>
          ) : (
            <div className={`layout-photos-container ${
              rightPhotos.length === 1
                ? 'layout-single-hero'
                : rightPhotos.length === 2
                ? 'layout-duo-grid'
                : rightPhotos.length <= 4
                ? 'layout-quad-grid'
                : 'layout-scrapbook-cluster'
            }`}>
              {rightPhotos.map((photo, pIdx) => {
                const rotations = ['2deg', '-2.5deg', '1.5deg', '-1.5deg'];
                const rot = rotations[pIdx % rotations.length];
                const clusterClass = rightPhotos.length > 4 ? `layout-cluster-item-${pIdx % 4}` : '';

                return (
                  <div
                    key={photo.id}
                    className={`scrapbook-polaroid ${clusterClass}`}
                    style={{ transform: `rotate(${rot})` }}
                    onClick={() => setSelectedPhoto(photo)}
                    title="Click to view full size"
                  >
                    <div className="polaroid-tape-corner polaroid-tape-tr" />
                    <div className="scrapbook-polaroid-img-wrapper">
                      <img
                        src={photo.url}
                        alt={photo.caption || 'Memory'}
                        className="scrapbook-polaroid-img"
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.src = getRandomPlacePhoto(photo.caption || title, 'sightseeing');
                        }}
                      />
                    </div>
                    {photo.caption && (
                      <div className="scrapbook-polaroid-caption">{photo.caption}</div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <div className="scrapbook-page-footer">
            <span className="scrapbook-page-num">{rightPageNum}</span>
            <span>★ Memories of {trip.destination}</span>
          </div>
        </div>
      </>
    );
  };

  // 3. BACK HARDCOVER SPREAD (Spread N+1)
  const renderBackCoverSpread = () => (
    <div className="scrapbook-cover-face" style={{ minHeight: '590px' }}>
      <div className="cover-gold-frame" />

      <div style={{ zIndex: 2, maxWidth: '520px' }}>
        <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>🌍</div>
        <h2 style={{ fontSize: '2.2rem', fontWeight: 900, color: '#ffffff', textTransform: 'uppercase', letterSpacing: '0.04em', margin: '0 0 0.5rem' }}>
          End of Journey
        </h2>
        <p style={{ color: 'var(--scrapbook-cover-gold)', fontFamily: 'var(--scrapbook-font-hand)', fontSize: '1.4rem', margin: '0 0 1.75rem' }}>
          {trip.daysCount} Days across {trip.destination} • Documented with love
        </p>

        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap', marginBottom: '2rem' }}>
          {onCloneTrip && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={onCloneTrip}
              style={{
                background: 'linear-gradient(135deg, var(--scrapbook-cover-gold) 0%, #ca8a04 100%)',
                color: '#0f172a',
                fontWeight: 800,
                padding: '0.75rem 1.5rem',
                borderRadius: '8px'
              }}
            >
              <Copy size={16} />
              <span>Clone this trip to Workspace</span>
            </button>
          )}

          {onOpenShareModal && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onOpenShareModal}
              style={{ padding: '0.75rem 1.5rem', borderRadius: '8px' }}
            >
              <Share2 size={16} />
              <span>Share Memories</span>
            </button>
          )}
        </div>

        {/* Return to Front Cover Button */}
        <button
          type="button"
          onClick={() => goToSpread(0)}
          style={{
            background: 'transparent',
            border: '1px solid rgba(229, 185, 95, 0.4)',
            color: 'var(--scrapbook-cover-gold)',
            padding: '6px 18px',
            borderRadius: '9999px',
            fontSize: '0.85rem',
            cursor: 'pointer',
            fontWeight: 700,
            transition: 'all 0.2s ease'
          }}
        >
          ↺ Return to Front Cover
        </button>
      </div>
    </div>
  );

  return (
    <div
      ref={containerRef}
      className={`scrapbook-viewport-wrapper ${isFullscreen ? 'scrapbook-fullscreen' : ''}`}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* 3D Perspective Stage */}
      <div className="scrapbook-3d-stage">
        <div className="scrapbook-book-shell">
          {/* Main Open Spread */}
          <div className="scrapbook-spread">
            {/* Center Spine Crease & Rings (Only visible on open day pages) */}
            {currentSpread > 0 && currentSpread < totalSpreads - 1 && (
              <>
                <div className="scrapbook-center-spine" />
                <div className="scrapbook-spine-rings">
                  <div className="scrapbook-spine-ring" />
                  <div className="scrapbook-spine-ring" />
                  <div className="scrapbook-spine-ring" />
                  <div className="scrapbook-spine-ring" />
                  <div className="scrapbook-spine-ring" />
                  <div className="scrapbook-spine-ring" />
                </div>
              </>
            )}

            {/* Left Page Turn Trigger Peel */}
            {currentSpread > 0 && (
              <div
                className="page-peel-trigger peel-left"
                onClick={handlePrev}
                title="Click to turn back"
              >
                <div className="peel-indicator-tab">
                  <ChevronLeft size={14} />
                  <span>Prev</span>
                </div>
              </div>
            )}

            {/* Right Page Turn Trigger Peel */}
            {currentSpread < totalSpreads - 1 && (
              <div
                className="page-peel-trigger peel-right"
                onClick={handleNext}
                title="Click to turn page"
              >
                <div className="peel-indicator-tab">
                  <span>Next</span>
                  <ChevronRight size={14} />
                </div>
              </div>
            )}

            {/* Render Spread Content based on current index */}
            {currentSpread === 0 && renderCoverSpread()}
            {currentSpread > 0 && currentSpread <= dayMemories.length && renderDaySpread(currentSpread - 1)}
            {currentSpread === totalSpreads - 1 && renderBackCoverSpread()}
          </div>

          {/* 3D Animated Turning Leaf */}
          {isFlipping && (
            <div
              className={`scrapbook-turning-leaf ${
                flipDirection === 'forward' ? 'leaf-turning-forward' : 'leaf-turning-backward'
              }`}
            >
              <div className="turning-page-shadow" />
            </div>
          )}
        </div>
      </div>

      {/* Floating Bottom Control Dock */}
      <nav className="scrapbook-dock no-print" aria-label="Scrapbook navigation">
        {/* Previous Page Button */}
        <button
          type="button"
          className="dock-btn"
          onClick={handlePrev}
          disabled={currentSpread === 0 || isFlipping}
          title="Previous Page (Left Arrow)"
          aria-label="Previous page"
        >
          <ChevronLeft size={18} />
        </button>

        {/* Page Selector & Indicator */}
        <div className="dock-indicator">
          <span>
            {currentSpread === 0
              ? 'Front Cover'
              : currentSpread === totalSpreads - 1
              ? 'Back Cover'
              : `Day ${currentSpread} of ${dayMemories.length}`}
          </span>

          <select
            className="dock-jump-select"
            value={currentSpread}
            onChange={(e) => goToSpread(Number(e.target.value))}
            aria-label="Jump to scrapbook page"
          >
            <option value={0}>Cover</option>
            {dayMemories.map((d, idx) => (
              <option key={d.dayNumber} value={idx + 1}>
                Day {d.dayNumber}: {d.title.slice(0, 20)}
              </option>
            ))}
            <option value={totalSpreads - 1}>Back Cover</option>
          </select>
        </div>

        {/* Next Page Button */}
        <button
          type="button"
          className="dock-btn"
          onClick={handleNext}
          disabled={currentSpread === totalSpreads - 1 || isFlipping}
          title="Next Page (Right Arrow)"
          aria-label="Next page"
        >
          <ChevronRight size={18} />
        </button>

        <div style={{ width: '1px', height: '20px', background: 'rgba(255, 255, 255, 0.15)' }} />

        {/* Sound Toggle */}
        <button
          type="button"
          className="dock-btn"
          onClick={() => setSoundEnabled(!soundEnabled)}
          title={soundEnabled ? 'Mute Page Turn Sound' : 'Enable Page Turn Sound'}
          aria-label="Toggle page turn audio"
        >
          {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
        </button>

        {/* Fullscreen Toggle */}
        <button
          type="button"
          className="dock-btn"
          onClick={toggleFullscreen}
          title={isFullscreen ? 'Exit Fullscreen' : 'View Fullscreen'}
          aria-label="Toggle fullscreen"
        >
          {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
        </button>

        {/* Print / Export Button */}
        {onPrint && (
          <button
            type="button"
            className="dock-btn"
            onClick={onPrint}
            title="Print or Export Scrapbook PDF"
            aria-label="Print scrapbook"
          >
            <Printer size={16} />
          </button>
        )}
      </nav>

      {/* Lightbox Modal for Zooming into Polaroids */}
      {selectedPhoto && (
        <div
          className="scrapbook-lightbox-overlay"
          onClick={() => setSelectedPhoto(null)}
        >
          <div
            className="scrapbook-lightbox-card"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="lightbox-close-btn"
              onClick={() => setSelectedPhoto(null)}
              title="Close Preview (Escape)"
            >
              <X size={18} />
            </button>
            <div className="lightbox-img-box">
              <img
                src={selectedPhoto.url}
                alt={selectedPhoto.caption || 'Polaroid Memory'}
              />
            </div>
            {selectedPhoto.caption && (
              <div className="lightbox-caption-text">
                {selectedPhoto.caption}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
