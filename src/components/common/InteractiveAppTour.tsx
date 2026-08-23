import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Compass,
  ArrowRight,
  ArrowLeft,
  X,
  Receipt,
  Camera,
  Globe2,
  BookOpen,
  CheckCircle2,
  Users,
  Play,
  RotateCcw,
  Clock,
  Layers,
  ChevronRight
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface InteractiveAppTourProps {
  isOpen: boolean;
  onClose: () => void;
  onLaunchSampleTrip?: () => void;
  onExploreAtlas?: () => void;
}

interface TourStep {
  id: string;
  category: string;
  badgeIcon: React.ReactNode;
  badgeColor: string;
  title: string;
  description: string;
  keyHighlights: string[];
}

const TOUR_STEPS: TourStep[] = [
  {
    id: 'ai-creator',
    category: '1. SMART JOURNEY CREATOR & AI BLUEPRINTS',
    badgeIcon: <Sparkles size={14} />,
    badgeColor: 'var(--accent-sunset)',
    title: 'Design your journey in seconds — with AI or DIY',
    description: 'Enter any city, pick your travel party, set custom budget ranges, and select travel vibes. Choose between 3 AI-crafted tailored blueprints or start with a clean day-by-day canvas.',
    keyHighlights: [
      'Real-time autocomplete for 50,000+ global cities & landmarks',
      'AI tailored blueprints customized for your exact travel party & budget',
      'Flexible date range picker with automatic season tagging'
    ]
  },
  {
    id: 'trip-canvas',
    category: '2. INTERACTIVE TRIP CANVAS & ROUTE MAPS',
    badgeIcon: <Compass size={14} />,
    badgeColor: 'var(--accent-azure)',
    title: 'Curate daily stops with live commute & interactive map',
    description: 'Organize places across day tabs with automatic real-time distance and walk/drive commute calculations between every single stop. View all pins synced in real-time on an interactive Leaflet map.',
    keyHighlights: [
      'Live commute calculations (walk/transit/drive times & distance)',
      'Drag, reorder, and swap stops with smooth micro-animations',
      'Attach flight/hotel/train tickets & booking confirmations'
    ]
  },
  {
    id: 'itinerary-lookbook',
    category: '3. EDITORIAL MAGAZINE & LOOKBOOK PDF',
    badgeIcon: <BookOpen size={14} />,
    badgeColor: 'var(--accent-purple)',
    title: 'Transform plans into a luxury travel magazine',
    description: 'Experience your trip formatted as a luxury editorial publication with photography, curated morning-to-night timelines, booking callouts, and 1-click export to a print-ready PDF lookbook.',
    keyHighlights: [
      'Magazine cover styling with rich destination photography',
      'Editorial day breakdown with highlights and tips',
      'Export high-resolution PDF for offline travel'
    ]
  },
  {
    id: 'expense-splitter',
    category: '4. EXPENSE LEDGER & SMART SPLITWISE ENGINE',
    badgeIcon: <Receipt size={14} />,
    badgeColor: 'var(--accent-gold)',
    title: 'Effortless group expense tracking & per-person splits',
    description: 'Track food, transit, entry tickets, and shopping with multi-currency support. Automatic per-person share calculations tailored for solo travelers, couples, families, and friends.',
    keyHighlights: [
      'Automatic Splitwise per-person cost calculations',
      'Day-wise spend breakdown & Category distribution analytics',
      'Tag expenses directly to itinerary places & activities'
    ]
  },
  {
    id: 'polaroid-memories',
    category: '5. POLAROID SCRAPBOOK & MEMORY STUDIO',
    badgeIcon: <Camera size={14} />,
    badgeColor: 'var(--accent-rose)',
    title: 'Relive adventures in a nostalgic Polaroid scrapbook',
    description: 'Once your trip is completed, turn memories into a vintage Polaroid scrapbook! Upload custom photos, add handwritten diary notes, filter by day, and export a timeless keepsake album.',
    keyHighlights: [
      'Realistic retro Polaroid cards with handwritten storytelling',
      'Filter photos by day or flip through the complete trip collection',
      'Export Polaroid Scrapbook PDF to share with friends & family'
    ]
  },
  {
    id: 'my-atlas',
    category: '6. MY ATLAS TRAVEL TRACKER & SCRATCH MAP',
    badgeIcon: <Globe2 size={14} />,
    badgeColor: 'var(--accent-emerald)',
    title: 'Track your global adventures on an interactive map',
    description: 'Pin every country and Indian state you visit! Track lifetime travel statistics, unlock explorer rank badges, calculate continent percentages, and visualize your home country map.',
    keyHighlights: [
      'Interactive SVG World Map and Detailed India State Map',
      'Track Visited vs Bucket List destinations with 1 click',
      'Live explorer statistics: countries count, percentage explored, badges'
    ]
  }
];

export const InteractiveAppTour: React.FC<InteractiveAppTourProps> = ({
  isOpen,
  onClose,
  onLaunchSampleTrip,
  onExploreAtlas
}) => {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);

  // Interactive Playground States
  // Step 1: AI Blueprint simulation
  const [aiSimulated, setAiSimulated] = useState(false);
  const [simulatedVibes, setSimulatedVibes] = useState<string[]>(['⛩️ Culture', '🍜 Foodie']);

  // Step 2: Canvas reorder simulation
  const [canvasStops, setCanvasStops] = useState([
    { id: 'stop-1', name: 'Colosseum & Forum', time: '09:00 AM', category: '🏛️ Sightseeing', distance: '1.2 km (15m walk)' },
    { id: 'stop-2', name: 'Trevi Fountain', time: '11:30 AM', category: '⛲ Landmark', distance: '850 m (10m walk)' },
    { id: 'stop-3', name: 'Trastevere Bistro', time: '01:30 PM', category: '🍝 Food & Wine', distance: '2.1 km (8m cab)' }
  ]);

  // Step 4: Split engine simulation
  const [splitPartyCount, setSplitPartyCount] = useState(3);
  const [simulatedTotalBill] = useState(4800);

  // Step 5: Polaroid card flip simulation
  const [isPolaroidFlipped, setIsPolaroidFlipped] = useState(false);

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight') {
        handleNextStep();
      } else if (e.key === 'ArrowLeft') {
        handlePrevStep();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, currentStepIndex]);

  if (!isOpen) return null;

  const currentStep = TOUR_STEPS[currentStepIndex];
  const progressPercent = ((currentStepIndex + 1) / TOUR_STEPS.length) * 100;

  const handleNextStep = () => {
    if (currentStepIndex < TOUR_STEPS.length - 1) {
      setCurrentStepIndex(prev => prev + 1);
    } else {
      triggerConfetti();
    }
  };

  const handlePrevStep = () => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex(prev => prev - 1);
    }
  };

  const triggerConfetti = () => {
    confetti({
      particleCount: 75,
      spread: 70,
      origin: { y: 0.6 }
    });
  };

  const handleSwapStops = () => {
    setCanvasStops(prev => [prev[1], prev[0], prev[2]]);
  };

  return (
    <div className="tour-modal-backdrop animate-fadeIn" onClick={onClose}>
      <div
        className="tour-modal-card animate-scaleUp"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Interactive Quick Tour"
      >
        {/* Top Header Bar */}
        <div className="tour-card-top-bar">
          <div className="tour-step-pill" style={{ color: currentStep.badgeColor, borderColor: `${currentStep.badgeColor}40` }}>
            {currentStep.badgeIcon}
            <span>{currentStep.category}</span>
          </div>

          <div className="tour-top-actions">
            <span className="tour-step-counter">
              Step <strong>{currentStepIndex + 1}</strong> of {TOUR_STEPS.length}
            </span>
            <button
              type="button"
              className="tour-close-btn"
              onClick={onClose}
              title="Close Tour"
              aria-label="Close Tour"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Dynamic Progress Bar */}
        <div className="tour-progress-track">
          <div
            className="tour-progress-fill"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Main Content Layout: Left Info & Right Interactive Playground */}
        <div className="tour-body-grid">
          {/* Left Column: Description & Value Props */}
          <div className="tour-info-column">
            <h2 className="tour-title">{currentStep.title}</h2>
            <p className="tour-description">{currentStep.description}</p>

            <div className="tour-highlights-box">
              <h4 className="tour-highlights-title">
                <Sparkles size={14} color="var(--accent-sunset)" /> Key Capabilities:
              </h4>
              <ul className="tour-highlights-list">
                {currentStep.keyHighlights.map((hl, idx) => (
                  <li key={idx} className="tour-highlight-item">
                    <CheckCircle2 size={15} className="tour-check-icon" />
                    <span>{hl}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Right Column: Interactive Hands-On Simulation Playground */}
          <div className="tour-playground-column">
            <div className="tour-playground-header">
              <div className="tour-playground-label">
                <Play size={12} fill="currentColor" /> Interactive Preview & Action
              </div>
              <span className="tour-try-it-badge">Hands-on Sandbox</span>
            </div>

            <div className="tour-playground-surface">
              {/* STEP 1 PLAYGROUND: AI Blueprint Simulation */}
              {currentStep.id === 'ai-creator' && (
                <div className="tour-sim-box">
                  <div className="tour-sim-tag-row">
                    <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-secondary)' }}>Select Vibes:</span>
                    {['⛩️ Culture', '🍜 Foodie', '🏖️ Relaxed', '🥾 Adventure'].map(vibe => {
                      const active = simulatedVibes.includes(vibe);
                      return (
                        <button
                          key={vibe}
                          type="button"
                          className={`tour-sim-pill ${active ? 'active' : ''}`}
                          onClick={() => {
                            if (active) setSimulatedVibes(prev => prev.filter(v => v !== vibe));
                            else setSimulatedVibes(prev => [...prev, vibe]);
                          }}
                        >
                          {vibe}
                        </button>
                      );
                    })}
                  </div>

                  {!aiSimulated ? (
                    <div className="tour-sim-card-prompt">
                      <div className="tour-sim-prompt-icon">✨</div>
                      <h4 style={{ margin: '0.4rem 0 0.2rem', fontSize: '0.95rem' }}>Experience AI Blueprint Engine</h4>
                      <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: 0, marginBottom: '0.75rem' }}>
                        Simulate generating a 4-Day Kyoto cultural masterplan tailored for couple travelers.
                      </p>
                      <button
                        type="button"
                        className="btn btn-sm btn-primary"
                        onClick={() => {
                          setAiSimulated(true);
                          triggerConfetti();
                        }}
                      >
                        <Sparkles size={14} /> <span>Generate AI Blueprint Preview</span>
                      </button>
                    </div>
                  ) : (
                    <div className="tour-sim-blueprint-card animate-scaleUp">
                      <div className="tour-blueprint-header">
                        <span className="tour-blueprint-badge">✨ AI Tailored Match (98%)</span>
                        <button
                          type="button"
                          className="tour-sim-reset-btn"
                          onClick={() => setAiSimulated(false)}
                          title="Reset"
                        >
                          <RotateCcw size={12} />
                        </button>
                      </div>
                      <h4 className="tour-blueprint-title">Kyoto Zen & Culinary Heritage Trail</h4>
                      <p className="tour-blueprint-meta">4 Days • 💑 Couple • ⛩️ Fushimi Inari, Gion, Arashiyama Bamboo Grove</p>
                      <div className="tour-blueprint-tags">
                        <span className="tour-tag">🌿 Bamboo Walk</span>
                        <span className="tour-tag">🍵 Tea Ceremony</span>
                        <span className="tour-tag">🍜 Kaiseki Dinner</span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* STEP 2 PLAYGROUND: Canvas Reorder & Commute Calculation */}
              {currentStep.id === 'trip-canvas' && (
                <div className="tour-sim-box">
                  <div className="tour-sim-header-row">
                    <span style={{ fontSize: '0.8rem', fontWeight: 800, color: 'var(--text-primary)' }}>Day 1: Rome Exploration</span>
                    <button
                      type="button"
                      className="btn btn-sm btn-secondary"
                      onClick={handleSwapStops}
                      style={{ fontSize: '0.75rem', padding: '0.2rem 0.55rem' }}
                    >
                      <Layers size={13} /> <span>Reorder Stops</span>
                    </button>
                  </div>

                  <div className="tour-stops-list">
                    {canvasStops.map((stop, idx) => (
                      <div key={stop.id} className="tour-stop-card">
                        <div className="tour-stop-left">
                          <span className="tour-stop-num">{idx + 1}</span>
                          <div>
                            <div className="tour-stop-name">{stop.name}</div>
                            <div className="tour-stop-cat">{stop.category} • {stop.time}</div>
                          </div>
                        </div>
                        <div className="tour-stop-commute">
                          <Clock size={11} /> {stop.distance}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* STEP 3 PLAYGROUND: Magazine Lookbook Preview */}
              {currentStep.id === 'itinerary-lookbook' && (
                <div className="tour-sim-box">
                  <div className="tour-magazine-preview">
                    <div className="tour-magazine-cover">
                      <div className="tour-magazine-tag">JOURNEY MAGAZINE • ISSUE 04</div>
                      <h3 className="tour-magazine-headline">AMALFI COAST</h3>
                      <p className="tour-magazine-sub">SUN-DRENCHED CLIFFS & LEMON GROVES</p>
                      <div className="tour-magazine-footer">
                        <span>5 Days Plan</span>
                        <span>•</span>
                        <span>Curated Route</span>
                        <span>•</span>
                        <span>Lookbook PDF</span>
                      </div>
                    </div>
                    <div className="tour-magazine-note">
                      📖 Includes day-by-day editorial schedules, dining recommendations, directions, and print-ready layout.
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 4 PLAYGROUND: Live Expense Splitter Calculator */}
              {currentStep.id === 'expense-splitter' && (
                <div className="tour-sim-box">
                  <div className="tour-split-calc-card">
                    <div className="tour-split-header">
                      <span>Group Dinner & Sightseeing Tickets</span>
                      <strong style={{ color: 'var(--accent-sunset)', fontSize: '1.05rem' }}>₹{simulatedTotalBill.toLocaleString()}</strong>
                    </div>

                    <div className="tour-split-controls">
                      <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span>Travel Party Split:</span>
                        <strong style={{ color: 'var(--accent-emerald)', fontSize: '0.95rem' }}>
                          <Users size={14} style={{ display: 'inline', verticalAlign: 'middle', marginRight: '3px' }} />
                          {splitPartyCount} {splitPartyCount === 1 ? 'Person' : 'People'}
                        </strong>
                      </label>

                      <input
                        type="range"
                        min={1}
                        max={6}
                        value={splitPartyCount}
                        onChange={(e) => setSplitPartyCount(parseInt(e.target.value))}
                        className="tour-slider-input"
                      />
                    </div>

                    <div className="tour-split-result">
                      <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Each Person's Share:</span>
                      <div className="tour-split-amount">
                        ₹{Math.round(simulatedTotalBill / splitPartyCount).toLocaleString()}
                        <span style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-secondary)', marginLeft: '4px' }}>/ person</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 5 PLAYGROUND: Polaroid Scrapbook Flip */}
              {currentStep.id === 'polaroid-memories' && (
                <div className="tour-sim-box" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                  <div
                    className={`tour-polaroid-card ${isPolaroidFlipped ? 'flipped' : ''}`}
                    onClick={() => setIsPolaroidFlipped(prev => !prev)}
                    title="Click to flip Polaroid"
                  >
                    {!isPolaroidFlipped ? (
                      <>
                        <div className="tour-polaroid-photo">
                          <img
                            src="https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=600&q=80"
                            alt="Kyoto Memory"
                          />
                        </div>
                        <div className="tour-polaroid-caption">
                          "Sunset at Fushimi Inari Gates ⛩️"
                          <span style={{ display: 'block', fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: '2px' }}>Day 2 • Kyoto, Japan</span>
                        </div>
                      </>
                    ) : (
                      <div className="tour-polaroid-back">
                        <h5 style={{ margin: 0, fontSize: '0.85rem', color: 'var(--accent-sunset)' }}>Handwritten Story</h5>
                        <p style={{ fontSize: '0.76rem', color: '#1e293b', fontStyle: 'italic', margin: '0.4rem 0' }}>
                          "We climbed up past the crowds and found a secluded tea stand overlooking Kyoto city at twilight."
                        </p>
                        <span style={{ fontSize: '0.65rem', color: '#64748b' }}>Click to flip back 🔄</span>
                      </div>
                    )}
                  </div>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                    👆 Click Polaroid to flip & read journal story
                  </span>
                </div>
              )}

              {/* STEP 6 PLAYGROUND: My Atlas Country & State Explorer */}
              {currentStep.id === 'my-atlas' && (
                <div className="tour-sim-box">
                  <div className="tour-atlas-preview-card">
                    <div className="tour-atlas-stats-grid">
                      <div className="tour-atlas-stat-box">
                        <span className="tour-atlas-stat-val">18</span>
                        <span className="tour-atlas-stat-lbl">Countries</span>
                      </div>
                      <div className="tour-atlas-stat-box">
                        <span className="tour-atlas-stat-val">4</span>
                        <span className="tour-atlas-stat-lbl">Continents</span>
                      </div>
                      <div className="tour-atlas-stat-box">
                        <span className="tour-atlas-stat-val">8%</span>
                        <span className="tour-atlas-stat-lbl">World Visited</span>
                      </div>
                    </div>

                    <div className="tour-atlas-badge-row">
                      <span className="tour-atlas-badge">🏆 Level 4 Globetrotter</span>
                      <span className="tour-atlas-badge">🇮🇳 12 States Visited</span>
                    </div>

                    {onExploreAtlas && (
                      <button
                        type="button"
                        className="btn btn-sm btn-secondary"
                        onClick={() => {
                          onClose();
                          onExploreAtlas();
                        }}
                        style={{ width: '100%', marginTop: '0.5rem' }}
                      >
                        <Globe2 size={14} color="var(--accent-emerald)" />
                        <span>Open My Atlas Travel Map</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer Navigation Bar */}
        <div className="tour-modal-footer">
          {/* Step dots */}
          <div className="tour-dots-row">
            {TOUR_STEPS.map((step, idx) => (
              <button
                key={step.id}
                type="button"
                className={`tour-dot ${idx === currentStepIndex ? 'active' : ''}`}
                onClick={() => setCurrentStepIndex(idx)}
                title={`Go to step ${idx + 1}`}
                aria-label={`Go to step ${idx + 1}: ${step.title}`}
              />
            ))}
          </div>

          {/* Action Buttons */}
          <div className="tour-nav-buttons">
            <button
              type="button"
              className="btn btn-secondary tour-btn-prev"
              onClick={handlePrevStep}
              disabled={currentStepIndex === 0}
            >
              <ArrowLeft size={16} />
              <span>Back</span>
            </button>

            {currentStepIndex < TOUR_STEPS.length - 1 ? (
              <button
                type="button"
                className="btn btn-primary tour-btn-next"
                onClick={handleNextStep}
              >
                <span>Next Step</span>
                <ArrowRight size={16} />
              </button>
            ) : (
              <div style={{ display: 'flex', gap: '0.65rem' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={onClose}
                >
                  <span>Done</span>
                </button>

                {onLaunchSampleTrip && (
                  <button
                    type="button"
                    className="btn btn-primary tour-btn-launch"
                    onClick={() => {
                      onClose();
                      onLaunchSampleTrip();
                    }}
                    style={{ boxShadow: '0 4px 20px rgba(255, 107, 74, 0.45)' }}
                  >
                    <Sparkles size={16} />
                    <span>Launch Sample Trip</span>
                    <ChevronRight size={16} />
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
