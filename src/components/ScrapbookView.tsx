import React, { useEffect, useRef, useState, useCallback } from 'react';
import { PageFlip } from 'page-flip';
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
  const bookContainerRef = useRef<HTMLDivElement>(null);
  const pageFlipRef = useRef<PageFlip | null>(null);

  const [currentPage, setCurrentPage] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [selectedPhoto, setSelectedPhoto] = useState<MemoryPhoto | null>(null);

  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;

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

  // Color washi tape palette
  const washiTapes = ['tape-sunset', 'tape-mint', 'tape-azure', 'tape-berry', 'tape-gold'];

  // Initialize PageFlip instance
  useEffect(() => {
    let flipInstance: PageFlip | null = null;
    const container = bookContainerRef.current;
    if (!container) return;

    // Small delay to ensure DOM nodes are fully painted
    const timer = setTimeout(() => {
      try {
        flipInstance = new PageFlip(container, {
          width: 520,
          height: 680,
          size: 'stretch',
          minWidth: 320,
          maxWidth: 620,
          minHeight: 450,
          maxHeight: 800,
          maxShadowOpacity: 0.6,
          showCover: true,
          mobileScrollSupport: false,
          drawShadow: true,
          flippingTime: 1000,
          usePortrait: true,
          startPage: 0,
          autoSize: true,
          useMouseEvents: true,
          swipeDistance: 30
        });

        const pageElements = container.querySelectorAll<HTMLElement>('.scrapbook-page-item');
        if (pageElements.length > 0) {
          flipInstance.loadFromHTML(pageElements);
          pageFlipRef.current = flipInstance;
          setTotalPages(flipInstance.getPageCount());

          flipInstance.on('flip', (e: { data: number }) => {
            setCurrentPage(e.data);
            if (soundEnabledRef.current) {
              playPageTurnSound(0.35);
            }
          });
        }
      } catch (err) {
        console.error('Failed to initialize PageFlip:', err);
      }
    }, 100);

    return () => {
      clearTimeout(timer);
      if (flipInstance) {
        try {
          flipInstance.destroy();
        } catch {
          // Ignore
        }
      }
    };
  }, [trip]);

  const handleNext = useCallback(() => {
    pageFlipRef.current?.flipNext();
  }, []);

  const handlePrev = useCallback(() => {
    pageFlipRef.current?.flipPrev();
  }, []);

  const handleJump = useCallback((pageNum: number) => {
    pageFlipRef.current?.flip(pageNum);
  }, []);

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

  // Fullscreen Toggle
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  return (
    <div className={`scrapbook-viewport-wrapper ${isFullscreen ? 'scrapbook-fullscreen' : ''}`}>
      {/* 3D Realistic PageFlip Stage */}
      <div className="scrapbook-stage-wrapper">
        <div className="scrapbook-desk-glow" />

        {/* PageFlip Container */}
        <div ref={bookContainerRef} className="scrapbook-flip-container">
          
          {/* ================================================================
              PAGE 0: FRONT HARDCOVER (data-density="hard")
              ================================================================ */}
          <div className="scrapbook-page-item page-hardcover page-front-cover" data-density="hard">
            <div className="cover-leather-overlay" />
            <div className="cover-brass-corners">
              <div className="brass-corner brass-tl" />
              <div className="brass-corner brass-tr" />
              <div className="brass-corner brass-bl" />
              <div className="brass-corner brass-br" />
            </div>

            <div className="cover-gold-border">
              <div className="cover-content-box">
                {/* Vintage Top Badges */}
                <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', justifyContent: 'center', marginBottom: '1.25rem' }}>
                  <span className="stamp-badge stamp-badge-gold">
                    ★ OFFICIAL TRAVEL SCRAPBOOK ★
                  </span>
                  <span className="stamp-badge stamp-badge-teal">
                    AIR MAIL • EXPEDITION
                  </span>
                </div>

                {/* Subtitle & Destination */}
                <div style={{ margin: '0.75rem 0' }}>
                  <span style={{ fontSize: '0.85rem', letterSpacing: '0.24em', textTransform: 'uppercase', color: '#fde68a', fontWeight: 800 }}>
                    {trip.daysCount} DAYS OF CANDID MOMENTS
                  </span>
                  <h1 className="cover-destination-title">
                    {trip.destination}
                  </h1>
                  {trip.country && (
                    <div className="cover-country-subtitle">
                      ~ {trip.country} ~
                    </div>
                  )}
                </div>

                {/* Creator Stamp */}
                <div className="cover-creator-seal">
                  {trip.creatorAvatar ? (
                    <img
                      src={trip.creatorAvatar}
                      alt={trip.creatorName || 'Traveler'}
                      style={{ width: '42px', height: '42px', borderRadius: '50%', border: '2px solid #f6c86e', objectFit: 'cover' }}
                    />
                  ) : (
                    <div style={{ width: '42px', height: '42px', borderRadius: '50%', background: '#f6c86e', color: '#0f172a', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: '1.15rem' }}>
                      {(trip.creatorName || 'T')[0]}
                    </div>
                  )}
                  <div style={{ textAlign: 'left' }}>
                    <div style={{ fontSize: '0.7rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 700 }}>Curated & Documented By</div>
                    <div style={{ fontSize: '1.05rem', fontWeight: 900, color: '#ffffff' }}>{trip.creatorName || 'Adventurer'}</div>
                  </div>
                </div>

                {/* Open Scrapbook CTA Button */}
                <button
                  type="button"
                  className="open-scrapbook-cta-btn"
                  onClick={handleNext}
                >
                  <Sparkles size={17} />
                  <span>Open Travel Scrapbook</span>
                  <ChevronRight size={17} />
                </button>

                <div style={{ position: 'absolute', bottom: '22px', right: '22px', opacity: 0.15, pointerEvents: 'none' }}>
                  <Compass size={110} color="#f6c86e" />
                </div>
              </div>
            </div>
          </div>

          {/* ================================================================
              DAY PAGES (2 Pages per day: Left Page & Right Page)
              data-density="soft" for realistic flexible paper curve
              ================================================================ */}
          {dayMemories.map((dayData, dayIdx) => {
            const { dayNumber, title, theme, memory } = dayData;
            const photos = memory.photos || [];
            const leftPhotos = photos.slice(0, Math.ceil(photos.length / 2));
            const rightPhotos = photos.slice(Math.ceil(photos.length / 2));

            const tapeClass = washiTapes[dayIdx % washiTapes.length];
            const leftPageNumber = dayIdx * 2 + 1;
            const rightPageNumber = dayIdx * 2 + 2;

            return [
              /* ---------------- LEFT PAGE OF DAY ---------------- */
              <div key={`day-${dayNumber}-left`} className="scrapbook-page-item page-paper page-paper-left" data-density="soft">
                <div className="page-spine-shadow-left" />

                {/* Top Header */}
                <div className="page-header-row">
                  <span className="stamp-badge stamp-badge-rose">
                    ✈️ DAY {dayNumber < 10 ? `0${dayNumber}` : dayNumber} • EXPEDITION
                  </span>
                  <span className="page-destination-tag">
                    ★ {trip.destination}
                  </span>
                </div>

                <h2 className="page-day-title">{title}</h2>
                {theme && (
                  <p className="page-day-theme">✦ {theme}</p>
                )}

                {/* Boarding Pass Styled Highlight Note */}
                <div className="scrapbook-ticket-card">
                  <div className={`washi-tape-strip ${tapeClass}`} />
                  <div className="ticket-notch-left" />
                  <div className="ticket-notch-right" />
                  <p className="note-story-text">
                    “{memory.highlightStory || `Exploring the vibrant sights, authentic culture, and memorable moments of Day ${dayNumber} in ${trip.destination}.`}”
                  </p>
                </div>

                {/* Left Photo Cluster (Adaptive layout so photos never clip) */}
                <div className="page-photos-container">
                  {leftPhotos.length === 0 ? (
                    <div className="page-empty-seal-box">
                      <div className="passport-circular-seal">
                        <span>APPROVED</span>
                        <span style={{ fontSize: '0.55rem' }}>MEMORIES</span>
                      </div>
                      <p className="page-empty-seal-text">
                        ~ Day {dayNumber} Story Notes & Highlights ~
                      </p>
                    </div>
                  ) : leftPhotos.length === 1 ? (
                    <div
                      className="scrapbook-polaroid"
                      style={{ transform: 'rotate(-2deg)', maxWidth: '240px' }}
                      onClick={() => setSelectedPhoto(leftPhotos[0])}
                      title="Click to zoom in"
                    >
                      <div className="polaroid-img-wrapper">
                        <img
                          src={leftPhotos[0].url}
                          alt={leftPhotos[0].caption || 'Memory'}
                          className="polaroid-img"
                          loading="lazy"
                          onError={(e) => {
                            e.currentTarget.src = getRandomPlacePhoto(leftPhotos[0].caption || title, 'sightseeing');
                          }}
                        />
                      </div>
                      {leftPhotos[0].caption && (
                        <div className="polaroid-caption">{leftPhotos[0].caption}</div>
                      )}
                    </div>
                  ) : (
                    <div className="photos-duo-grid">
                      {leftPhotos.map((photo, pIdx) => {
                        const rot = pIdx % 2 === 0 ? '-2.5deg' : '2.5deg';
                        return (
                          <div
                            key={photo.id}
                            className="scrapbook-polaroid polaroid-compact"
                            style={{ transform: `rotate(${rot})`, maxWidth: '100%' }}
                            onClick={() => setSelectedPhoto(photo)}
                            title="Click to zoom in"
                          >
                            <div className="polaroid-img-wrapper">
                              <img
                                src={photo.url}
                                alt={photo.caption || 'Memory'}
                                className="polaroid-img"
                                loading="lazy"
                                onError={(e) => {
                                  e.currentTarget.src = getRandomPlacePhoto(photo.caption || title, 'sightseeing');
                                }}
                              />
                            </div>
                            {photo.caption && (
                              <div className="polaroid-caption">{photo.caption}</div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="page-footer-row">
                  <span>✈️ TripTrail Travelogue</span>
                  <span className="page-num-pill">{leftPageNumber}</span>
                </div>
              </div>,

              /* ---------------- RIGHT PAGE OF DAY ---------------- */
              <div key={`day-${dayNumber}-right`} className="scrapbook-page-item page-paper page-paper-right" data-density="soft">
                <div className="page-spine-shadow-right" />

                <div className="page-header-row" style={{ justifyContent: 'space-between' }}>
                  <span className="stamp-badge stamp-badge-gold">
                    ★ SOUVENIR POLAROIDS
                  </span>
                  <span className="stamp-badge stamp-badge-teal">
                    📍 {trip.destination.toUpperCase()}
                  </span>
                </div>

                {/* Right Photo Cluster / Grid (Adaptive sizing) */}
                <div className="page-photos-container">
                  {rightPhotos.length === 0 && leftPhotos.length === 0 ? (
                    <div className="page-empty-seal-box">
                      <ImageIcon size={40} color="#f59e0b" style={{ margin: '0 auto 0.5rem', opacity: 0.8 }} />
                      <h4 style={{ fontSize: '1.15rem', color: '#0f172a', margin: '0 0 0.2rem 0', fontWeight: 800 }}>
                        Day {dayNumber} Snapshots
                      </h4>
                      <p className="page-empty-seal-text">
                        Awaiting polaroid snaps from this day's adventure!
                      </p>
                    </div>
                  ) : rightPhotos.length === 0 ? (
                    <div className="single-hero-badge">
                      <span style={{ fontSize: '2.4rem', display: 'block', marginBottom: '0.35rem' }}>✨</span>
                      <h4 style={{ fontSize: '1.25rem', color: '#0f172a', margin: '0 0 0.2rem 0', fontWeight: 900 }}>
                        {trip.destination}
                      </h4>
                      <p style={{ fontSize: '0.88rem', color: '#d97706', margin: 0, fontStyle: 'italic', fontFamily: 'var(--scrapbook-font-hand)' }}>
                        Unforgettable memory from Day {dayNumber}
                      </p>
                    </div>
                  ) : rightPhotos.length === 1 ? (
                    <div
                      className="scrapbook-polaroid"
                      style={{ transform: 'rotate(2deg)', maxWidth: '240px' }}
                      onClick={() => setSelectedPhoto(rightPhotos[0])}
                      title="Click to zoom in"
                    >
                      <div className="polaroid-img-wrapper">
                        <img
                          src={rightPhotos[0].url}
                          alt={rightPhotos[0].caption || 'Memory'}
                          className="polaroid-img"
                          loading="lazy"
                          onError={(e) => {
                            e.currentTarget.src = getRandomPlacePhoto(rightPhotos[0].caption || title, 'sightseeing');
                          }}
                        />
                      </div>
                      {rightPhotos[0].caption && (
                        <div className="polaroid-caption">{rightPhotos[0].caption}</div>
                      )}
                    </div>
                  ) : rightPhotos.length === 2 ? (
                    <div className="photos-duo-grid">
                      {rightPhotos.map((photo, pIdx) => {
                        const rot = pIdx % 2 === 0 ? '-2deg' : '2.5deg';
                        return (
                          <div
                            key={photo.id}
                            className="scrapbook-polaroid polaroid-compact"
                            style={{ transform: `rotate(${rot})`, maxWidth: '100%' }}
                            onClick={() => setSelectedPhoto(photo)}
                            title="Click to zoom in"
                          >
                            <div className="polaroid-img-wrapper">
                              <img
                                src={photo.url}
                                alt={photo.caption || 'Memory'}
                                className="polaroid-img"
                                loading="lazy"
                                onError={(e) => {
                                  e.currentTarget.src = getRandomPlacePhoto(photo.caption || title, 'sightseeing');
                                }}
                              />
                            </div>
                            {photo.caption && (
                              <div className="polaroid-caption">{photo.caption}</div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="photos-quad-grid">
                      {rightPhotos.map((photo, pIdx) => {
                        const rotations = ['2deg', '-2deg', '1.5deg', '-2.5deg'];
                        const rot = rotations[pIdx % rotations.length];
                        return (
                          <div
                            key={photo.id}
                            className="scrapbook-polaroid polaroid-compact"
                            style={{ transform: `rotate(${rot})`, maxWidth: '100%' }}
                            onClick={() => setSelectedPhoto(photo)}
                            title="Click to zoom in"
                          >
                            <div className="polaroid-img-wrapper">
                              <img
                                src={photo.url}
                                alt={photo.caption || 'Memory'}
                                className="polaroid-img"
                                loading="lazy"
                                onError={(e) => {
                                  e.currentTarget.src = getRandomPlacePhoto(photo.caption || title, 'sightseeing');
                                }}
                              />
                            </div>
                            {photo.caption && (
                              <div className="polaroid-caption">{photo.caption}</div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="page-footer-row">
                  <span className="page-num-pill">{rightPageNumber}</span>
                  <span>★ Candid Travel Moments</span>
                </div>
              </div>
            ];
          })}

          {/* ================================================================
              LAST PAGE: BACK HARDCOVER (data-density="hard")
              ================================================================ */}
          <div className="scrapbook-page-item page-hardcover page-back-cover" data-density="hard">
            <div className="cover-leather-overlay" />
            <div className="cover-brass-corners">
              <div className="brass-corner brass-tl" />
              <div className="brass-corner brass-tr" />
              <div className="brass-corner brass-bl" />
              <div className="brass-corner brass-br" />
            </div>

            <div className="cover-gold-border">
              <div className="cover-content-box" style={{ maxWidth: '520px' }}>
                <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>🌍</div>
                <h2 style={{ fontSize: '2.4rem', fontWeight: 900, color: '#ffffff', textTransform: 'uppercase', letterSpacing: '0.05em', margin: '0 0 0.5rem' }}>
                  Journey Complete
                </h2>
                <p style={{ color: '#fde68a', fontFamily: 'var(--scrapbook-font-hand)', fontSize: '1.45rem', margin: '0 0 1.8rem' }}>
                  {trip.daysCount} Days across {trip.destination} • Documented with candid polaroids
                </p>

                {/* Back Cover Action Buttons */}
                <div style={{ display: 'flex', gap: '0.85rem', justifyContent: 'center', flexWrap: 'wrap', marginBottom: '2rem' }}>
                  {onCloneTrip && (
                    <button
                      type="button"
                      className="back-cover-action-btn btn-clone-action"
                      onClick={onCloneTrip}
                    >
                      <Copy size={16} />
                      <span>Clone this trip to Workspace</span>
                    </button>
                  )}

                  {onOpenShareModal && (
                    <button
                      type="button"
                      className="back-cover-action-btn btn-share-action"
                      onClick={onOpenShareModal}
                    >
                      <Share2 size={16} />
                      <span>Share Memories</span>
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  className="return-to-cover-btn"
                  onClick={() => handleJump(0)}
                >
                  ↺ Return to Front Cover
                </button>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Floating Bottom Control Dock */}
      <nav className="scrapbook-dock-bar no-print" aria-label="Scrapbook navigation">
        <button
          type="button"
          className="dock-circle-btn"
          onClick={handlePrev}
          disabled={currentPage === 0}
          title="Previous Page (Left Arrow)"
          aria-label="Previous page"
        >
          <ChevronLeft size={19} />
        </button>

        <div className="dock-page-meta">
          <span className="dock-page-text">
            {currentPage === 0
              ? 'Front Cover'
              : currentPage >= totalPages - 1
              ? 'Back Cover'
              : `Pages ${currentPage}-${Math.min(currentPage + 1, totalPages - 1)} of ${totalPages}`}
          </span>

          <select
            className="dock-select-dropdown"
            value={currentPage}
            onChange={(e) => handleJump(Number(e.target.value))}
            aria-label="Jump to scrapbook page"
          >
            <option value={0}>Front Cover</option>
            {dayMemories.map((d, idx) => (
              <option key={d.dayNumber} value={idx * 2 + 1}>
                Day {d.dayNumber}: {d.title.slice(0, 22)}
              </option>
            ))}
            <option value={totalPages > 0 ? totalPages - 1 : 1}>Back Cover</option>
          </select>
        </div>

        <button
          type="button"
          className="dock-circle-btn"
          onClick={handleNext}
          disabled={currentPage >= totalPages - 1}
          title="Next Page (Right Arrow)"
          aria-label="Next page"
        >
          <ChevronRight size={19} />
        </button>

        <div className="dock-divider-line" />

        <button
          type="button"
          className="dock-circle-btn"
          onClick={() => setSoundEnabled(!soundEnabled)}
          title={soundEnabled ? 'Mute Page Turn Sound' : 'Enable Page Turn Sound'}
          aria-label="Toggle page turn audio"
        >
          {soundEnabled ? <Volume2 size={17} /> : <VolumeX size={17} />}
        </button>

        <button
          type="button"
          className="dock-circle-btn"
          onClick={toggleFullscreen}
          title={isFullscreen ? 'Exit Fullscreen' : 'View Fullscreen'}
          aria-label="Toggle fullscreen"
        >
          {isFullscreen ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
        </button>

        {onPrint && (
          <button
            type="button"
            className="dock-circle-btn"
            onClick={onPrint}
            title="Print or Export Scrapbook PDF"
            aria-label="Print scrapbook"
          >
            <Printer size={17} />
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
              <X size={19} />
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
