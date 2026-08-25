import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { PageFlip } from 'page-flip';
import {
  ChevronLeft,
  ChevronRight,
  Sparkles,
  X,
  Image as ImageIcon,
  Loader2
} from 'lucide-react';
import type { Trip, DayMemory, MemoryPhoto } from '../types/trip';
import { getRandomPlacePhoto } from '../services/destinationsData';
import { CustomDropdown, type DropdownOption } from './common/CustomDropdown';

interface ScrapbookViewProps {
  trip: Trip;
}

export const ScrapbookView: React.FC<ScrapbookViewProps> = ({
  trip
}) => {
  const bookContainerRef = useRef<HTMLDivElement>(null);
  const pageFlipRef = useRef<PageFlip | null>(null);

  const [currentPage, setCurrentPage] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [selectedPhoto, setSelectedPhoto] = useState<MemoryPhoto | null>(null);
  const [isBookReady, setIsBookReady] = useState<boolean>(false);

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

  // Initialize PageFlip instance once on mount/trip change
  useEffect(() => {
    let flipInstance: PageFlip | null = null;
    const container = bookContainerRef.current;
    if (!container) return;

    setIsBookReady(false);

    // Small delay to ensure DOM nodes are fully painted
    const timer = setTimeout(() => {
      try {
        flipInstance = new PageFlip(container, {
          width: 550,
          height: 720,
          size: 'stretch',
          minWidth: 340,
          maxWidth: 680,
          minHeight: 460,
          maxHeight: 850,
          maxShadowOpacity: 0.3,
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
          });

          setIsBookReady(true);
        }
      } catch (err) {
        console.error('Failed to initialize PageFlip:', err);
        setIsBookReady(true);
      }
    }, 120);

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

  // Dropdown options matching the application luxury CustomDropdown style
  const pageDropdownOptions = useMemo<DropdownOption<number>[]>(() => {
    const options: DropdownOption<number>[] = [
      { value: 0, label: 'Front Cover' }
    ];

    dayMemories.forEach((d, idx) => {
      options.push({
        value: idx * 2 + 1,
        label: `Day ${d.dayNumber}: ${d.title.slice(0, 20)}`
      });
    });

    options.push({
      value: totalPages > 0 ? totalPages - 1 : 1,
      label: 'Back Cover'
    });

    return options;
  }, [dayMemories, totalPages]);

  // Normalized current dropdown value
  const dropdownValue = useMemo(() => {
    if (currentPage === 0) return 0;
    if (totalPages > 0 && currentPage >= totalPages - 1) return totalPages - 1;
    // Map even inside pages to their corresponding spread starting odd page
    return currentPage % 2 === 0 ? currentPage - 1 : currentPage;
  }, [currentPage, totalPages]);

  // --------------------------------------------------------------------------
  // ADAPTIVE PHOTO CLUSTER ENGINE (1 to 5 Photos per Page)
  // --------------------------------------------------------------------------
  const renderAdaptivePhotoCluster = (photosList: MemoryPhoto[], defaultTitle: string) => {
    const count = photosList.length;
    if (count === 0) return null;

    if (count === 1) {
      const photo = photosList[0];
      return (
        <div className="layout-count-1">
          <div
            className="scrapbook-polaroid"
            style={{ transform: 'rotate(-1.5deg)' }}
            onClick={() => setSelectedPhoto(photo)}
            title="Click to zoom in"
          >
            <div className="polaroid-img-wrapper">
              <img
                src={photo.url}
                alt={photo.caption || defaultTitle}
                className="polaroid-img"
                loading="lazy"
                onError={(e) => {
                  e.currentTarget.src = getRandomPlacePhoto(photo.caption || defaultTitle, 'sightseeing');
                }}
              />
            </div>
            {photo.caption && (
              <div className="polaroid-caption">{photo.caption}</div>
            )}
          </div>
        </div>
      );
    }

    if (count === 2) {
      return (
        <div className="layout-count-2">
          {photosList.map((photo, pIdx) => {
            const rot = pIdx === 0 ? '-2.5deg' : '2deg';
            return (
              <div
                key={photo.id}
                className="scrapbook-polaroid"
                style={{ transform: `rotate(${rot})` }}
                onClick={() => setSelectedPhoto(photo)}
                title="Click to zoom in"
              >
                <div className="polaroid-img-wrapper">
                  <img
                    src={photo.url}
                    alt={photo.caption || defaultTitle}
                    className="polaroid-img"
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.src = getRandomPlacePhoto(photo.caption || defaultTitle, 'sightseeing');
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
      );
    }

    if (count === 3) {
      const [topPhoto, ...bottomPhotos] = photosList;
      return (
        <div className="layout-count-3">
          <div className="row-top">
            <div
              className="scrapbook-polaroid"
              style={{ transform: 'rotate(-1.5deg)' }}
              onClick={() => setSelectedPhoto(topPhoto)}
              title="Click to zoom in"
            >
              <div className="polaroid-img-wrapper">
                <img
                  src={topPhoto.url}
                  alt={topPhoto.caption || defaultTitle}
                  className="polaroid-img"
                  loading="lazy"
                  onError={(e) => {
                    e.currentTarget.src = getRandomPlacePhoto(topPhoto.caption || defaultTitle, 'sightseeing');
                  }}
                />
              </div>
              {topPhoto.caption && (
                <div className="polaroid-caption">{topPhoto.caption}</div>
              )}
            </div>
          </div>
          <div className="row-bottom">
            {bottomPhotos.map((photo, pIdx) => {
              const rot = pIdx === 0 ? '-2deg' : '2.5deg';
              return (
                <div
                  key={photo.id}
                  className="scrapbook-polaroid"
                  style={{ transform: `rotate(${rot})` }}
                  onClick={() => setSelectedPhoto(photo)}
                  title="Click to zoom in"
                >
                  <div className="polaroid-img-wrapper">
                    <img
                      src={photo.url}
                      alt={photo.caption || defaultTitle}
                      className="polaroid-img"
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.src = getRandomPlacePhoto(photo.caption || defaultTitle, 'sightseeing');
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
        </div>
      );
    }

    if (count === 4) {
      return (
        <div className="layout-count-4">
          {photosList.map((photo, pIdx) => {
            const rotations = ['-2deg', '2deg', '1.5deg', '-2.5deg'];
            const rot = rotations[pIdx % rotations.length];
            return (
              <div
                key={photo.id}
                className="scrapbook-polaroid"
                style={{ transform: `rotate(${rot})` }}
                onClick={() => setSelectedPhoto(photo)}
                title="Click to zoom in"
              >
                <div className="polaroid-img-wrapper">
                  <img
                    src={photo.url}
                    alt={photo.caption || defaultTitle}
                    className="polaroid-img"
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.src = getRandomPlacePhoto(photo.caption || defaultTitle, 'sightseeing');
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
      );
    }

    // count >= 5
    const topTwo = photosList.slice(0, 2);
    const bottomThree = photosList.slice(2, 5);
    return (
      <div className="layout-count-5">
        <div className="row-top">
          {topTwo.map((photo, pIdx) => {
            const rot = pIdx === 0 ? '-2deg' : '2deg';
            return (
              <div
                key={photo.id}
                className="scrapbook-polaroid"
                style={{ transform: `rotate(${rot})` }}
                onClick={() => setSelectedPhoto(photo)}
                title="Click to zoom in"
              >
                <div className="polaroid-img-wrapper">
                  <img
                    src={photo.url}
                    alt={photo.caption || defaultTitle}
                    className="polaroid-img"
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.src = getRandomPlacePhoto(photo.caption || defaultTitle, 'sightseeing');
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
        <div className="row-bottom">
          {bottomThree.map((photo, pIdx) => {
            const rotations = ['1.5deg', '-1.5deg', '2deg'];
            const rot = rotations[pIdx % rotations.length];
            return (
              <div
                key={photo.id}
                className="scrapbook-polaroid"
                style={{ transform: `rotate(${rot})` }}
                onClick={() => setSelectedPhoto(photo)}
                title="Click to zoom in"
              >
                <div className="polaroid-img-wrapper">
                  <img
                    src={photo.url}
                    alt={photo.caption || defaultTitle}
                    className="polaroid-img"
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.src = getRandomPlacePhoto(photo.caption || defaultTitle, 'sightseeing');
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
      </div>
    );
  };

  return (
    <div className="scrapbook-viewport-wrapper">
      {/* Explorer's Photorealistic Wooden Desk Scene */}
      <div className="scrapbook-wooden-desk">
        {/* 3D Realistic PageFlip Stage */}
        <div className="scrapbook-stage-wrapper">
          {/* FOUC Loading Shield */}
          {!isBookReady && (
            <div className="scrapbook-loading-skeleton" aria-label="Loading scrapbook...">
              <div className="scrapbook-loading-cover-preview">
                <Loader2 className="animate-spin" size={36} color="#f59e0b" />
                <span style={{ color: 'rgba(255, 255, 255, 0.85)', fontSize: '0.92rem', fontWeight: 700, letterSpacing: '0.04em' }}>
                  Opening Travel Scrapbook...
                </span>
              </div>
            </div>
          )}

          {/* PageFlip Container */}
          <div
            ref={bookContainerRef}
            className={`scrapbook-flip-container ${isBookReady ? 'pageflip-ready' : 'pageflip-initializing'}`}
          >
            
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

              {/* Photorealistic Dangle Travel Charms (Brass Compass & Golden Airplane) */}
              <div className="cover-charm-dangle" title="Travel Charm Keepsake">
                <div className="charm-brass-eyelet" />
                <div className="charm-leather-cord" />
                <div className="charm-split-ring" />
                <div className="charm-items-cluster">
                  {/* Vintage Compass */}
                  <div className="brass-compass-charm">
                    <div className="compass-glass-shine" />
                    <div className="brass-compass-inner">
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                        <polygon points="12,2 14,10 12,8 10,10" fill="#dc2626" />
                        <polygon points="12,22 14,14 12,16 10,14" fill="#475569" />
                        <polygon points="2,12 10,10 8,12 10,14" fill="#b45309" />
                        <polygon points="22,12 14,10 16,12 14,14" fill="#b45309" />
                        <circle cx="12" cy="12" r="2" fill="#d97706" />
                        <text x="12" y="7" textAnchor="middle" fontSize="4.5" fontWeight="900" fill="#dc2626" fontFamily="sans-serif">N</text>
                      </svg>
                    </div>
                  </div>

                  {/* Golden Airplane Charm */}
                  <div className="brass-airplane-charm">
                    <div className="mini-airplane-metal">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="#78350f">
                        <path d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" />
                      </svg>
                    </div>
                  </div>
                </div>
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
              
              // Limit to max 5 photos per page
              const mid = Math.ceil(photos.length / 2);
              const leftPhotos = photos.slice(0, Math.min(5, mid));
              const rightPhotos = photos.slice(mid, mid + 5);

              const tapeClass = washiTapes[dayIdx % washiTapes.length];
              const leftPageNumber = dayIdx * 2 + 1;
              const rightPageNumber = dayIdx * 2 + 2;

              return [
                /* ---------------- LEFT PAGE OF DAY ---------------- */
                <div key={`day-${dayNumber}-left`} className="scrapbook-page-item page-paper page-paper-left" data-density="soft">
                  {/* Magazine Perimeter Border & Corner Accents */}
                  <div className="page-magazine-border" />
                  <div className="page-magazine-corner corner-tl" />
                  <div className="page-magazine-corner corner-tr" />
                  <div className="page-magazine-corner corner-bl" />
                  <div className="page-magazine-corner corner-br" />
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

                  {/* Left Photo Cluster (Adaptive 1-5 layout) */}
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
                    ) : (
                      renderAdaptivePhotoCluster(leftPhotos, title)
                    )}
                  </div>

                  {/* Fixed Bottom Footer */}
                  <div className="page-footer-row">
                    <span>✈️ TripTrail Travelogue</span>
                    <span className="page-num-pill">{leftPageNumber}</span>
                  </div>
                </div>,

                /* ---------------- RIGHT PAGE OF DAY ---------------- */
                <div key={`day-${dayNumber}-right`} className="scrapbook-page-item page-paper page-paper-right" data-density="soft">
                  {/* Magazine Perimeter Border & Corner Accents */}
                  <div className="page-magazine-border" />
                  <div className="page-magazine-corner corner-tl" />
                  <div className="page-magazine-corner corner-tr" />
                  <div className="page-magazine-corner corner-bl" />
                  <div className="page-magazine-corner corner-br" />
                  <div className="page-spine-shadow-right" />

                  <div className="page-header-row" style={{ justifyContent: 'space-between' }}>
                    <span className="stamp-badge stamp-badge-gold">
                      ★ SOUVENIR POLAROIDS
                    </span>
                    <span className="stamp-badge stamp-badge-teal">
                      📍 {trip.destination.toUpperCase()}
                    </span>
                  </div>

                  {/* Right Photo Cluster / Grid (Adaptive 1-5 layout) */}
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
                    ) : (
                      renderAdaptivePhotoCluster(rightPhotos, title)
                    )}
                  </div>

                  {/* Fixed Bottom Footer */}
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

              {/* Photorealistic Back Cover Travel Charm (Antique Skeleton Key & Explorer Medallion) */}
              <div className="cover-charm-dangle back-cover-charm" title="Explorer's Key to the World">
                <div className="charm-brass-eyelet" />
                <div className="charm-leather-cord" />
                <div className="charm-split-ring" />
                <div className="charm-items-cluster">
                  {/* Antique Skeleton Key */}
                  <div className="brass-key-charm">
                    <div className="key-handle-ring">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="#92400e">
                        <polygon points="12,2 15,9 22,9 17,14 19,21 12,17 5,21 7,14 2,9 9,9" />
                      </svg>
                    </div>
                    <div className="key-stem-shaft">
                      <div className="key-teeth-bit" />
                    </div>
                  </div>

                  {/* Stamped Explorer Medallion */}
                  <div className="globe-medallion-charm">
                    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#78350f" strokeWidth="1.6">
                      <circle cx="12" cy="12" r="10" />
                      <line x1="2" y1="12" x2="22" y2="12" />
                      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                    </svg>
                  </div>
                </div>
              </div>

              <div className="cover-gold-border">
                <div className="cover-content-box" style={{ maxWidth: '520px' }}>
                  <div style={{ fontSize: '3.2rem', marginBottom: '0.65rem' }}>🌍</div>
                  <h2 style={{ fontSize: '2.4rem', fontWeight: 900, color: '#ffffff', textTransform: 'uppercase', letterSpacing: '0.05em', margin: '0 0 0.5rem' }}>
                    Journey Complete
                  </h2>
                  <p style={{ color: '#fde68a', fontFamily: 'var(--scrapbook-font-hand)', fontSize: '1.45rem', margin: '0 0 2.2rem' }}>
                    {trip.daysCount} Days across {trip.destination} • Documented with candid polaroids
                  </p>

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
      </div>

      {/* Floating Bottom Control Dock */}
      <nav className="scrapbook-dock-bar no-print" aria-label="Scrapbook navigation" style={{ opacity: isBookReady ? 1 : 0.6, pointerEvents: isBookReady ? 'auto' : 'none', transition: 'opacity 0.25s ease' }}>
        <button
          type="button"
          className="dock-circle-btn"
          onClick={handlePrev}
          disabled={!isBookReady || currentPage === 0}
          title="Previous Page (Left Arrow)"
          aria-label="Previous page"
        >
          <ChevronLeft size={19} />
        </button>

        <div className="dock-page-meta">
          <span className="dock-page-text">
            {!isBookReady
              ? 'Loading...'
              : currentPage === 0
              ? 'Front Cover'
              : currentPage >= totalPages - 1
              ? 'Back Cover'
              : `Pages ${currentPage}-${Math.min(currentPage + 1, totalPages - 1)} of ${totalPages}`}
          </span>

          <div style={{ width: '190px' }}>
            <CustomDropdown<number>
              options={pageDropdownOptions}
              value={dropdownValue}
              onChange={(val) => handleJump(Number(val))}
              minWidth="180px"
              direction="up"
              className="dock-luxury-dropdown"
            />
          </div>
        </div>

        <button
          type="button"
          className="dock-circle-btn"
          onClick={handleNext}
          disabled={!isBookReady || currentPage >= totalPages - 1}
          title="Next Page (Right Arrow)"
          aria-label="Next page"
        >
          <ChevronRight size={19} />
        </button>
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
