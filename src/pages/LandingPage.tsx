import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { getDayDateString, normalizeCurrencyCode } from '../types/trip';
import type { PartyType, AITripTemplate, DayPlan, Trip } from '../types/trip';
import type { DestinationSuggestion, PlaceSuggestion } from '../services/geocoding';
import { getCuratedDestination, getDestinationCenterCoordinates } from '../services/destinationsData';
import { generateGeminiTripBlueprints } from '../services/geminiService';
import { useAuth } from '../context/AuthContext';
import { useTrip } from '../context/TripContext';
import { useTheme } from '../context/ThemeContext';
import { Navbar } from '../components/Navbar';
import { LandingScreen } from '../components/LandingScreen';
import { AITemplateModal } from '../components/AITemplateModal';
import { AIGenerationLoadingModal } from '../components/AIGenerationLoadingModal';
import { AIFailureModal } from '../components/AIFailureModal';
import { UserProfileModal } from '../components/UserProfileModal';
import { useToast } from '../components/Toast';
import { getTrackedCountries } from '../services/travelTrackerStorage';
import { api } from '../services/apiClient';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { currentUser, session, signOut, updateProfile } = useAuth();
  const { userTrips, saveTrip, deleteTrip, setCurrentTrip, refreshTrips } = useTrip();
  const { theme, toggleTheme } = useTheme();
  const toast = useToast();

  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  const [isAITemplateOpen, setIsAITemplateOpen] = useState(false);
  const [isAIFailureOpen, setIsAIFailureOpen] = useState(false);
  const [aiFailureError, setAiFailureError] = useState<string>('');
  const [aiTemplates, setAiTemplates] = useState<AITripTemplate[]>([]);
  const [aiRemaining, setAiRemaining] = useState<number | null>(null);
  const isGenerationCanceledRef = useRef(false);

  // Refresh saved trips on landing page mount so any newly created/edited trips are immediately shown
  React.useEffect(() => {
    refreshTrips();
  }, [refreshTrips]);

  React.useEffect(() => {
    if (!currentUser || currentUser.email.toLowerCase() === 'demo@roamcanvas.app') return;
    let active = true;
    api.getAIQuota().then(result => {
      if (active && result.success && result.data?.quota) setAiRemaining(result.data.quota.remaining);
    });
    return () => { active = false; };
  }, [currentUser]);

  const [pendingTripParams, setPendingTripParams] = useState<{
    destination: string;
    daysCount: number;
    partyType: PartyType;
    vibes: string[];
    budget?: number;
    selectedPlace?: DestinationSuggestion | PlaceSuggestion;
    specialInstructions?: string;
    startDate?: string;
    endDate?: string;
  } | null>(null);

  const handleCancelAIGeneration = () => {
    isGenerationCanceledRef.current = true;
    setIsGeneratingAI(false);
    setPendingTripParams(null);
    toast.info('AI trip generation canceled.');
  };

  // Visited countries count for navbar badge
  const visitedCountriesCount = getTrackedCountries(currentUser?.id).filter(c => c.status === 'visited').length;

  const createBlankTrip = (
    destination: string,
    daysCount: number,
    partyType: PartyType,
    vibes: string[],
    selectedPlace?: DestinationSuggestion | PlaceSuggestion,
    specialInstructions?: string,
    startDate?: string,
    endDate?: string,
    budget?: number
  ) => {
    const curated = getCuratedDestination(destination);
    const coverImage = selectedPlace?.photoUrl || (curated
      ? curated.coverImage
      : 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=1600&q=80');

    const centerCoordinates: [number, number] = selectedPlace?.coordinates || (curated ? curated.center : getDestinationCenterCoordinates(destination));
    const country = selectedPlace?.country || (curated ? curated.country : '');
    const effectiveStartDate = startDate || new Date().toISOString().split('T')[0];

    const days: DayPlan[] = [];
    for (let i = 1; i <= daysCount; i++) {
      days.push({
        dayNumber: i,
        date: getDayDateString(effectiveStartDate, i - 1),
        title: `Day ${i} Exploration`,
        theme: i === 1 ? 'Arrival & Neighborhood Walk' : 'Handpicked Discoveries',
        activities: []
      });
    }

    const newTrip: Trip = {
      id: `trip_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`,
      userId: currentUser?.id,
      title: `${destination} Getaway`,
      destination,
      country,
      coverImage,
      daysCount,
      partyType,
      vibes,
      budget: budget && budget > 0 ? budget : undefined,
      specialInstructions,
      startDate: effectiveStartDate,
      endDate: endDate || getDayDateString(effectiveStartDate, Math.max(0, daysCount - 1)),
      status: 'draft',
      centerCoordinates,
      days,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    saveTrip(newTrip);
    setCurrentTrip(newTrip);
    return newTrip;
  };

  const handleStartNewTrip = async (
    destination: string,
    daysCount: number,
    partyType: PartyType,
    vibes: string[],
    mode: 'self' | 'ai',
    selectedPlace?: DestinationSuggestion | PlaceSuggestion,
    budget: number = 75000,
    specialInstructions?: string,
    startDate?: string,
    endDate?: string
  ) => {
    if (mode === 'ai') {
      if (currentUser?.email.toLowerCase() === 'demo@roamcanvas.app') {
        toast.info('Sign in with your own account to create AI trip blueprints.');
        signOut();
        navigate('/auth', { state: { from: { pathname: '/' } } });
        return;
      }
      if (!session?.token || session.token.split('.').length !== 3) {
        toast.info('Please sign in again to use secure AI trip generation.');
        signOut();
        navigate('/auth', { state: { from: { pathname: '/' } } });
        return;
      }
      if (aiRemaining === 0) {
        toast.info('Your 5 AI generations for today are used. Please try again after 00:00 UTC.');
        return;
      }
      isGenerationCanceledRef.current = false;
      setPendingTripParams({ destination, daysCount, partyType, vibes, budget, selectedPlace, specialInstructions, startDate, endDate });
      setIsGeneratingAI(true);
      try {
        const currency = normalizeCurrencyCode(currentUser?.preferredCurrency || 'INR');
        const generated = await generateGeminiTripBlueprints(
          destination,
          daysCount,
          partyType,
          vibes,
          budget,
          specialInstructions,
          startDate,
          endDate,
          selectedPlace?.coordinates,
          currency
        );
        if (isGenerationCanceledRef.current) return;
        setAiTemplates(generated);
        setAiRemaining(previous => previous === null ? null : Math.max(0, previous - 1));
        setIsGeneratingAI(false);
        setIsAITemplateOpen(true);
      } catch (err: any) {
        api.getAIQuota().then(result => {
          if (result.success && result.data?.quota) setAiRemaining(result.data.quota.remaining);
        });
        if (isGenerationCanceledRef.current) return;
        setIsGeneratingAI(false);
        console.warn('AI generation error, opening failure dialog:', err);
        setAiFailureError(err?.message || String(err));
        setIsAIFailureOpen(true);
      }
    } else {
      const newTrip = createBlankTrip(destination, daysCount, partyType, vibes, selectedPlace, specialInstructions, startDate, endDate, budget);
      toast.success(`Created your ${destination} trip canvas!`, 'Trip Ready');
      navigate(`/plan/${newTrip.id}`);
    }
  };

  const handleSelectAITemplate = (template: AITripTemplate) => {
    if (!pendingTripParams) return;

    const curated = getCuratedDestination(pendingTripParams.destination);
    const coverImage = pendingTripParams.selectedPlace?.photoUrl || (curated
      ? curated.coverImage
      : 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=1600&q=80');

    const firstActCoord = template.days
      .flatMap(d => d.activities)
      .find(a => a.coordinates && (a.coordinates[0] !== 0 || a.coordinates[1] !== 0))?.coordinates;

    const centerCoordinates: [number, number] = pendingTripParams.selectedPlace?.coordinates
      || template.centerCoordinates
      || firstActCoord
      || (curated ? curated.center : getDestinationCenterCoordinates(pendingTripParams.destination));

    const country = pendingTripParams.selectedPlace?.country || (curated ? curated.country : '');
    const effectiveStartDate = pendingTripParams.startDate || template.startDate || new Date().toISOString().split('T')[0];
    const effectiveDaysCount = template.days.length || pendingTripParams.daysCount;
    const daysWithDates = template.days.map((d, idx) => ({
      ...d,
      date: d.date || getDayDateString(effectiveStartDate, idx)
    }));

    const newTrip: Trip = {
      id: `trip_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`,
      userId: currentUser?.id,
      title: template.title,
      destination: pendingTripParams.destination,
      country,
      coverImage,
      daysCount: effectiveDaysCount,
      partyType: pendingTripParams.partyType,
      vibes: pendingTripParams.vibes,
      budget: template.budget ?? pendingTripParams.budget,
      specialInstructions: pendingTripParams.specialInstructions,
      startDate: effectiveStartDate,
      endDate: pendingTripParams.endDate || template.endDate || getDayDateString(effectiveStartDate, Math.max(0, effectiveDaysCount - 1)),
      status: 'draft',
      centerCoordinates,
      days: daysWithDates,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    saveTrip(newTrip);
    setCurrentTrip(newTrip);
    setIsAITemplateOpen(false);
    setPendingTripParams(null);
    toast.success(`Generated ${template.title}!`, 'AI Magic ✨');
    navigate(`/plan/${newTrip.id}`);
  };

  const handleOpenTrip = (trip: Trip, mode: 'planner' | 'itinerary' | 'expenses' | 'memories') => {
    if (mode === 'planner') navigate(`/plan/${trip.id}`);
    else if (mode === 'itinerary') navigate(`/itinerary/${trip.id}`);
    else if (mode === 'expenses') navigate(`/expenses/${trip.id}`);
    else if (mode === 'memories') navigate(`/memories/${trip.id}`);
  };

  const handleDuplicateTrip = (trip: Trip) => {
    const newId = `trip_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    const duplicated: Trip = {
      ...trip,
      id: newId,
      title: `${trip.title} (Copy)`,
      status: 'draft',
      isItineraryPublic: false,
      isMemoriesPublic: false,
      publishToCommunity: false,
      shareSlug: undefined,
      memoriesShareSlug: undefined,
      shareCode: undefined,
      days: trip.days.map((d, dIdx) => ({
        ...d,
        activities: (d.activities || []).map((a, aIdx) => ({
          ...a,
          id: `act_${Date.now()}_${dIdx}_${aIdx}_${Math.random().toString(36).slice(2, 6)}`,
          booking: undefined,
          bookings: []
        }))
      })),
      expenses: [],
      memories: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    saveTrip(duplicated);
    toast.success(`Duplicated "${trip.title}" into your workspace!`, 'Trip Duplicated');
  };

  return (
    <div className="app-layout">
      <Navbar
        currentTrip={null}
        currentUser={currentUser}
        viewMode="landing"
        theme={theme}
        visitedCountriesCount={visitedCountriesCount}
        onToggleTheme={toggleTheme}
        onNavigateLanding={() => navigate('/')}
        onNavigateRoamMap={() => navigate('/myatlas')}
        onSwitchViewMode={(mode) => {
          if (userTrips.length > 0) {
            handleOpenTrip(userTrips[0], mode);
          }
        }}
        onOpenAuth={() => navigate('/auth')}
        onOpenProfile={() => setIsProfileModalOpen(true)}
      />

      {/* Main Landing Screen */}
      <LandingScreen
        aiRemaining={aiRemaining}
        savedTrips={userTrips}
        onStartNewTrip={handleStartNewTrip}
        onOpenTrip={handleOpenTrip}
        onDeleteTrip={(id) => {
          deleteTrip(id);
          toast.info('Trip removed from your collections.', 'Trip Deleted');
        }}
        onUpdateTrip={(updated) => saveTrip(updated)}
        onDuplicateTrip={handleDuplicateTrip}
        onOpenRoamMap={() => navigate('/myatlas')}
      />

      {/* AI Generation Loading Modal (Animated Concentric Orbit Rings) */}
      {isGeneratingAI && pendingTripParams && (
        <AIGenerationLoadingModal
          isOpen={isGeneratingAI}
          destination={pendingTripParams.destination}
          daysCount={pendingTripParams.daysCount}
          partyType={pendingTripParams.partyType}
          budget={pendingTripParams.budget}
          currency={currentUser?.preferredCurrency || 'INR'}
          specialInstructions={pendingTripParams.specialInstructions}
          onCancel={handleCancelAIGeneration}
        />
      )}

      {/* AI Failure Modal (Retry AI Generation or Blank Canvas) */}
      {isAIFailureOpen && pendingTripParams && (
        <AIFailureModal
          isOpen={isAIFailureOpen}
          destination={pendingTripParams.destination}
          daysCount={pendingTripParams.daysCount}
          partyType={pendingTripParams.partyType}
          budget={pendingTripParams.budget || 75000}
          currency={normalizeCurrencyCode(currentUser?.preferredCurrency || 'INR')}
          errorMessage={aiFailureError}
          onRetry={() => {
            setIsAIFailureOpen(false);
            if (pendingTripParams) {
              handleStartNewTrip(
                pendingTripParams.destination,
                pendingTripParams.daysCount,
                pendingTripParams.partyType,
                pendingTripParams.vibes,
                'ai',
                pendingTripParams.selectedPlace,
                pendingTripParams.budget || 75000,
                pendingTripParams.specialInstructions,
                pendingTripParams.startDate,
                pendingTripParams.endDate
              );
            }
          }}
          onBlankCanvas={() => {
            setIsAIFailureOpen(false);
            if (pendingTripParams) {
              const blank = createBlankTrip(
                pendingTripParams.destination,
                pendingTripParams.daysCount,
                pendingTripParams.partyType,
                pendingTripParams.vibes,
                pendingTripParams.selectedPlace,
                pendingTripParams.specialInstructions,
                pendingTripParams.startDate,
                pendingTripParams.endDate,
                pendingTripParams.budget
              );
              setPendingTripParams(null);
              toast.success(`Created your ${pendingTripParams.destination} trip canvas!`, 'Trip Ready');
              navigate(`/plan/${blank.id}`);
            }
          }}
          onClose={() => {
            setIsAIFailureOpen(false);
            setPendingTripParams(null);
          }}
        />
      )}

      {/* AI Template Selection Modal */}
      {isAITemplateOpen && pendingTripParams && (
        <AITemplateModal
          isOpen={isAITemplateOpen}
          destination={pendingTripParams.destination}
          targetBudget={pendingTripParams.budget || 75000}
          templates={aiTemplates}
          onSelectTemplate={handleSelectAITemplate}
          onSelfPlan={() => {
            setIsAITemplateOpen(false);
            if (pendingTripParams) {
              const blank = createBlankTrip(
                pendingTripParams.destination,
                pendingTripParams.daysCount,
                pendingTripParams.partyType,
                pendingTripParams.vibes,
                pendingTripParams.selectedPlace,
                pendingTripParams.specialInstructions,
                pendingTripParams.startDate,
                pendingTripParams.endDate,
                pendingTripParams.budget
              );
              setPendingTripParams(null);
              navigate(`/plan/${blank.id}`);
            }
          }}
          onClose={() => {
            setIsAITemplateOpen(false);
            setPendingTripParams(null);
          }}
        />
      )}

      {/* User Profile Modal */}
      {isProfileModalOpen && currentUser && (
        <UserProfileModal
          isOpen={isProfileModalOpen}
          user={currentUser}
          trips={userTrips}
          onClose={() => setIsProfileModalOpen(false)}
          onUpdateUser={updateProfile}
          onSignOut={() => {
            signOut();
            setIsProfileModalOpen(false);
            navigate('/auth');
          }}
        />
      )}
    </div>
  );
};
