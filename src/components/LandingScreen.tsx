import React, { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  MapPin,
  Users,
  Compass,
  ArrowRight,
  Trash2,
  Eye,
  Edit3,
  Flame,
  Search,
  Camera,
  Loader2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Play,
  Share2,
  Globe,
  Lock,
  Calendar,
  Wallet,
  SlidersHorizontal,
  Receipt,
  Copy
} from 'lucide-react';
import type { Trip, PartyType } from '../types/trip';
import { formatCurrency, formatBudgetCompact, formatDateRange, getSeasonFromDate, getCurrencyBudgetConfig, normalizeCurrencyCode } from '../types/trip';
import { VIBE_OPTIONS } from '../services/destinationsData';
import { searchDestinationsAutocomplete } from '../services/geocoding';
import type { DestinationSuggestion } from '../services/geocoding';
import { ConfirmModal } from './ConfirmModal';
import { BudgetRangeSlider } from './common/BudgetRangeSlider';
import { useAuth } from '../context/AuthContext';
import { DateRangePicker, calculateDaysInclusive } from './common/DateRangePicker';
import { ReviewsSection } from './common/ReviewsSection';
import { Footer } from './common/Footer';
import { CustomDropdown } from './common/CustomDropdown';
import { ShareModal } from './ShareModal';
import { useTour } from '../context/TourContext';
import { useToast } from './Toast';

interface LandingScreenProps {
  savedTrips: Trip[];
  aiRemaining?: number | null;
  onStartNewTrip: (
    destination: string,
    daysCount: number,
    partyType: PartyType,
    vibes: string[],
    mode: 'self' | 'ai',
    selectedPlace?: DestinationSuggestion,
    budget?: number,
    specialInstructions?: string,
    startDate?: string,
    endDate?: string
  ) => void;
  onOpenTrip: (trip: Trip, mode: 'planner' | 'itinerary' | 'expenses' | 'memories') => void;
  onDeleteTrip: (tripId: string) => void;
  onUpdateTrip?: (updatedTrip: Trip) => void;
  onDuplicateTrip?: (trip: Trip) => void;
  onOpenRoamMap?: () => void;
}

export const LandingScreen: React.FC<LandingScreenProps> = ({
  savedTrips,
  aiRemaining,
  onStartNewTrip,
  onOpenTrip,
  onDeleteTrip,
  onUpdateTrip,
  onDuplicateTrip
}) => {
  const toast = useToast();
  const { currentUser } = useAuth();
  const currency = normalizeCurrencyCode(currentUser?.preferredCurrency || 'INR');
  const currencyBudgetConfig = getCurrencyBudgetConfig(currency);

  const { startTour, isTourActive, currentStepIndex } = useTour();
  const [destination, setDestination] = useState('');
  const [destinationError, setDestinationError] = useState(false);
  const [shareTripTarget, setShareTripTarget] = useState<Trip | null>(null);

  // Automatically open AI Choice modal when guided tour reaches Step 3 (index 2)
  useEffect(() => {
    if (isTourActive && currentStepIndex === 2) {
      if (!destination) setDestination('Rome');
      setShowAIOptionsPrompt(true);
    } else if (isTourActive && currentStepIndex !== 2 && showAIOptionsPrompt) {
      setShowAIOptionsPrompt(false);
    }
  }, [isTourActive, currentStepIndex]);

  // Default dates: Next week (7 days from now) for 4 days
  const defaultStartDate = new Date().toISOString().split('T')[0];
  const defaultEndDate = (() => {
    const d = new Date();
    d.setDate(d.getDate() + 6); // 7-day default week trip
    return d.toISOString().split('T')[0];
  })();

  const [startDate, setStartDate] = useState(defaultStartDate);
  const [endDate, setEndDate] = useState(defaultEndDate);
  const [daysCount, setDaysCount] = useState<number>(() => calculateDaysInclusive(defaultStartDate, defaultEndDate));
  const [partyType, setPartyType] = useState<PartyType>('couple');
  const [budget, setBudget] = useState<number>(currencyBudgetConfig.defaultBudget);
  const [selectedVibes, setSelectedVibes] = useState<string[]>(['Beach & Coastal', 'Food & Culinary']);
  const [specialInstructions, setSpecialInstructions] = useState('');

  // Keep budget in sync when currency changes
  useEffect(() => {
    setBudget(prev => {
      if (prev < currencyBudgetConfig.min || prev > currencyBudgetConfig.max) {
        return currencyBudgetConfig.defaultBudget;
      }
      return prev;
    });
  }, [currency, currencyBudgetConfig.min, currencyBudgetConfig.max, currencyBudgetConfig.defaultBudget]);

  const [showAIOptionsPrompt, setShowAIOptionsPrompt] = useState(false);
  const [shelfFilter, setShelfFilter] = useState<'all' | 'draft' | 'completed'>('all');
  const [confirmDeleteTrip, setConfirmDeleteTrip] = useState<{ id: string; title: string } | null>(null);

  // Real-time Autocomplete Suggestions state
  const [suggestions, setSuggestions] = useState<DestinationSuggestion[]>([]);
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [selectedPlaceSuggestion, setSelectedPlaceSuggestion] = useState<DestinationSuggestion | undefined>(undefined);
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(-1);

  const searchInputWrapperRef = useRef<HTMLDivElement>(null);

  // Debounced real-time places auto-suggestion with cancelable abort controller
  useEffect(() => {
    if (!destination.trim() || destination.trim().length < 2) {
      setSuggestions([]);
      setIsDropdownOpen(false);
      setIsLoadingSuggestions(false);
      return;
    }

    const abortController = new AbortController();

    const timer = setTimeout(async () => {
      setIsLoadingSuggestions(true);
      try {
        const results = await searchDestinationsAutocomplete(destination, 8, abortController.signal);
        if (!abortController.signal.aborted) {
          setSuggestions(results);
          setIsDropdownOpen(results.length > 0);
        }
      } catch (err: any) {
        if (err.name !== 'AbortError') {
          console.error('Autocomplete error:', err);
        }
      } finally {
        if (!abortController.signal.aborted) {
          setIsLoadingSuggestions(false);
        }
      }
    }, 350);

    return () => {
      clearTimeout(timer);
      abortController.abort();
    };
  }, [destination]);

  // Click outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchInputWrapperRef.current && !searchInputWrapperRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectSuggestion = (place: DestinationSuggestion) => {
    setDestination(place.name);
    setDestinationError(false);
    setSelectedPlaceSuggestion(place);
    setIsDropdownOpen(false);
    setActiveSuggestionIndex(-1);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isDropdownOpen || suggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveSuggestionIndex(prev => (prev < suggestions.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveSuggestionIndex(prev => (prev > 0 ? prev - 1 : suggestions.length - 1));
    } else if (e.key === 'Enter') {
      if (activeSuggestionIndex >= 0 && activeSuggestionIndex < suggestions.length) {
        e.preventDefault();
        handleSelectSuggestion(suggestions[activeSuggestionIndex]);
      }
    } else if (e.key === 'Escape') {
      setIsDropdownOpen(false);
    }
  };

  const toggleVibe = (vibeLabel: string) => {
    if (selectedVibes.includes(vibeLabel)) {
      setSelectedVibes(selectedVibes.filter(v => v !== vibeLabel));
    } else {
      setSelectedVibes([...selectedVibes, vibeLabel]);
    }
  };

  const handleSelectQuickDest = (name: string) => {
    setDestination(name);
    setDestinationError(false);
    setIsDropdownOpen(false);
  };

  const handleDateRangeChange = (newStart: string, newEnd: string, newDays: number) => {
    setStartDate(newStart);
    setEndDate(newEnd);
    setDaysCount(newDays);
  };

  const handleInitiatePlan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!destination.trim()) {
      setDestinationError(true);
      toast.error('Please enter a location before clicking Start Planning Journey!', 'Destination Required');
      const inputEl = searchInputWrapperRef.current?.querySelector('input');
      if (inputEl) (inputEl as HTMLInputElement).focus();
      return;
    }
    setDestinationError(false);
    setShowAIOptionsPrompt(true);
  };

  const handleConfirmStart = (mode: 'self' | 'ai') => {
    setShowAIOptionsPrompt(false);
    const finalDest = destination.trim() || 'Kyoto, Japan';
    const finalDays = daysCount >= 1 ? daysCount : calculateDaysInclusive(startDate, endDate);
    onStartNewTrip(
      finalDest,
      finalDays,
      partyType,
      selectedVibes,
      mode,
      selectedPlaceSuggestion,
      budget,
      specialInstructions.trim() || undefined,
      startDate,
      endDate
    );
  };

  const [currentPage, setCurrentPage] = useState<number>(1);
  const [tripSearch, setTripSearch] = useState('');
  const [tripSort, setTripSort] = useState<'updated' | 'departure' | 'name'>('updated');
  const TRIPS_PER_PAGE = 9;

  const sortedTrips = [...savedTrips].sort((a, b) => {
    if (tripSort === 'name') return a.title.localeCompare(b.title);
    if (tripSort === 'departure') return (a.startDate || '9999').localeCompare(b.startDate || '9999');
    const timeA = new Date(a.updatedAt || a.createdAt || 0).getTime();
    const timeB = new Date(b.updatedAt || b.createdAt || 0).getTime();
    return timeB - timeA;
  });

  const filteredTrips = sortedTrips.filter(t => {
    if (!`${t.title} ${t.destination} ${t.country || ''}`.toLowerCase().includes(tripSearch.trim().toLowerCase())) return false;
    if (shelfFilter === 'all') return true;
    return t.status === shelfFilter;
  });

  const totalPages = Math.ceil(filteredTrips.length / TRIPS_PER_PAGE) || 1;
  const paginatedTrips = filteredTrips.slice((currentPage - 1) * TRIPS_PER_PAGE, currentPage * TRIPS_PER_PAGE);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(1);
    }
  }, [totalPages, currentPage]);

  return (
    <div className="landing-screen" style={{ position: 'relative' }}>
      {/* Clean Minimal Professional Travel Line Graffiti Background */}
      <div className="hero-graffiti-wrapper">
        <svg className="graffiti-svg" viewBox="0 0 1440 900" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path
            d="M-100 220 C 280 90, 580 340, 1050 160 S 1550 290, 1680 230"
            stroke="currentColor"
            strokeWidth="1.1"
            strokeDasharray="6 8"
          />
          <path
            d="M-80 380 C 360 260, 720 500, 1160 320 S 1500 440, 1620 370"
            stroke="currentColor"
            strokeWidth="0.8"
          />
          <path
            d="M-120 580 C 220 460, 680 670, 1120 540 S 1460 650, 1650 590"
            stroke="currentColor"
            strokeWidth="0.9"
            strokeDasharray="4 6"
          />

          {/* Top-Left: Vintage GPS Stamp */}
          <g transform="translate(150, 75) rotate(-5)">
            <rect x="-55" y="-16" width="110" height="32" rx="4" stroke="currentColor" strokeWidth="0.9" strokeDasharray="4 3" />
            <text x="0" y="-3" fill="currentColor" fontSize="6.5" fontWeight="800" letterSpacing="1" textAnchor="middle">GPS COORDINATES</text>
            <text x="0" y="9" fill="currentColor" fontSize="7.5" fontWeight="900" letterSpacing="1.2" textAnchor="middle">35° 41' N • 139° 41' E</text>
          </g>

          {/* Top-Right: Hot Air Balloon */}
          <g transform="translate(1290, 70) scale(0.75)">
            <path d="M 0 -38 C 22 -38, 26 -10, 12 10 L 6 22 L -6 22 L -12 10 C -26 -10, -22 -38, 0 -38 Z" stroke="currentColor" strokeWidth="1.1" fill="none" />
            <path d="M 0 -38 C 8 -38, 10 0, 0 22 C -10 0, -8 -38, 0 -38 Z" stroke="currentColor" strokeWidth="0.75" fill="none" />
            <line x1="-6" y1="26" x2="-4" y2="22" stroke="currentColor" strokeWidth="0.75" />
            <line x1="6" y1="26" x2="4" y2="22" stroke="currentColor" strokeWidth="0.75" />
            <rect x="-6" y="26" width="12" height="8" rx="1" stroke="currentColor" strokeWidth="1" fill="none" />
          </g>

          {/* Compass Rose (Top Left) */}
          <g transform="translate(120, 180)">
            <circle cx="0" cy="0" r="44" stroke="currentColor" strokeWidth="1" strokeDasharray="3 3" />
            <circle cx="0" cy="0" r="28" stroke="currentColor" strokeWidth="0.75" />
            <line x1="-52" y1="0" x2="52" y2="0" stroke="currentColor" strokeWidth="0.8" />
            <line x1="0" y1="-52" x2="0" y2="52" stroke="currentColor" strokeWidth="0.8" />
            <polygon points="0,-34 5,-10 0,0 -5,-10" fill="currentColor" opacity="0.55" />
            <polygon points="0,34 5,10 0,0 -5,10" fill="currentColor" opacity="0.2" />
            <polygon points="34,0 10,5 0,0 10,-5" fill="currentColor" opacity="0.35" />
            <polygon points="-34,0 -10,5 0,0 -10,-5" fill="currentColor" opacity="0.2" />
            <text x="0" y="-40" fill="currentColor" fontSize="7.5" fontWeight="800" textAnchor="middle">N</text>
            <text x="44" y="2.5" fill="currentColor" fontSize="7.5" fontWeight="800" textAnchor="start">E</text>
          </g>

          {/* Travel Suitcase (Mid Left) */}
          <g transform="translate(70, 420) rotate(-6)">
            <rect x="0" y="20" width="105" height="70" rx="8" stroke="currentColor" strokeWidth="1.2" fill="none" />
            <path d="M 38 20 L 38 8 C 38 4, 67 4, 67 8 L 67 20" stroke="currentColor" strokeWidth="1.2" fill="none" />
            <line x1="0" y1="55" x2="105" y2="55" stroke="currentColor" strokeWidth="0.75" />
            <line x1="26" y1="20" x2="26" y2="90" stroke="currentColor" strokeWidth="1" strokeDasharray="3 2" />
            <line x1="79" y1="20" x2="79" y2="90" stroke="currentColor" strokeWidth="1" strokeDasharray="3 2" />
            <rect x="23" y="50" width="6" height="10" rx="1" stroke="currentColor" strokeWidth="0.75" fill="none" />
            <rect x="76" y="50" width="6" height="10" rx="1" stroke="currentColor" strokeWidth="0.75" fill="none" />
            <path d="M 0 32 A 12 12 0 0 0 12 20" stroke="currentColor" strokeWidth="1" fill="none" />
            <path d="M 105 32 A 12 12 0 0 1 93 20" stroke="currentColor" strokeWidth="1" fill="none" />
            <circle cx="20" cy="94" r="3" stroke="currentColor" strokeWidth="1" />
            <circle cx="85" cy="94" r="3" stroke="currentColor" strokeWidth="1" />
            <text x="52.5" y="44" fill="currentColor" fontSize="7" fontWeight="800" letterSpacing="1.5" textAnchor="middle">VOYAGER</text>
          </g>

          {/* Passport Booklet (Bottom Left) */}
          <g transform="translate(140, 680) rotate(8)">
            <rect x="0" y="0" width="75" height="105" rx="5" stroke="currentColor" strokeWidth="1.2" fill="none" />
            <line x1="6" y1="0" x2="6" y2="105" stroke="currentColor" strokeWidth="0.75" opacity="0.6" />
            <text x="40.5" y="24" fill="currentColor" fontSize="6.5" fontWeight="900" letterSpacing="1.5" textAnchor="middle">PASSPORT</text>
            <circle cx="40.5" cy="52" r="16" stroke="currentColor" strokeWidth="0.9" fill="none" />
            <ellipse cx="40.5" cy="52" rx="16" ry="6" stroke="currentColor" strokeWidth="0.6" />
            <line x1="40.5" y1="36" x2="40.5" y2="68" stroke="currentColor" strokeWidth="0.6" />
          </g>

          {/* Sunglasses (Mid Right) */}
          <g transform="translate(1260, 420) rotate(6)">
            <path d="M -48 -10 C -48 -22, -12 -22, -8 -10 C -6 6, -14 20, -28 20 C -42 20, -48 6, -48 -10 Z" stroke="currentColor" strokeWidth="1.2" fill="none" />
            <path d="M 8 -10 C 12 -22, 48 -22, 48 -10 C 48 6, 42 20, 28 20 C 14 20, 6 6, 8 -10 Z" stroke="currentColor" strokeWidth="1.2" fill="none" />
            <path d="M -8 -10 C -2 -14, 2 -14, 8 -10" stroke="currentColor" strokeWidth="1.2" fill="none" />
            <line x1="-50" y1="-12" x2="50" y2="-12" stroke="currentColor" strokeWidth="0.9" />
          </g>

          {/* Globe Sphere Wireframe (Top Right) */}
          <g transform="translate(1310, 160)">
            <circle cx="0" cy="0" r="46" stroke="currentColor" strokeWidth="1" />
            <ellipse cx="0" cy="0" rx="46" ry="18" stroke="currentColor" strokeWidth="0.75" strokeDasharray="3 3" />
            <ellipse cx="0" cy="0" rx="20" ry="46" stroke="currentColor" strokeWidth="0.75" />
          </g>

          {/* Paris Eiffel Tower Architectural Line Art (Lower Right Margin) */}
          <g transform="translate(1300, 650) scale(0.9)">
            {/* Spire & Beacon */}
            <line x1="0" y1="-75" x2="0" y2="-62" stroke="currentColor" strokeWidth="1.2" />
            <circle cx="0" cy="-76" r="1.5" fill="currentColor" />
            <line x1="-6" y1="-80" x2="-2" y2="-77" stroke="currentColor" strokeWidth="0.75" strokeDasharray="1 2" />
            <line x1="6" y1="-80" x2="2" y2="-77" stroke="currentColor" strokeWidth="0.75" strokeDasharray="1 2" />
            {/* Top Dome */}
            <path d="M -3 -62 L 3 -62 L 4 -54 L -4 -54 Z" stroke="currentColor" strokeWidth="1" fill="none" />
            <rect x="-6" y="-54" width="12" height="3" rx="0.5" stroke="currentColor" strokeWidth="0.9" fill="none" />
            {/* Upper Tower Taper */}
            <path d="M -3 -51 L -7 -28 L 7 -28 L 3 -51 Z" stroke="currentColor" strokeWidth="1" fill="none" />
            <line x1="-4" y1="-42" x2="4" y2="-42" stroke="currentColor" strokeWidth="0.7" />
            <line x1="-5" y1="-35" x2="5" y2="-35" stroke="currentColor" strokeWidth="0.7" />
            <line x1="-3" y1="-51" x2="6" y2="-30" stroke="currentColor" strokeWidth="0.6" strokeDasharray="2 2" />
            <line x1="3" y1="-51" x2="-6" y2="-30" stroke="currentColor" strokeWidth="0.6" strokeDasharray="2 2" />
            {/* Middle Platform */}
            <rect x="-12" y="-28" width="24" height="4" rx="0.5" stroke="currentColor" strokeWidth="1" fill="none" />
            {/* Lower Tower Legs */}
            <path d="M -9 -24 L -20 20 L -10 20 L -4 -24 Z" stroke="currentColor" strokeWidth="1" fill="none" />
            <path d="M 9 -24 L 20 20 L 10 20 L 4 -24 Z" stroke="currentColor" strokeWidth="1" fill="none" />
            <line x1="-6" y1="-10" x2="6" y2="-10" stroke="currentColor" strokeWidth="0.75" />
            <line x1="-8" y1="5" x2="8" y2="5" stroke="currentColor" strokeWidth="0.75" />
            {/* Base Arch */}
            <path d="M -12 20 C -12 2, 12 2, 12 20" stroke="currentColor" strokeWidth="1.2" fill="none" />
            <rect x="-24" y="20" width="10" height="3" rx="0.5" stroke="currentColor" strokeWidth="0.9" fill="none" />
            <rect x="14" y="20" width="10" height="3" rx="0.5" stroke="currentColor" strokeWidth="0.9" fill="none" />
            <line x1="-28" y1="23" x2="28" y2="23" stroke="currentColor" strokeWidth="0.8" opacity="0.6" />
            <text x="0" y="32" textAnchor="middle" fill="currentColor" fontSize="6.5" fontWeight="800" letterSpacing="1.5">PARIS</text>
          </g>

          {/* Taj Mahal Dome & Minarets (Upper Left Margin) */}
          <g transform="translate(85, 290) scale(0.82)">
            <line x1="0" y1="-42" x2="0" y2="-34" stroke="currentColor" strokeWidth="1" />
            <circle cx="0" cy="-43" r="1.2" fill="currentColor" />
            <path d="M 0 -34 C -13 -34, -19 -19, -17 -7 L 17 -7 C 19 -19, 13 -34, 0 -34 Z" stroke="currentColor" strokeWidth="1.2" fill="none" />
            <rect x="-21" y="-7" width="42" height="26" stroke="currentColor" strokeWidth="1" fill="none" />
            <path d="M -10 19 L -10 4 C -10 -4, 10 -4, 10 4 L 10 19" stroke="currentColor" strokeWidth="1.2" fill="none" />
            <line x1="-30" y1="-26" x2="-30" y2="19" stroke="currentColor" strokeWidth="1" />
            <circle cx="-30" cy="-28" r="2.2" stroke="currentColor" strokeWidth="0.8" fill="none" />
            <line x1="-32" y1="-10" x2="-28" y2="-10" stroke="currentColor" strokeWidth="0.8" />
            <line x1="-32" y1="4" x2="-28" y2="4" stroke="currentColor" strokeWidth="0.8" />
            <line x1="30" y1="-26" x2="30" y2="19" stroke="currentColor" strokeWidth="1" />
            <circle cx="30" cy="-28" r="2.2" stroke="currentColor" strokeWidth="0.8" fill="none" />
            <line x1="28" y1="-10" x2="32" y2="-10" stroke="currentColor" strokeWidth="0.8" />
            <line x1="28" y1="4" x2="32" y2="4" stroke="currentColor" strokeWidth="0.8" />
            <line x1="-38" y1="19" x2="38" y2="19" stroke="currentColor" strokeWidth="1" />
            <text x="0" y="28" textAnchor="middle" fill="currentColor" fontSize="6.5" fontWeight="800" letterSpacing="1.5">AGRA</text>
          </g>
        </svg>
      </div>

      {/* Hero Section */}
      <section className="hero-section">
        {/* Ambient atmospheric glow spots */}
        <div className="hero-glow-blob hero-glow-left" aria-hidden="true" />
        <div className="hero-glow-blob hero-glow-right" aria-hidden="true" />

        <div className="landing-hero-split">
          {/* Left Column: Brand, Editorial Title, Value Props, Destination Preview Card, Tour Link */}
          <div className="landing-hero-left">
            <div className="hero-pill-badge">
              <span className="hero-pill-sparkle">✦</span>
              <span>A world of possibility. One workspace.</span>
            </div>

            <h1 className="hero-heading-display">
              <span className="hero-heading-line">Extraordinary trips.</span>
              <span className="hero-heading-line hero-heading-accent">Effortlessly planned.</span>
            </h1>

            <p className="hero-editorial-desc">
              From the first idea to the last sunset. Bring your places, plans, bookings, and memories together — and enjoy the journey.
            </p>

            <div className="hero-value-props-row">
              <span className="hero-value-prop-item">
                <Compass size={15} /> Plan your way
              </span>
              <span className="hero-value-prop-item">
                <Wallet size={15} /> Keep costs clear
              </span>
              <span className="hero-value-prop-item">
                <Camera size={15} /> Save every moment
              </span>
            </div>

            {/* Visual Stories Grid (Amalfi Coast destination & Polaroid memory scrapbook) */}
            <div className="hero-cards-showcase">
              {/* Visual Destination Card */}
              <div
                className="hero-story-card"
                onClick={() => handleSelectQuickDest('Amalfi Coast, Italy')}
                title="Explore Amalfi Coast"
              >
                <img
                  src="https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=1000&q=80"
                  alt="Amalfi Coast, Italy"
                  className="hero-story-img"
                  loading="eager"
                />
                <div className="hero-story-overlay">
                  <span className="hero-story-subtitle">Find your next chapter</span>
                  <div className="hero-story-headline">
                    Somewhere worth getting lost in.
                  </div>
                  <div className="hero-story-location">
                    <MapPin size={13} />
                    <span>Amalfi Coast, Italy</span>
                  </div>
                </div>

              </div>

              {/* Memories Scrapbook Preview Card */}
              <div
                className="hero-memories-card"
                title="Capture travel scrapbooks, Polaroids, and memories"
              >
                <img
                  src="/assets/features/memories_scrapbook_preview.jpg"
                  alt="Travel memories and Polaroid scrapbook"
                  className="hero-memories-img"
                  loading="lazy"
                />
                <div className="hero-memories-overlay">
                  <span className="hero-memories-badge">
                    <Camera size={12} />
                    <span>Captured Memories</span>
                  </span>
                  <div className="hero-memories-title">
                    Hold onto the feeling. Every Polaroid, ticket & note.
                  </div>
                  <div className="hero-memories-sub">
                    <span>Keep travel journals alive forever</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Guided walkthrough trigger button */}
            <div className="hero-left-actions-row">
              <button
                type="button"
                className="hero-how-it-works-btn"
                onClick={startTour}
                title="Start live in-app guided walkthrough"
                aria-label="See how TripTrail works"
              >
                <span className="hero-play-icon-bubble">
                  <Play size={12} fill="currentColor" />
                </span>
                <span>See how TripTrail works</span>
                <ArrowRight size={14} className="hero-arrow-hover" />
              </button>
            </div>
          </div>

          {/* Right Column: Trip Planner Form Card */}
          <div className="trip-creator-card" data-tour="hero-form-card">
            {/* Header matching screenshot: MAKE IT HAPPEN / Where to next? */}
            <div style={{ marginBottom: '1.25rem' }}>
              <div className="card-header-eyebrow">MAKE IT HAPPEN</div>
              <h2 className="card-header-main-title">Where to next?</h2>
            </div>

            <form onSubmit={handleInitiatePlan} noValidate>
              <div className="form-grid">
                {/* Destination Search with Real-Time Auto-Suggestions */}
                <div className="form-group" style={{ position: 'relative' }} ref={searchInputWrapperRef} data-tour="hero-destination">
                  <label className="form-label">
                    <MapPin size={17} /> Destination
                  </label>
                  <div className="input-wrapper">
                    {isLoadingSuggestions ? (
                      <Loader2 className="input-icon animate-spin" size={18} color="var(--accent-sunset)" />
                    ) : (
                      <Search className="input-icon" size={18} />
                    )}
                    <input
                      type="text"
                      className={`input-field ${destinationError ? 'input-field-error' : ''}`}
                      style={destinationError ? { borderColor: '#f43f5e', boxShadow: '0 0 0 3px rgba(244, 63, 94, 0.25)' } : undefined}
                      placeholder="Where would you like to go?"
                      value={destination}
                      onChange={(e) => {
                        setDestination(e.target.value);
                        if (e.target.value.trim()) setDestinationError(false);
                        setSelectedPlaceSuggestion(undefined);
                      }}
                      onFocus={() => {
                        if (suggestions.length > 0) setIsDropdownOpen(true);
                      }}
                      onKeyDown={handleKeyDown}
                      autoComplete="off"
                    />
                  </div>

                  {/* Inline Validation Error Message */}
                  {destinationError && (
                    <div style={{ color: '#f43f5e', fontSize: '0.8rem', fontWeight: 600, marginTop: '0.4rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <AlertCircle size={14} />
                      <span>Please enter a destination location before starting your plan.</span>
                    </div>
                  )}

                  {/* Real-Time Destinations, Cities & Countries Dropdown */}
                  {isDropdownOpen && suggestions.length > 0 && (
                    <div className="autocomplete-dropdown" style={{ maxHeight: '360px' }}>
                      <div style={{ padding: '0.4rem 0.75rem 0.25rem', fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        Suggested Destinations, Cities & Countries:
                      </div>
                      {suggestions.map((item, idx) => (
                        <div
                          key={item.id}
                          className={`autocomplete-item ${idx === activeSuggestionIndex ? 'active' : ''}`}
                          onClick={() => handleSelectSuggestion(item)}
                          onMouseEnter={() => setActiveSuggestionIndex(idx)}
                          style={{ alignItems: 'flex-start', padding: '0.65rem 0.85rem' }}
                        >
                          {item.photoUrl ? (
                            <img
                              src={item.photoUrl}
                              alt={item.name}
                              className="autocomplete-thumb"
                              style={{ width: '52px', height: '52px', borderRadius: '8px', objectFit: 'cover' }}
                            />
                          ) : (
                            <div
                              className="autocomplete-thumb"
                              style={{ width: '52px', height: '52px', borderRadius: '8px', background: 'var(--bg-surface-elevated)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                            >
                              <MapPin size={22} color="var(--accent-sunset)" />
                            </div>
                          )}
                          <div className="autocomplete-info" style={{ flex: 1 }}>
                            <div className="autocomplete-name" style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                              <span>{item.name}</span>
                              {item.flag && <span style={{ fontSize: '0.9rem' }}>{item.flag}</span>}
                              <span
                                style={{
                                  fontSize: '0.68rem',
                                  fontWeight: 700,
                                  textTransform: 'uppercase',
                                  padding: '1px 6px',
                                  borderRadius: '4px',
                                  background: item.type === 'country' ? 'rgba(59,130,246,0.15)' : item.type === 'island' ? 'rgba(20,184,166,0.15)' : item.type === 'town' ? 'rgba(234,179,8,0.15)' : 'rgba(255,107,74,0.15)',
                                  color: item.type === 'country' ? '#60a5fa' : item.type === 'island' ? '#2dd4bf' : item.type === 'town' ? '#facc15' : 'var(--accent-sunset)'
                                }}
                              >
                                {item.type === 'country' ? '🌍 Country' : item.type === 'island' ? '🏝️ Island' : item.type === 'town' ? '🏞️ Town' : item.type === 'region' ? '🗺️ Region' : item.type === 'landmark' ? '🏛️ Landmark' : '🏙️ City'}
                              </span>
                            </div>
                            <div className="autocomplete-location" style={{ marginTop: '2px', fontSize: '0.78rem' }}>
                              {item.locationName}
                            </div>
                            {item.tagline && (
                              <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', marginTop: '3px', lineHeight: 1.3, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                                {item.tagline}
                              </div>
                            )}
                          </div>
                          {item.vibeTag && (
                            <span className="badge badge-category" style={{ fontSize: '0.7rem', alignSelf: 'center', textTransform: 'capitalize' }}>
                              {item.vibeTag}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                </div>

                {/* Trip Dates Range Picker */}
                <div className="form-group" data-tour="hero-dates">
                  <label className="form-label">
                    <Calendar size={17} /> Trip Dates
                  </label>
                  <DateRangePicker
                    startDate={startDate}
                    endDate={endDate}
                    onChange={handleDateRangeChange}
                    hideLabel
                  />
                </div>
              </div>

              {/* Travel Party Type */}
              <div className="form-group" style={{ marginBottom: '1.5rem' }} data-tour="hero-party">
                <label className="form-label">
                  <Users size={17} /> Traveling with
                </label>
                <div className="party-grid">
                  {[
                    { id: 'solo', label: 'Solo', emoji: '🧭' },
                    { id: 'couple', label: 'Couple', emoji: '💕' },
                    { id: 'family', label: 'Family', emoji: '🏡' },
                    { id: 'friends', label: 'Friends', emoji: '👥' }
                  ].map((item) => (
                    <div
                      key={item.id}
                      className={`party-card ${partyType === item.id ? 'active' : ''}`}
                      onClick={() => setPartyType(item.id as PartyType)}
                    >
                      <span className="party-card-emoji">{item.emoji}</span>
                      <span className="party-card-title">{item.label}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Budget Range Slider */}
              <div data-tour="hero-budget" style={{ marginBottom: '1.25rem' }}>
                <BudgetRangeSlider
                  budget={budget}
                  onChange={setBudget}
                  currency={currency}
                />
              </div>

              {/* Always visible Personalize Section */}
              <div className="personalize-section-header">
                <span className="personalize-title-text">Personalize your trip</span>
                <span className="personalize-subtitle-text">Interests & special requests • optional</span>
              </div>

              <div className="personalize-content-always-visible">
                {/* Vibe Multi-select Pills */}
                <div className="form-group" style={{ marginBottom: '1.5rem' }} data-tour="hero-vibes">
                  <label className="form-label">
                    <Flame size={17} /> Your Interests
                  </label>
                  <div className="vibe-pills-grid">
                    {VIBE_OPTIONS.map((vibe) => {
                      const isSelected = selectedVibes.includes(vibe.label);
                      return (
                        <button
                          key={vibe.id}
                          type="button"
                          className={`vibe-pill ${isSelected ? 'active' : ''}`}
                          onClick={() => toggleVibe(vibe.label)}
                        >
                          <span>{vibe.icon}</span>
                          <span>{vibe.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Special Instructions / Notes */}
                <div className="form-group" style={{ marginBottom: '0.75rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.45rem' }}>
                    <label className="form-label" style={{ margin: 0 }}>
                      <Sparkles size={17} /> Anything else we should know?
                    </label>
                    {specialInstructions && (
                      <button
                        type="button"
                        onClick={() => setSpecialInstructions('')}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'var(--text-muted)',
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          padding: '1px 4px',
                          borderRadius: '4px',
                          textDecoration: 'underline'
                        }}
                      >
                        Clear
                      </button>
                    )}
                  </div>

                  <div style={{ position: 'relative' }}>
                    <textarea
                      className="input-field special-instructions-textarea"
                      placeholder="e.g., Pure vegetarian food, prefer quiet cafes, elderly traveler (minimal stairs), golden hour photo spots..."
                      value={specialInstructions}
                      onChange={(e) => setSpecialInstructions(e.target.value)}
                      rows={2}
                      maxLength={500}
                    />
                    {specialInstructions.length > 0 && (
                      <div
                        style={{
                          textAlign: 'right',
                          marginTop: '0.35rem',
                          fontSize: '0.72rem',
                          color: 'var(--text-muted)'
                        }}
                      >
                        {specialInstructions.length}/500
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Submit Action matching screenshot: Continue to planning */}
              <div className="hero-submit-wrap" data-tour="hero-start-btn">
                <button
                  type="submit"
                  className="btn btn-primary hero-submit-btn"
                >
                  <span>Continue to planning</span>
                  <ArrowRight size={17} />
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>

      {/* Saved Trips & Drafts Section */}
      <section className="shelf-section">
        <div className="shelf-header">
          <div>
            <h2 className="shelf-title">
              <Compass size={26} color="#ff8b70" />
              <span>Your trips</span>
            </h2>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              Pick up a plan, review your expenses, or revisit a journey.
            </p>
          </div>

          {/* Filter Tabs */}
          <div className="shelf-filter-tabs">
            <button
              className={`shelf-filter-btn ${shelfFilter === 'all' ? 'active' : ''}`}
              onClick={() => { setShelfFilter('all'); setCurrentPage(1); }}
            >
              All ({savedTrips.length})
            </button>
            <button
              className={`shelf-filter-btn ${shelfFilter === 'draft' ? 'active' : ''}`}
              onClick={() => { setShelfFilter('draft'); setCurrentPage(1); }}
            >
              Drafts ({savedTrips.filter(t => t.status === 'draft').length})
            </button>
            <button
              className={`shelf-filter-btn ${shelfFilter === 'completed' ? 'active' : ''}`}
              onClick={() => { setShelfFilter('completed'); setCurrentPage(1); }}
            >
              Completed ({savedTrips.filter(t => t.status === 'completed').length})
            </button>
          </div>
        </div>

        <div className="trip-collection-toolbar">
          <div className="trip-search-control">
            <Search size={17} aria-hidden="true" />
            <input type="search" aria-label="Search your trips" placeholder="Search trips" value={tripSearch} onChange={e => { setTripSearch(e.target.value); setCurrentPage(1); }} />
            {tripSearch && <button type="button" className="trip-search-clear" aria-label="Clear trip search" onClick={() => { setTripSearch(''); setCurrentPage(1); }}>Clear</button>}
          </div>
          <CustomDropdown
            className="trip-sort-control"
            minWidth="198px"
            align="right"
            icon={<SlidersHorizontal size={16} />}
            triggerPrefix="Sort by"
            options={[
              { value: 'updated', label: 'Recently updated' },
              { value: 'departure', label: 'Departure date' },
              { value: 'name', label: 'Trip name' }
            ]}
            value={tripSort}
            onChange={(value) => { setTripSort(value); setCurrentPage(1); }}
          />
        </div>
        {filteredTrips.length === 0 ? (
          <div style={{
            textAlign: 'center',
            padding: '3.5rem 2rem',
            background: 'var(--bg-surface)',
            border: '1px dashed var(--border-medium)',
            borderRadius: 'var(--radius-xl)'
          }}>
            <p style={{ color: 'var(--text-muted)', marginBottom: '1rem', fontSize: '1.05rem' }}>
              {tripSearch ? 'No matching trips. Try a different destination or clear your search.' : 'No trips in this view yet. Start a plan above.'}
            </p>
          </div>
        ) : (
          <>
            <div className="trips-grid">
              {paginatedTrips.map((trip) => {
                const totalActivities = trip.days.reduce((acc, d) => acc + d.activities.length, 0);
                const isCompleted = trip.status === 'completed';
                const isPublic = trip.isItineraryPublic || trip.isMemoriesPublic;

                return (
                  <div key={trip.id} className={`trip-card ${isCompleted ? 'trip-card--completed' : 'trip-card--draft'}`}>
                    {/* Status accent strip */}
                    <div className="trip-card-accent" />

                    <div
                      className="trip-card-cover"
                      onClick={() => onOpenTrip(trip, isCompleted ? 'itinerary' : 'planner')}
                    >
                      <img src={trip.coverImage} alt={trip.title} loading="lazy" />
                      <div className="trip-card-cover-overlay" />

                      {/* Top badges */}
                      <div className="trip-card-badges">
                        <span className="trip-card-badge trip-card-badge--info">
                          <span className="trip-badge-emoji">{trip.partyType === 'solo' ? '🎒' : trip.partyType === 'couple' ? '💑' : trip.partyType === 'family' ? '👨‍👩‍👧‍👦' : '👯‍♂️'}</span>
                          <span>{trip.partyType} • {trip.daysCount} {trip.daysCount === 1 ? 'Day' : 'Days'}</span>
                        </span>
                        <span className={`trip-card-badge trip-card-badge--status ${isCompleted ? 'status-completed' : 'status-draft'}`}>
                          <span className="status-indicator-dot" />
                          <span>{isCompleted ? 'Completed' : 'Draft'}</span>
                        </span>
                      </div>

                      {/* Bottom overlay info on cover */}
                      <div className="trip-card-cover-info">
                        <div className="trip-card-cover-destination">
                          <MapPin size={12} />
                          <span>{trip.destination}</span>
                        </div>
                      </div>
                    </div>

                    <div className="trip-card-body">
                      <h3
                        className="trip-card-title"
                        onClick={() => onOpenTrip(trip, isCompleted ? 'itinerary' : 'planner')}
                        title={trip.title}
                      >
                        {trip.title}
                      </h3>

                      <div className="trip-card-details">
                        <span className="trip-card-stops">
                          <Compass size={12} />
                          {totalActivities} stops
                        </span>
                        {trip.budget && (
                          <span className="trip-card-detail-budget">
                            <Wallet size={11} />
                            <span>{formatBudgetCompact(trip.budget, currency)}</span>
                          </span>
                        )}
                        <span className="trip-card-privacy-dot" title={isPublic ? 'Public' : 'Private'}>
                          {isPublic ? <Globe size={11} /> : <Lock size={11} />}
                          {isPublic ? 'Public' : 'Private'}
                        </span>
                      </div>

                      {/* Vibes as sleek pills */}
                      <div className="trip-card-vibes">
                        {trip.vibes.slice(0, 3).map((v, i) => (
                          <span key={i} className="trip-card-vibe-pill">
                            {v}
                          </span>
                        ))}
                      </div>

                      <div className="trip-card-footer">
                        <div className="trip-card-actions">
                          {!isCompleted && (
                            <button
                              type="button"
                              className="trip-action-btn trip-action-btn--plan"
                              onClick={() => onOpenTrip(trip, 'planner')}
                              title="Open Planner"
                            >
                              <Edit3 size={14} />
                              <span>Plan</span>
                            </button>
                          )}
                          <button
                            type="button"
                            className="trip-action-btn trip-action-btn--view"
                            onClick={() => onOpenTrip(trip, 'itinerary')}
                            title="View Itinerary"
                          >
                            <Eye size={14} />
                            <span>View</span>
                          </button>
                          <button
                            type="button"
                            className="trip-action-btn trip-action-btn--view"
                            onClick={() => onOpenTrip(trip, 'expenses')}
                            title="Manage Trip Expenses & Bookings"
                          >
                            <Receipt size={14} />
                            <span>Expenses</span>
                          </button>
                          {isCompleted && (
                            <button
                              type="button"
                              className="trip-action-btn trip-action-btn--memories"
                              onClick={() => onOpenTrip(trip, 'memories')}
                              title="Memories"
                            >
                              <Camera size={14} />
                              <span>Memories</span>
                            </button>
                          )}
                          <button
                            type="button"
                            className="trip-action-btn trip-action-btn--share"
                            onClick={(e) => {
                              e.stopPropagation();
                              setShareTripTarget(trip);
                            }}
                            title="Share Trip"
                          >
                            <Share2 size={14} />
                            <span>Share</span>
                          </button>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                          {onDuplicateTrip && (
                            <button
                              type="button"
                              className="trip-card-delete-btn"
                              style={{ color: 'var(--text-secondary)' }}
                              onClick={(e) => {
                                e.stopPropagation();
                                onDuplicateTrip(trip);
                              }}
                              title="Duplicate Trip"
                              aria-label="Duplicate Trip"
                            >
                              <Copy size={14} />
                            </button>
                          )}
                          <button
                            type="button"
                            className="trip-card-delete-btn"
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmDeleteTrip({ id: trip.id, title: trip.title });
                            }}
                            title="Delete Trip"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pagination Controls (9 items per page) */}
            {totalPages > 1 && (
              <div className="shelf-pagination-container">
                <div className="shelf-pagination-info">
                  Showing <strong>{(currentPage - 1) * TRIPS_PER_PAGE + 1}</strong>–<strong>{Math.min(currentPage * TRIPS_PER_PAGE, filteredTrips.length)}</strong> of <strong>{filteredTrips.length}</strong> trips
                </div>

                <div className="shelf-pagination-controls">
                  <button
                    type="button"
                    className="shelf-page-btn"
                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1}
                    title="Previous Page"
                  >
                    <ChevronLeft size={16} />
                  </button>

                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                    <button
                      key={pageNum}
                      type="button"
                      className={`shelf-page-btn ${currentPage === pageNum ? 'active' : ''}`}
                      onClick={() => setCurrentPage(pageNum)}
                    >
                      {pageNum}
                    </button>
                  ))}

                  <button
                    type="button"
                    className="shelf-page-btn"
                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                    disabled={currentPage === totalPages}
                    title="Next Page"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </section>

      {/* Visual Separation Divider */}
      <div className="landing-section-divider">
        <div className="landing-divider-line" />
        <div className="landing-divider-badge" title="Traveler Testimonials">
          <Sparkles size={16} />
        </div>
        <div className="landing-divider-line" />
      </div>

      {/* Community Reviews & Ratings Section */}
      <ReviewsSection />

      {/* Universal Modern Application Footer */}
      <Footer />

      {/* Start Choice Modal (Self-Plan vs AI Template) */}
      {showAIOptionsPrompt && (
        <div className="modal-backdrop">
          <div className="modal-content" style={{ maxWidth: '620px', textAlign: 'center', padding: '2.5rem' }} data-tour="ai-choice-modal">
            <div className="brand-icon-wrapper" style={{ width: '56px', height: '56px', margin: '0 auto 1.25rem' }}>
              <Sparkles size={28} color="#ffffff" />
            </div>

            <h2 style={{ fontSize: '1.8rem', marginBottom: '0.5rem' }}>
              How would you like to start planning for {destination}?
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', marginBottom: specialInstructions.trim() ? '0.9rem' : '2rem' }}>
              📅 {formatDateRange(startDate, endDate)} ({daysCount} {daysCount === 1 ? 'Day' : 'Days'} • {getSeasonFromDate(startDate).season}) • {partyType} trip • <strong style={{ color: 'var(--accent-sunset-light)' }}>{formatCurrency(budget, currency)}</strong> (excl. flights) • {selectedVibes.join(', ')}
            </p>

            {specialInstructions.trim() && (
              <div
                style={{
                  background: 'rgba(255, 107, 74, 0.08)',
                  border: '1px solid rgba(255, 107, 74, 0.25)',
                  borderRadius: 'var(--radius-md)',
                  padding: '0.65rem 0.95rem',
                  marginBottom: '1.75rem',
                  fontSize: '0.82rem',
                  color: 'var(--text-secondary)',
                  textAlign: 'left',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '0.55rem'
                }}
              >
                <Sparkles size={15} color="var(--accent-sunset)" style={{ flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <strong style={{ color: 'var(--text-primary)', display: 'block', fontSize: '0.8rem', marginBottom: '2px' }}>
                    Your Special Preferences:
                  </strong>
                  <span style={{ fontStyle: 'italic', color: 'var(--accent-sunset-light)', lineHeight: 1.4 }}>
                    "{specialInstructions.trim()}"
                  </span>
                </div>
              </div>
            )}

            <div className="modal-form-grid-2" style={{ marginBottom: '2rem' }}>
              {/* Choice 1: AI Templates */}
              <button
                type="button"
                style={{
                  width: '100%',
                  background: 'var(--bg-surface-elevated)',
                  border: '1px solid var(--border-accent)',
                  borderRadius: 'var(--radius-lg)',
                  padding: '1.75rem 1.25rem',
                  cursor: 'pointer',
                  textAlign: 'center',
                  transition: 'all 0.2s ease',
                  position: 'relative',
                  font: 'inherit'
                }}
                onClick={() => handleConfirmStart('ai')}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-3px)';
                  e.currentTarget.style.boxShadow = 'var(--shadow-md)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                <div style={{ fontSize: '2.2rem', marginBottom: '0.5rem' }}>✨</div>
                <h4 style={{ fontSize: '1.15rem', marginBottom: '0.4rem', color: 'var(--accent-sunset-light)' }}>
                  {currentUser?.email.toLowerCase() === 'demo@roamcanvas.app' ? 'Sign in for AI Blueprints' : 'AI Tailored Blueprints'}
                </h4>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  {currentUser?.email.toLowerCase() === 'demo@roamcanvas.app'
                    ? 'AI generation is unavailable in the demo. Sign in with your own account to create a blueprint.'
                    : aiRemaining === 0
                      ? 'Your 5 daily generations are used. You can plan manually or return after 00:00 UTC.'
                      : `Generate a tailored itinerary, then customize it freely. ${aiRemaining === null || aiRemaining === undefined ? '5 AI generations per day.' : `${aiRemaining} of 5 left today.`}`}
                </p>
              </button>

              {/* Choice 2: Blank Self-Plan */}
              <div
                style={{
                  background: 'var(--bg-surface-elevated)',
                  border: '1px solid var(--border-medium)',
                  borderRadius: 'var(--radius-lg)',
                  padding: '1.75rem 1.25rem',
                  cursor: 'pointer',
                  textAlign: 'center',
                  transition: 'all 0.2s ease'
                }}
                onClick={() => handleConfirmStart('self')}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-3px)';
                  e.currentTarget.style.boxShadow = 'var(--shadow-md)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                <div style={{ fontSize: '2.2rem', marginBottom: '0.5rem' }}>🗺️</div>
                <h4 style={{ fontSize: '1.15rem', marginBottom: '0.4rem', color: 'var(--text-primary)' }}>
                  Self-Plan from Scratch
                </h4>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  Start with clean day buckets and handpick every place, hotel, and timing yourself.
                </p>
              </div>
            </div>

            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setShowAIOptionsPrompt(false)}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Custom Confirmation Modal for Deleting Trip */}
      {confirmDeleteTrip && (
        <ConfirmModal
          isOpen={!!confirmDeleteTrip}
          title="Delete Trip"
          message={
            <>
              Are you sure you want to delete <strong>"{confirmDeleteTrip.title}"</strong>? This will permanently remove all days, places, and memories for this trip.
            </>
          }
          confirmText="Delete Trip"
          variant="danger"
          onConfirm={() => onDeleteTrip(confirmDeleteTrip.id)}
          onClose={() => setConfirmDeleteTrip(null)}
        />
      )}

      {/* Share & Privacy Studio Modal */}
      {shareTripTarget && (
        <ShareModal
          isOpen={!!shareTripTarget}
          trip={shareTripTarget}
          shareType="itinerary"
          onClose={() => setShareTripTarget(null)}
          onUpdateTrip={(updated) => {
            setShareTripTarget(updated);
            if (onUpdateTrip) onUpdateTrip(updated);
          }}
        />
      )}
    </div>
  );
};
