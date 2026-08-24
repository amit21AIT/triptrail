import React, { useEffect, useRef, useState, useCallback } from 'react';
import { PageFlip } from 'page-flip';
import {
  ChevronLeft,
  ChevronRight,
  Sparkles,
  X,
  Compass,
  Share2,
  Copy,
  Image as ImageIcon
} from 'lucide-react';
import type { Trip, DayMemory, MemoryPhoto } from '../types/trip';
import { getRandomPlacePhoto } from '../services/destinationsData';

interface ScrapbookViewProps {
  trip: Trip;
  onOpenShareModal?: () => void;
  onCloneTrip?: () => void;
}

/* ==========================================================================
   DESK ACCESSORIES (Matching Flat-Lay Top-Down Studio Look)
   ========================================================================== */

// 1. Potted Green Plant (Top-Left)
const DeskPottedPlant: React.FC = () => (
  <div className="desk-accessory desk-potted-plant" title="Potted Table Plant">
    <svg width="120" height="120" viewBox="0 0 130 130" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <filter id="plantShadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="4" dy="8" stdDeviation="6" floodColor="#000000" floodOpacity="0.45" />
        </filter>
      </defs>
      <g filter="url(#plantShadow)">
        {/* Ceramic Pot Rim */}
        <circle cx="65" cy="65" r="50" fill="#1e293b" stroke="#334155" strokeWidth="3" />
        <circle cx="65" cy="65" r="44" fill="#0f172a" />
        <circle cx="65" cy="65" r="40" fill="#451a03" />
        {/* Succulent Leaves */}
        <path d="M65 65 Q45 20 65 10 Q85 20 65 65 Z" fill="#16a34a" />
        <path d="M65 65 Q110 45 120 65 Q110 85 65 65 Z" fill="#15803d" />
        <path d="M65 65 Q85 110 65 120 Q45 110 65 65 Z" fill="#16a34a" />
        <path d="M65 65 Q20 85 10 65 Q20 45 65 65 Z" fill="#15803d" />
        <path d="M65 65 Q95 30 105 25 Q100 40 65 65 Z" fill="#22c55e" />
        <path d="M65 65 Q100 95 105 105 Q90 100 65 65 Z" fill="#16a34a" />
        <path d="M65 65 Q35 100 25 105 Q30 90 65 65 Z" fill="#22c55e" />
        <path d="M65 65 Q30 35 25 25 Q40 30 65 65 Z" fill="#16a34a" />
        <circle cx="65" cy="65" r="14" fill="#4ade80" />
        <circle cx="65" cy="65" r="7" fill="#86efac" />
      </g>
    </svg>
  </div>
);

// 2. Reading Glasses (Top-Center / Left of Book)
const DeskReadingGlasses: React.FC = () => (
  <div className="desk-accessory desk-reading-glasses" title="Traveler's Reading Glasses">
    <svg width="135" height="55" viewBox="0 0 150 65" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <filter id="glassesShadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="3" dy="6" stdDeviation="5" floodColor="#000000" floodOpacity="0.4" />
        </filter>
      </defs>
      <g filter="url(#glassesShadow)">
        {/* Left Lens Frame & Glass */}
        <rect x="15" y="10" width="50" height="42" rx="14" fill="rgba(255,255,255,0.08)" stroke="#0f172a" strokeWidth="4.5" />
        <path d="M22 18 Q35 14 48 18" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.6" />
        {/* Right Lens Frame & Glass */}
        <rect x="85" y="10" width="50" height="42" rx="14" fill="rgba(255,255,255,0.08)" stroke="#0f172a" strokeWidth="4.5" />
        <path d="M92 18 Q105 14 118 18" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.6" />
        {/* Bridge */}
        <path d="M65 24 Q75 16 85 24" stroke="#0f172a" strokeWidth="4.5" fill="none" strokeLinecap="round" />
        {/* Left & Right Temple Hinges */}
        <line x1="15" y1="20" x2="4" y2="16" stroke="#0f172a" strokeWidth="4.5" strokeLinecap="round" />
        <line x1="135" y1="20" x2="146" y2="16" stroke="#0f172a" strokeWidth="4.5" strokeLinecap="round" />
      </g>
    </svg>
  </div>
);

// 3. Ceramic Coffee Cup with Saucer (Top-Right)
const DeskCoffeeCup: React.FC = () => (
  <div className="desk-accessory desk-coffee-cup" title="Fresh Roast Coffee">
    <svg width="125" height="125" viewBox="0 0 140 140" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <filter id="cupShadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="4" dy="8" stdDeviation="6" floodColor="#000000" floodOpacity="0.45" />
        </filter>
        <radialGradient id="coffeeDark" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#78350f" />
          <stop offset="70%" stopColor="#451a03" />
          <stop offset="100%" stopColor="#1c0a00" />
        </radialGradient>
      </defs>
      <g filter="url(#cupShadow)">
        {/* Saucer */}
        <circle cx="70" cy="70" r="56" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="2.5" />
        <circle cx="70" cy="70" r="44" fill="#f1f5f9" stroke="#cbd5e1" strokeWidth="1.5" />
        {/* Cup Rim & Dark Coffee */}
        <circle cx="68" cy="68" r="36" fill="#ffffff" stroke="#e2e8f0" strokeWidth="3.5" />
        <circle cx="68" cy="68" r="32" fill="url(#coffeeDark)" />
        {/* Latte Crema Ring */}
        <circle cx="68" cy="68" r="26" stroke="#d97706" strokeWidth="1.5" strokeOpacity="0.4" fill="none" />
        {/* Cup Handle */}
        <path d="M104 56 C115 60 115 76 104 80" stroke="#ffffff" strokeWidth="4.5" strokeLinecap="round" />
      </g>
    </svg>
  </div>
);

// 4. Vintage Brass Magnifying Glass (Bottom-Right)
const DeskMagnifyingGlass: React.FC = () => (
  <div className="desk-accessory desk-magnifying-glass" title="Explorer's Magnifying Glass">
    <svg width="135" height="135" viewBox="0 0 160 160" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <filter id="glassShadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="6" dy="10" stdDeviation="8" floodColor="#000000" floodOpacity="0.5" />
        </filter>
        <radialGradient id="lensShine" cx="35%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.4" />
          <stop offset="40%" stopColor="#bae6fd" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#0284c7" stopOpacity="0.04" />
        </radialGradient>
        <linearGradient id="brassRim" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="35%" stopColor="#d97706" />
          <stop offset="70%" stopColor="#fde047" />
          <stop offset="100%" stopColor="#92400e" />
        </linearGradient>
        <linearGradient id="woodHandle" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#78350f" />
          <stop offset="50%" stopColor="#451a03" />
          <stop offset="100%" stopColor="#290e02" />
        </linearGradient>
      </defs>
      <g filter="url(#glassShadow)">
        <path d="M102 102 L146 146 C149 149 149 154 146 157 C143 160 138 160 135 157 L91 113 Z" fill="url(#woodHandle)" stroke="#b45309" strokeWidth="1.5" />
        <rect x="94" y="94" width="12" height="18" transform="rotate(-45 94 94)" fill="url(#brassRim)" rx="2" />
        <circle cx="58" cy="58" r="44" stroke="url(#brassRim)" strokeWidth="6" fill="none" />
        <circle cx="58" cy="58" r="41" fill="url(#lensShine)" />
        <path d="M30 45 A 32 32 0 0 1 65 24" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" strokeOpacity="0.7" />
      </g>
    </svg>
  </div>
);

// 5. Vintage Brass Pocket Compass (Bottom-Left)
const DeskVintageCompass: React.FC = () => (
  <div className="desk-accessory desk-compass" title="Expedition Compass">
    <svg width="115" height="115" viewBox="0 0 130 130" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <filter id="compassShadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="4" dy="8" stdDeviation="6" floodColor="#000000" floodOpacity="0.45" />
        </filter>
        <linearGradient id="brassOuter" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="40%" stopColor="#b45309" />
          <stop offset="75%" stopColor="#fde047" />
          <stop offset="100%" stopColor="#78350f" />
        </linearGradient>
        <radialGradient id="dialBg" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="85%" stopColor="#fef08a" />
          <stop offset="100%" stopColor="#eab308" />
        </radialGradient>
      </defs>
      <g filter="url(#compassShadow)">
        <circle cx="65" cy="14" r="10" stroke="url(#brassOuter)" strokeWidth="3.5" fill="none" />
        <circle cx="65" cy="72" r="48" fill="url(#brassOuter)" />
        <circle cx="65" cy="72" r="42" fill="url(#dialBg)" stroke="#b45309" strokeWidth="2" />
        <circle cx="65" cy="72" r="34" stroke="#d97706" strokeWidth="1" strokeDasharray="2 4" fill="none" />
        <line x1="65" y1="36" x2="65" y2="108" stroke="#b45309" strokeWidth="1" />
        <line x1="29" y1="72" x2="101" y2="72" stroke="#b45309" strokeWidth="1" />
        <text x="65" y="46" textAnchor="middle" fill="#dc2626" fontSize="10" fontWeight="900" fontFamily="sans-serif">N</text>
        <text x="65" y="104" textAnchor="middle" fill="#1e293b" fontSize="9" fontWeight="900" fontFamily="sans-serif">S</text>
        <text x="96" y="75" textAnchor="middle" fill="#1e293b" fontSize="9" fontWeight="900" fontFamily="sans-serif">E</text>
        <text x="34" y="75" textAnchor="middle" fill="#1e293b" fontSize="9" fontWeight="900" fontFamily="sans-serif">W</text>
        <polygon points="65,42 70,72 65,68 60,72" fill="#dc2626" />
        <polygon points="65,102 70,72 65,76 60,72" fill="#0284c7" />
        <circle cx="65" cy="72" r="3.5" fill="#fef08a" stroke="#78350f" strokeWidth="1" />
      </g>
    </svg>
  </div>
);

// 6. Vintage Fountain Pen (Bottom-Center)
const DeskFountainPen: React.FC = () => (
  <div className="desk-accessory desk-fountain-pen" title="Traveler's Fountain Pen">
    <svg width="140" height="45" viewBox="0 0 170 50" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <filter id="penShadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="3" dy="5" stdDeviation="4" floodColor="#000000" floodOpacity="0.4" />
        </filter>
        <linearGradient id="penBody" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#334155" />
          <stop offset="40%" stopColor="#0f172a" />
          <stop offset="100%" stopColor="#020617" />
        </linearGradient>
        <linearGradient id="goldAccents" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fde047" />
          <stop offset="50%" stopColor="#ca8a04" />
          <stop offset="100%" stopColor="#854d0e" />
        </linearGradient>
      </defs>
      <g filter="url(#penShadow)" transform="rotate(-15 85 25)">
        <rect x="40" y="20" width="105" height="10" rx="4" fill="url(#penBody)" />
        <rect x="40" y="19" width="4" height="12" fill="url(#goldAccents)" />
        <rect x="135" y="19" width="4" height="12" fill="url(#goldAccents)" />
        <polygon points="40,21 28,23 28,27 40,29" fill="#0f172a" />
        <polygon points="28,22 10,25 28,28" fill="url(#goldAccents)" />
        <line x1="10" y1="25" x2="22" y2="25" stroke="#713f12" strokeWidth="1" />
        <circle cx="23" cy="25" r="1" fill="#713f12" />
        <rect x="100" y="17" width="30" height="3" rx="1.5" fill="url(#goldAccents)" />
      </g>
    </svg>
  </div>
);

/* ==========================================================================
   MAIN SCRAPBOOK COMPONENT
   ========================================================================== */

export const ScrapbookView: React.FC<ScrapbookViewProps> = ({
  trip,
  onOpenShareModal,
  onCloneTrip
}) => {
  const bookContainerRef = useRef<HTMLDivElement>(null);
  const pageFlipRef = useRef<PageFlip | null>(null);

  const [currentPage, setCurrentPage] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [selectedPhoto, setSelectedPhoto] = useState<MemoryPhoto | null>(null);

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
          });
        }
      } catch (err) {
        console.error('Failed to initialize PageFlip:', err);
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
      {/* Explorer's Wooden Desk Scene */}
      <div className="scrapbook-wooden-desk">
        {/* Ambient Desk Accessories */}
        <DeskPottedPlant />
        <DeskReadingGlasses />
        <DeskCoffeeCup />
        <DeskMagnifyingGlass />
        <DeskVintageCompass />
        <DeskFountainPen />

        {/* 3D Realistic PageFlip Stage */}
        <div className="scrapbook-stage-wrapper">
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
