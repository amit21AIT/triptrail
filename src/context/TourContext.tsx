import React, { createContext, useContext, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useTrip } from './TripContext';
import { createSampleMasterpieceTrip } from '../services/sampleTripData';
import confetti from 'canvas-confetti';

export interface TourStepConfig {
  id: string;
  targetSelector: string;
  fallbackTargetSelector?: string;
  title: string;
  content: string;
  placement: 'top' | 'bottom' | 'left' | 'right' | 'auto';
  route: string; // '/', '/plan', '/itinerary', '/expenses', '/memories', '/myatlas'
  badge: string;
  badgeColor: string;
  actionTip?: string;
}

export const TOUR_STEPS: TourStepConfig[] = [
  // --- 1. SMART TRIP CREATOR (LANDING) ---
  {
    id: 'hero-creator-form',
    targetSelector: '[data-tour="hero-form-card"]',
    title: '1. Smart Trip Creator Studio',
    content: 'Start planning any adventure in seconds. Enter your destination with live autocomplete, pick dates with season detection, choose party dynamics, set custom budget ranges, and select travel vibes.',
    placement: 'bottom',
    route: '/',
    badge: 'TRIP CREATOR',
    badgeColor: 'var(--accent-sunset)',
    actionTip: '✨ Real-time search, date calculations & flexible budget brackets in one studio.'
  },

  // --- 2. LAUNCH ACTION BUTTON (LANDING) ---
  {
    id: 'launch-planner-step',
    targetSelector: '[data-tour="hero-start-btn"]',
    title: '2. Start Planning Action',
    content: 'Click "Start Planning Journey" to submit your preferences and choose your planning mode.',
    placement: 'top',
    route: '/',
    badge: 'LAUNCH TRIP',
    badgeColor: 'var(--accent-sunset)',
    actionTip: '👆 Click Next Step to choose your planning mode.'
  },

  // --- 3. AI BLUEPRINTS VS SELF-PLAN CHOICE (LANDING) ---
  {
    id: 'ai-choice-step',
    targetSelector: '[data-tour="ai-choice-modal"]',
    fallbackTargetSelector: '[data-tour="hero-start-btn"]',
    title: '3. AI Blueprints vs. Self-Plan Canvas',
    content: 'Choose your planning path: generate 3 AI-crafted blueprint masterplans tailored with match scores, curated schedules & pacing, or start with a blank canvas to build from scratch.',
    placement: 'bottom',
    route: '/',
    badge: 'AI OR DIY CHOICE',
    badgeColor: 'var(--accent-purple)',
    actionTip: '⚡ Select AI Blueprints for instant masterplans or Self-Plan for complete control.'
  },

  // --- 4. DAY TIMELINE TABS (PLANNER) ---
  {
    id: 'day-selector-step',
    targetSelector: '[data-tour="day-selector-bar"]',
    title: '4. Day-by-Day Timeline Tabs',
    content: 'Organize your days effortlessly. Switch between day tabs to view stop counts, daily per-person spend summaries, and day photo collage themes.',
    placement: 'bottom',
    route: '/plan',
    badge: 'TIMELINE TABS',
    badgeColor: 'var(--accent-sunset)'
  },

  // --- 5. CURATED STOPS & DETAILS (PLANNER) ---
  {
    id: 'activity-card-step',
    targetSelector: '[data-tour="first-activity-card"]',
    title: '5. Curated Stops & Details',
    content: 'Each stop card features scenic photography, scheduled timings, category badges, real-time commute calculations, and personal travel notes.',
    placement: 'bottom',
    route: '/plan',
    badge: 'STOPS & PLACES',
    badgeColor: 'var(--accent-azure)',
    actionTip: '📝 Easily edit timing, reorder places up/down, or view commute times.'
  },

  // --- 6. ADD PLACES (PLANNER) ---
  {
    id: 'add-place-step',
    targetSelector: '[data-tour="add-place-action"]',
    title: '6. Add Places to Your Day',
    content: 'Click this button to add custom attractions, dining spots, scenic viewpoints, or relaxing coffee breaks to your selected day.',
    placement: 'top',
    route: '/plan',
    badge: 'ADD PLACES',
    badgeColor: 'var(--accent-sunset)'
  },

  // --- 7. EXPERIENCE SEARCH & TIMINGS (ADD PLACE MODAL) ---
  {
    id: 'add-place-modal-step',
    targetSelector: '[data-tour="add-place-modal"]',
    fallbackTargetSelector: '[data-tour="add-place-action"]',
    title: '7. Experience Search & Timings',
    content: 'Search 50,000+ attractions with Google Maps or pick handpicked destination highlights. Set morning/afternoon/evening timing, category icons, durations, and visit notes.',
    placement: 'bottom',
    route: '/plan',
    badge: 'EXPERIENCE DETAILS',
    badgeColor: 'var(--accent-azure)',
    actionTip: '🔍 Search by name or category to find must-visit spots with rich photos.'
  },

  // --- 8. ATTACH TICKETS & BOOKINGS (PLANNER) ---
  {
    id: 'attached-booking-step',
    targetSelector: '[data-tour="attached-booking-badge"]',
    fallbackTargetSelector: '[data-tour="first-activity-card"]',
    title: '8. Attach Tickets & Bookings',
    content: 'Attach flight tickets, hotel check-ins, train passes, and tour vouchers with confirmation codes, booking links, and PDF files directly to any stop.',
    placement: 'bottom',
    route: '/plan',
    badge: 'BOOKINGS & TICKETS',
    badgeColor: 'var(--accent-gold)',
    actionTip: '🎫 Keep all confirmation codes, check-in times & vouchers in one place.'
  },

  // --- 9. SYNCHRONIZED ROUTE MAP (PLANNER) ---
  {
    id: 'route-map-step',
    targetSelector: '[data-tour="map-container"]',
    title: '9. Synchronized Interactive Route Map',
    content: 'All planned places are pinned on an interactive Leaflet map with numbered markers, route polyline connections, and popup previews.',
    placement: 'left',
    route: '/plan',
    badge: 'INTERACTIVE MAP',
    badgeColor: 'var(--accent-purple)'
  },

  // --- 10. NAVIGATE TO ITINERARY MAGAZINE (NAVBAR TAB) ---
  {
    id: 'nav-to-itinerary-step',
    targetSelector: '[data-tour="nav-tab-itinerary"]',
    title: '10. How to Open Itinerary Magazine',
    content: 'Click the "Itinerary Magazine" tab in the top navigation bar to transform your trip plan into an editorial magazine lookbook!',
    placement: 'bottom',
    route: '/plan',
    badge: 'SWITCH VIEW',
    badgeColor: 'var(--accent-rose)',
    actionTip: '👆 Click this tab or press Next Step to view the Itinerary Magazine studio.'
  },

  // --- 11. EDITORIAL ITINERARY MAGAZINE (ITINERARY) ---
  {
    id: 'itinerary-lookbook-step',
    targetSelector: '[data-tour="itinerary-banner"]',
    title: '11. Editorial Itinerary Magazine',
    content: 'Experience your trip formatted into a luxury travel magazine with cover photography, morning-to-night narratives, booking callouts, and 1-click high-res PDF export.',
    placement: 'bottom',
    route: '/itinerary',
    badge: 'EDITORIAL LOOKBOOK',
    badgeColor: 'var(--accent-sunset)',
    actionTip: '📖 Print or export a magazine-grade PDF lookbook for offline travel.'
  },

  // --- 12. NAVIGATE TO TRIP EXPENSES (NAVBAR TAB) ---
  {
    id: 'nav-to-expenses-step',
    targetSelector: '[data-tour="nav-tab-expenses"]',
    title: '12. How to Open Trip Expenses',
    content: 'Click the "Trip Expenses" tab in the top navigation bar to open the financial ledger and Splitwise calculations.',
    placement: 'bottom',
    route: '/itinerary',
    badge: 'SWITCH VIEW',
    badgeColor: 'var(--accent-gold)',
    actionTip: '👆 Click this tab or press Next Step to view the Expenses Studio.'
  },

  // --- 13. EXPENSES & SPLITWISE (EXPENSES) ---
  {
    id: 'expenses-overview-step',
    targetSelector: '[data-tour="expenses-overview"]',
    title: '13. Expense Ledger & Splitwise Engine',
    content: 'Track total spend, average daily spend, category breakdown analytics, and automatic per-person splits tailored to your travel party size.',
    placement: 'bottom',
    route: '/expenses',
    badge: 'SPLITWISE & METRICS',
    badgeColor: 'var(--accent-gold)'
  },

  // --- 14. LOG & TAG EXPENSES (EXPENSES) ---
  {
    id: 'log-expense-step',
    targetSelector: '[data-tour="log-expense-btn"]',
    fallbackTargetSelector: '[data-tour="expenses-overview"]',
    title: '14. Log & Tag Expenses',
    content: 'Easily record expenses, select which day and place they belong to, specify who paid, and track 1-person splits with multi-currency support.',
    placement: 'bottom',
    route: '/expenses',
    badge: 'LOG EXPENSES',
    badgeColor: 'var(--accent-emerald)',
    actionTip: '💰 Filter expenses by day and category with real-time totals.'
  },

  // --- 15. NAVIGATE TO TRIP MEMORIES (NAVBAR TAB) ---
  {
    id: 'nav-to-memories-step',
    targetSelector: '[data-tour="nav-tab-memories"]',
    title: '15. How to Open Trip Memories',
    content: 'Click the "Trip Memories" tab in the top navigation bar to view your post-trip photo scrapbook and travel journal!',
    placement: 'bottom',
    route: '/expenses',
    badge: 'SWITCH VIEW',
    badgeColor: 'var(--accent-rose)',
    actionTip: '👆 Click this tab or press Next Step to view the Memories Studio.'
  },

  // --- 16. TRIP MEMORIES SCRAPBOOK (MEMORIES) ---
  {
    id: 'memories-scrapbook-step',
    targetSelector: '[data-tour="memories-grid"]',
    title: '16. Trip Memories & Polaroid Scrapbook',
    content: 'Preserve your adventure in an aesthetic scrapbook album! Each day features Polaroid snapshots with washi tape stickers, custom tilt angles, and handwritten story captions.',
    placement: 'top',
    route: '/memories',
    badge: 'TRIP MEMORIES',
    badgeColor: 'var(--accent-rose)',
    actionTip: '📸 Click any Polaroid snapshot to inspect full details and travel memories.'
  },

  // --- 17. 3D ANIMATED PHYSICAL SCRAPBOOK (MEMORIES) ---
  {
    id: 'memories-3d-preview-step',
    targetSelector: '[data-tour="memories-3d-preview-btn"]',
    fallbackTargetSelector: '[data-tour="memories-grid"]',
    title: '17. 3D Animated Physical Scrapbook',
    content: 'Click "3D Scrapbook Preview ✨" to transform your journey into an interactive 3D physical book! Flip through pages with realistic paper turning physics, travel stamps, and textured photo albums.',
    placement: 'bottom',
    route: '/memories',
    badge: '3D SCRAPBOOK FLIPBOOK',
    badgeColor: 'var(--accent-sunset)',
    actionTip: '📖 Experience realistic page flipping and vintage physical album textures.'
  },

  // --- 18. UPLOAD PHOTOS & TRAVEL STORIES (MEMORIES) ---
  {
    id: 'memories-upload-step',
    targetSelector: '[data-tour="memories-add-photo"]',
    fallbackTargetSelector: '[data-tour="memories-grid"]',
    title: '18. Add Photos & Daily Highlight Quotes',
    content: 'Upload camera photos from your device, paste web image URLs, and write personal highlight quotes at the top of each day to capture the true spirit of your adventure.',
    placement: 'bottom',
    route: '/memories',
    badge: 'ADD PHOTOS & STORIES',
    badgeColor: 'var(--accent-purple)',
    actionTip: '✍️ Add personal quotes, funny moments, and photo captions for every day.'
  },

  // --- 19. NAVIGATE TO MY ATLAS (NAVBAR GLOBE BUTTON) ---
  {
    id: 'nav-to-atlas-step',
    targetSelector: '[data-tour="nav-atlas-btn"]',
    title: '19. How to Open My Atlas Tracker',
    content: 'Click the "My Atlas" globe button in the top-right navbar at any time to open your lifetime world and India scratch map!',
    placement: 'bottom',
    route: '/memories',
    badge: 'MY ATLAS BUTTON',
    badgeColor: 'var(--accent-emerald)',
    actionTip: '👆 Click the globe button or press Next Step to explore My Atlas.'
  },

  // --- 20. MY ATLAS SCRATCH MAP (MY ATLAS) ---
  {
    id: 'my-atlas-map-step',
    targetSelector: '[data-tour="atlas-map-container"]',
    title: '20. My Atlas Global Scratch Map',
    content: 'Pin and scratch off every country and Indian state you visit! Click any region on the map to mark it as visited, choose custom colors, and log travel years.',
    placement: 'top',
    route: '/myatlas',
    badge: 'SCRATCH MAP',
    badgeColor: 'var(--accent-emerald)',
    actionTip: '🌍 Click any country to mark as Visited or add to your Bucket List!'
  },

  // --- 21. EXPLORER STATS & BADGES (MY ATLAS) ---
  {
    id: 'my-atlas-stats-step',
    targetSelector: '[data-tour="atlas-stats-pills"]',
    fallbackTargetSelector: '[data-tour="atlas-map-container"]',
    title: '21. Explorer Ranks & Lifetime Stats',
    content: 'Track your lifetime percentage of the world explored, calculate continents visited, and unlock Globetrotter rank badges as your travel footprint grows!',
    placement: 'bottom',
    route: '/myatlas',
    badge: 'EXPLORER STATS',
    badgeColor: 'var(--accent-azure)',
    actionTip: '🏆 Level up your explorer tier from Rookie Nomad to Global Pathfinder!'
  }
];

interface TourContextType {
  isTourActive: boolean;
  currentStepIndex: number;
  currentStep: TourStepConfig;
  totalSteps: number;
  tourTripId: string | null;
  startTour: () => void;
  nextStep: () => void;
  prevStep: () => void;
  endTour: () => void;
  goToStep: (index: number) => void;
}

const TourContext = createContext<TourContextType | null>(null);

export const TourProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { userTrips, saveTrip } = useTrip();

  const [isTourActive, setIsTourActive] = useState(false);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [tourTripId, setTourTripId] = useState<string | null>(null);

  // Helper to ensure sample trip exists
  const getOrCreateTourTrip = (): string => {
    const existingTourTrip = userTrips.find(t => t.id.startsWith('trip_sample_rome') || t.destination.toLowerCase() === 'rome');
    if (existingTourTrip) {
      setTourTripId(existingTourTrip.id);
      return existingTourTrip.id;
    }

    const sample = createSampleMasterpieceTrip();
    saveTrip(sample);
    setTourTripId(sample.id);
    return sample.id;
  };

  const startTour = () => {
    const tripId = getOrCreateTourTrip();
    setTourTripId(tripId);
    setCurrentStepIndex(0);
    setIsTourActive(true);

    if (location.pathname !== '/') {
      navigate('/');
    }
  };

  const endTour = () => {
    setIsTourActive(false);
    setCurrentStepIndex(0);
  };

  const goToStep = (index: number) => {
    if (index < 0 || index >= TOUR_STEPS.length) return;
    const targetStep = TOUR_STEPS[index];
    const activeTripId = tourTripId || getOrCreateTourTrip();

    setCurrentStepIndex(index);

    // Route navigation
    if (targetStep.route === '/') {
      if (location.pathname !== '/') navigate('/');
    } else if (targetStep.route === '/plan') {
      const targetUrl = `/plan/${activeTripId}`;
      if (location.pathname !== targetUrl) navigate(targetUrl);
    } else if (targetStep.route === '/itinerary') {
      const targetUrl = `/itinerary/${activeTripId}`;
      if (location.pathname !== targetUrl) navigate(targetUrl);
    } else if (targetStep.route === '/expenses') {
      const targetUrl = `/expenses/${activeTripId}`;
      if (location.pathname !== targetUrl) navigate(targetUrl);
    } else if (targetStep.route === '/memories') {
      const targetUrl = `/memories/${activeTripId}`;
      if (location.pathname !== targetUrl) navigate(targetUrl);
    } else if (targetStep.route === '/myatlas') {
      if (location.pathname !== '/myatlas') navigate('/myatlas');
    }
  };

  const nextStep = () => {
    if (currentStepIndex < TOUR_STEPS.length - 1) {
      goToStep(currentStepIndex + 1);
    } else {
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 }
      });
      endTour();
    }
  };

  const prevStep = () => {
    if (currentStepIndex > 0) {
      goToStep(currentStepIndex - 1);
    }
  };

  const currentStep = TOUR_STEPS[currentStepIndex];

  return (
    <TourContext.Provider
      value={{
        isTourActive,
        currentStepIndex,
        currentStep,
        totalSteps: TOUR_STEPS.length,
        tourTripId,
        startTour,
        nextStep,
        prevStep,
        endTour,
        goToStep
      }}
    >
      {children}
    </TourContext.Provider>
  );
};

export const useTour = (): TourContextType => {
  const context = useContext(TourContext);
  if (!context) {
    throw new Error('useTour must be used within a TourProvider');
  }
  return context;
};
