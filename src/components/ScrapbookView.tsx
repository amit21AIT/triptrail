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
  const [targetSpread, setTargetSpread] = useState<number>(0);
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

  // Spreads: 0 (Cover), 1..N (Days), N+1 (Back Cover)
  const totalSpreads = dayMemories.length + 2;

  // Turn to specific spread with real 3D Two-Faced Page Turn
  const goToSpread = useCallback((targetIndex: number) => {
    if (isFlipping || targetIndex === currentSpread || targetIndex < 0 || targetIndex >= totalSpreads) {
      return;
    }

    const direction = targetIndex > currentSpread ? 'forward' : 'backward';
    setTargetSpread(targetIndex);
    setFlipDirection(direction);
    setIsFlipping(true);

    if (soundEnabled) {
      playPageTurnSound(0.35);
    }

    // Realistic slow turn duration (950ms)
    setTimeout(() => {
      setCurrentSpread(targetIndex);
      setIsFlipping(false);
    }, 950);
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

  // Keyboard navigation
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

  // Touch gestures
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null) return;
    const touchEndX = e.changedTouches[0].clientX;
    const diffX = touchStartXRef.current - touchEndX;

    if (diffX > 45) {
      handleNext();
    } else if (diffX < -45) {
      handlePrev();
    }
    touchStartXRef.current = null;
  };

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
  // PAGE RENDERERS
  // --------------------------------------------------------------------------

  // Left Page Content for a Spread
  const renderLeftPage = (spreadIdx: number) => {
    if (spreadIdx === 0) {
      // Cover is full spread
      return null;
    }
    if (spreadIdx === totalSpreads - 1) {
      // Back cover is full spread
      return null;
    }

    const dayIndex = spreadIdx - 1;
    const dayData = dayMemories[dayIndex];
    if (!dayData) return null;

    const { dayNumber, title, theme, memory } = dayData;
    const photos = memory.photos || [];
    const leftPhotos = photos.slice(0, Math.ceil(photos.length / 2));
    const leftPageNum = dayIndex * 2 + 1;

    // Color tape cycle
    const tapes = ['tape-sunset', 'tape-mint', 'tape-azure', 'tape-berry', 'tape-gold'];
    const tapeClass = tapes[dayIndex % tapes.length];

    return (
      <div className="scrapbook-page scrapbook-page-left">
        {/* Header Badges */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.85rem' }}>
          <span className="stamp-badge stamp-badge-rose" style={{ fontSize: '0.75rem' }}>
            ✈️ DAY {dayNumber < 10 ? `0${dayNumber}` : dayNumber} • EXPLORATION
          </span>
          <span style={{ fontSize: '0.82rem', color: '#b45309', fontWeight: 800, fontFamily: 'var(--scrapbook-font-hand)' }}>
            ★ {trip.destination} Journey
          </span>
        </div>

        <h2 style={{ fontSize: '1.45rem', fontWeight: 900, color: '#0f172a', margin: '0 0 0.2rem', lineHeight: 1.2 }}>
          {title}
        </h2>
        {theme && (
          <p style={{ fontSize: '0.9rem', color: '#059669', fontWeight: 700, margin: '0 0 1rem' }}>
            ✦ {theme}
          </p>
        )}

        {/* Boarding Pass Styled Highlight Note */}
        <div className="scrapbook-ticket-card">
          <div className={`washi-tape-strip ${tapeClass}`} />
          <div className="ticket-notch-left" />
          <div className="ticket-notch-right" />
          <p className="note-story-text">
            “{memory.highlightStory || `Enjoying the authentic vibes, local culture, and memorable moments of Day ${dayNumber} in ${trip.destination}.`}”
          </p>
        </div>

        {/* Left Photo Cluster */}
        {leftPhotos.length === 0 ? (
          <div style={{ margin: 'auto 0', textAlign: 'center', padding: '1.5rem 0', opacity: 0.85 }}>
            <div className="passport-circular-seal" style={{ margin: '0 auto 0.75rem' }}>
              <span>APPROVED</span>
              <span style={{ fontSize: '0.55rem' }}>MEMORIES</span>
            </div>
            <p style={{ fontStyle: 'italic', fontSize: '0.95rem', color: '#d97706', margin: 0, fontFamily: 'var(--scrapbook-font-hand)' }}>
              ~ Day {dayNumber} Story Notes & Highlights ~
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem', alignItems: 'center', margin: 'auto 0' }}>
            {leftPhotos.map((photo, pIdx) => {
              const rot = pIdx % 2 === 0 ? '-3deg' : '3deg';
              return (
                <div
                  key={photo.id}
                  className="scrapbook-polaroid"
                  style={{ transform: `rotate(${rot})`, maxWidth: leftPhotos.length === 1 ? '290px' : '230px', width: '100%' }}
                  onClick={() => setSelectedPhoto(photo)}
                  title="Click to view full size"
                >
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
          <span>✈️ TripTrail Scrapbook</span>
          <span className="scrapbook-page-num">{leftPageNum}</span>
        </div>
      </div>
    );
  };

  // Right Page Content for a Spread
  const renderRightPage = (spreadIdx: number) => {
    if (spreadIdx === 0) {
      // Cover
      return null;
    }
    if (spreadIdx === totalSpreads - 1) {
      // Back Cover
      return null;
    }

    const dayIndex = spreadIdx - 1;
    const dayData = dayMemories[dayIndex];
    if (!dayData) return null;

    const { dayNumber, title, memory } = dayData;
    const photos = memory.photos || [];
    const leftPhotos = photos.slice(0, Math.ceil(photos.length / 2));
    const rightPhotos = photos.slice(Math.ceil(photos.length / 2));
    const rightPageNum = dayIndex * 2 + 2;

    return (
      <div className="scrapbook-page scrapbook-page-right">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
          <span className="stamp-badge stamp-badge-gold" style={{ fontSize: '0.72rem' }}>
            ★ SOUVENIR SNAPSHOTS
          </span>
          <span className="stamp-badge stamp-badge-teal" style={{ fontSize: '0.72rem' }}>
            📍 {trip.destination.toUpperCase()}
          </span>
        </div>

        {rightPhotos.length === 0 && leftPhotos.length === 0 ? (
          <div style={{ margin: 'auto 0', textAlign: 'center', padding: '2.5rem 1rem' }}>
            <ImageIcon size={48} color="#f59e0b" style={{ margin: '0 auto 0.75rem', opacity: 0.7 }} />
            <h4 style={{ fontSize: '1.25rem', color: '#0f172a', margin: '0 0 0.35rem 0', fontWeight: 800 }}>
              Day {dayNumber} Moments
            </h4>
            <p style={{ fontSize: '0.95rem', color: '#b45309', fontStyle: 'italic', margin: 0, fontFamily: 'var(--scrapbook-font-hand)' }}>
              Awaiting polaroid snaps from this day's exploration!
            </p>
          </div>
        ) : rightPhotos.length === 0 ? (
          // 1 photo centerpiece layout
          <div style={{ margin: 'auto 0', textAlign: 'center', padding: '1.5rem 1rem' }}>
            <div style={{
              display: 'inline-block',
              padding: '1.8rem 2.2rem',
              border: '2.5px dashed #f59e0b',
              borderRadius: '12px',
              background: 'rgba(254, 243, 199, 0.45)',
              transform: 'rotate(2.5deg)',
              boxShadow: '0 8px 20px rgba(0, 0, 0, 0.06)'
            }}>
              <span style={{ fontSize: '2.8rem', display: 'block', marginBottom: '0.5rem' }}>✨</span>
              <h4 style={{ fontSize: '1.35rem', color: '#0f172a', margin: '0 0 0.35rem 0', fontWeight: 900 }}>
                {trip.destination}
              </h4>
              <p style={{ fontSize: '0.95rem', color: '#d97706', margin: 0, fontStyle: 'italic', fontFamily: 'var(--scrapbook-font-hand)' }}>
                Unforgettable travel memory from Day {dayNumber}
              </p>
            </div>
          </div>
        ) : (
          <div style={{
            display: rightPhotos.length <= 2 ? 'flex' : 'grid',
            gridTemplateColumns: rightPhotos.length <= 4 ? '1fr 1fr' : 'repeat(auto-fit, minmax(130px, 1fr))',
            flexDirection: 'column',
            gap: '1rem',
            alignItems: 'center',
            justifyContent: 'center',
            margin: 'auto 0'
          }}>
            {rightPhotos.map((photo, pIdx) => {
              const rotations = ['2.5deg', '-2.5deg', '1.5deg', '-2deg'];
              const rot = rotations[pIdx % rotations.length];
              return (
                <div
                  key={photo.id}
                  className="scrapbook-polaroid"
                  style={{
                    transform: `rotate(${rot})`,
                    maxWidth: rightPhotos.length === 1 ? '290px' : rightPhotos.length === 2 ? '230px' : '100%',
                    width: '100%'
                  }}
                  onClick={() => setSelectedPhoto(photo)}
                  title="Click to view full size"
                >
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
          <span>★ Travel Stories & Snaps</span>
        </div>
      </div>
    );
  };

  // Cover Spread (Spread 0)
  const renderCover = () => (
    <div className="scrapbook-cover-face">
      <div className="cover-gold-frame" />

      <div style={{ display: 'flex', gap: '0.85rem', flexWrap: 'wrap', justifyContent: 'center', marginBottom: '1.25rem', zIndex: 2 }}>
        <span className="stamp-badge stamp-badge-gold">
          ★ OFFICIAL TRAVEL JOURNAL ★
        </span>
        <span className="stamp-badge stamp-badge-teal">
          AIR MAIL • EXPEDITION
        </span>
        <span className="stamp-badge stamp-badge-rose">
          WANDERLUST CLUB
        </span>
      </div>

      <div style={{ zIndex: 2 }}>
        <span style={{ fontSize: '1rem', letterSpacing: '0.22em', textTransform: 'uppercase', color: '#fde68a', fontWeight: 800 }}>
          {trip.daysCount} DAYS EXPEDITION • POLAROID SCRAPBOOK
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

      <div style={{
        margin: '1.5rem 0',
        padding: '0.85rem 1.6rem',
        background: 'rgba(0, 0, 0, 0.45)',
        border: '1.5px dashed rgba(246, 200, 110, 0.6)',
        borderRadius: '10px',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.85rem',
        zIndex: 2,
        boxShadow: '0 4px 15px rgba(0,0,0,0.3)'
      }}>
        {trip.creatorAvatar ? (
          <img
            src={trip.creatorAvatar}
            alt={trip.creatorName || 'Traveler'}
            style={{ width: '42px', height: '42px', borderRadius: '50%', border: '2px solid #f6c86e' }}
          />
        ) : (
          <div style={{ width: '42px', height: '42px', borderRadius: '50%', background: '#f6c86e', color: '#0f172a', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: '1.1rem' }}>
            {(trip.creatorName || 'T')[0]}
          </div>
        )}
        <div style={{ textAlign: 'left' }}>
          <div style={{ fontSize: '0.75rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 700 }}>Curated By</div>
          <div style={{ fontSize: '1.05rem', fontWeight: 900, color: '#ffffff' }}>{trip.creatorName || 'Adventurer'}</div>
        </div>
      </div>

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

      <div style={{ position: 'absolute', bottom: '15px', right: '20px', opacity: 0.18, pointerEvents: 'none' }}>
        <Compass size={130} color="#f6c86e" />
      </div>
    </div>
  );

  // Back Cover Spread (Spread N+1)
  const renderBackCover = () => (
    <div className="scrapbook-cover-face" style={{ minHeight: '610px' }}>
      <div className="cover-gold-frame" />

      <div style={{ zIndex: 2, maxWidth: '540px' }}>
        <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>🌍</div>
        <h2 style={{ fontSize: '2.4rem', fontWeight: 900, color: '#ffffff', textTransform: 'uppercase', letterSpacing: '0.05em', margin: '0 0 0.5rem' }}>
          Journey Complete
        </h2>
        <p style={{ color: '#fde68a', fontFamily: 'var(--scrapbook-font-hand)', fontSize: '1.5rem', margin: '0 0 2rem' }}>
          {trip.daysCount} Days across {trip.destination} • Documented with candid polaroids
        </p>

        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap', marginBottom: '2.2rem' }}>
          {onCloneTrip && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={onCloneTrip}
              style={{
                background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                color: '#0f172a',
                fontWeight: 900,
                padding: '0.85rem 1.6rem',
                borderRadius: '8px',
                fontSize: '0.95rem'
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
              style={{ padding: '0.85rem 1.6rem', borderRadius: '8px', fontWeight: 800 }}
            >
              <Share2 size={16} />
              <span>Share Memories</span>
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => goToSpread(0)}
          style={{
            background: 'transparent',
            border: '1.5px solid rgba(246, 200, 110, 0.5)',
            color: '#f6c86e',
            padding: '7px 20px',
            borderRadius: '9999px',
            fontSize: '0.9rem',
            cursor: 'pointer',
            fontWeight: 800,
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
          <div className="scrapbook-spread-container">
            {/* Center Spine & Brass Rings */}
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

            {/* Left Page Peel Trigger */}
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

            {/* Right Page Peel Trigger */}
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

            {/* UNDERLYING STATIC PAGES */}
            {!isFlipping ? (
              // At rest: render current spread
              currentSpread === 0 ? (
                renderCover()
              ) : currentSpread === totalSpreads - 1 ? (
                renderBackCover()
              ) : (
                <>
                  {renderLeftPage(currentSpread)}
                  {renderRightPage(currentSpread)}
                </>
              )
            ) : (
              // During flip: render base underlying layer
              flipDirection === 'forward' ? (
                <>
                  {/* Left base shows current spread left */}
                  {currentSpread === 0 ? renderCover() : renderLeftPage(currentSpread)}
                  {/* Right base shows target spread right */}
                  {targetSpread === totalSpreads - 1 ? renderBackCover() : renderRightPage(targetSpread)}
                </>
              ) : (
                <>
                  {/* Left base shows target spread left */}
                  {targetSpread === 0 ? renderCover() : renderLeftPage(targetSpread)}
                  {/* Right base shows current spread right */}
                  {currentSpread === totalSpreads - 1 ? renderBackCover() : renderRightPage(currentSpread)}
                </>
              )
            )}

            {/* TRUE 3D TWO-SIDED FLIPPING LEAF */}
            {isFlipping && (
              <div className={`scrapbook-flipping-sheet ${flipDirection === 'forward' ? 'flip-forward' : 'flip-backward'}`}>
                {/* Front face of flipping sheet */}
                <div className="sheet-face sheet-face-front">
                  {flipDirection === 'forward' ? (
                    currentSpread === 0 ? renderCover() : renderRightPage(currentSpread)
                  ) : (
                    currentSpread === totalSpreads - 1 ? renderBackCover() : renderLeftPage(currentSpread)
                  )}
                  <div className="sheet-lighting-front" />
                </div>

                {/* Back face of flipping sheet */}
                <div className="sheet-face sheet-face-back">
                  {flipDirection === 'forward' ? (
                    targetSpread === totalSpreads - 1 ? renderBackCover() : renderLeftPage(targetSpread)
                  ) : (
                    targetSpread === 0 ? renderCover() : renderRightPage(targetSpread)
                  )}
                  <div className="sheet-lighting-back" />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Floating Bottom Control Dock */}
      <nav className="scrapbook-dock no-print" aria-label="Scrapbook navigation">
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

        <button
          type="button"
          className="dock-btn"
          onClick={() => setSoundEnabled(!soundEnabled)}
          title={soundEnabled ? 'Mute Page Turn Sound' : 'Enable Page Turn Sound'}
          aria-label="Toggle page turn audio"
        >
          {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
        </button>

        <button
          type="button"
          className="dock-btn"
          onClick={toggleFullscreen}
          title={isFullscreen ? 'Exit Fullscreen' : 'View Fullscreen'}
          aria-label="Toggle fullscreen"
        >
          {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
        </button>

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

      {/* Lightbox for Full-Size Polaroids */}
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
