import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import type { PartyType, AITripTemplate, DayPlan, Trip } from '../types/trip';
import type { DestinationSuggestion, PlaceSuggestion } from '../services/geocoding';
import { getCuratedDestination, getDestinationCenterCoordinates } from '../services/destinationsData';
import { generateAITripTemplates } from '../services/aiTemplates';
import { generateGeminiTripBlueprints } from '../services/geminiService';
import { useAuth } from '../context/AuthContext';
import { useTrip } from '../context/TripContext';
import { useTheme } from '../context/ThemeContext';
import { Navbar } from '../components/Navbar';
import { LandingScreen } from '../components/LandingScreen';
import { AITemplateModal } from '../components/AITemplateModal';
import { AIGenerationLoadingModal } from '../components/AIGenerationLoadingModal';
import { AIFailureModal } from '../components/AIFailureModal';
import { AIQuotaExceededModal } from '../components/AIQuotaExceededModal';
import { UserProfileModal } from '../components/UserProfileModal';
import { useToast } from '../components/Toast';
import { getTrackedCountries } from '../services/travelTrackerStorage';
import { createSampleMasterpieceTrip } from '../services/sampleTripData';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { currentUser, signOut, updateProfile } = useAuth();
  const { userTrips, saveTrip, deleteTrip, setCurrentTrip, refreshTrips } = useTrip();
  const { theme, toggleTheme } = useTheme();
  const toast = useToast();

  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  const [isAITemplateOpen, setIsAITemplateOpen] = useState(false);
  const [isAIFailureOpen, setIsAIFailureOpen] = useState(false);
  const [isAIQuotaExceededOpen, setIsAIQuotaExceededOpen] = useState(false);
  const [aiFailureError, setAiFailureError] = useState<string>('');
  const [aiTemplates, setAiTemplates] = useState<AITripTemplate[]>([]);
  const isGenerationCanceledRef = useRef(false);

  // Refresh saved trips on landing page mount so any newly created/edited trips are immediately shown
  React.useEffect(() => {
    refreshTrips();
  }, [refreshTrips]);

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
    endDate?: string
  ) => {
    const curated = getCuratedDestination(destination);
    const coverImage = selectedPlace?.photoUrl || (curated
      ? curated.coverImage
      : 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=1600&q=80');

    const centerCoordinates: [number, number] = selectedPlace?.coordinates || (curated ? curated.center : getDestinationCenterCoordinates(destination));
    const country = selectedPlace?.country || (curated ? curated.country : '');

    const days: DayPlan[] = [];
    for (let i = 1; i <= daysCount; i++) {
      days.push({
        dayNumber: i,
        title: `Day ${i} Exploration`,
        theme: i === 1 ? 'Arrival & Neighborhood Walk' : 'Handpicked Discoveries',
        activities: []
      });
    }

    const newTrip: Trip = {
      id: `trip_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      userId: currentUser?.id,
      title: `${destination} Getaway`,
      destination,
      country,
      coverImage,
      daysCount,
      partyType,
      vibes,
      budget: undefined,
      specialInstructions,
      startDate: startDate || new Date().toISOString().split('T')[0],
      endDate: endDate || undefined,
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
      isGenerationCanceledRef.current = false;
      setPendingTripParams({ destination, daysCount, partyType, vibes, budget, selectedPlace, specialInstructions, startDate, endDate });
      setIsGeneratingAI(true);
      try {
        const currency = currentUser?.preferredCurrency || 'INR';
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
        setIsGeneratingAI(false);
        setIsAITemplateOpen(true);
      } catch (err: any) {
        if (isGenerationCanceledRef.current) return;
        setIsGeneratingAI(false);
        if (err?.isQuotaExceeded || err?.message?.toLowerCase().includes('credits expired')) {
          setIsAIQuotaExceededOpen(true);
        } else {
          console.warn('AI generation error, opening failure dialog:', err);
          setAiFailureError(err?.message || String(err));
          setIsAIFailureOpen(true);
        }
      }
    } else {
      const newTrip = createBlankTrip(destination, daysCount, partyType, vibes, selectedPlace, specialInstructions, startDate, endDate);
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

    // First check place coordinates, then template centerCoordinates, then find first valid activity coordinates, then fallback
    const firstActCoord = template.days
      .flatMap(d => d.activities)
      .find(a => a.coordinates && (a.coordinates[0] !== 0 || a.coordinates[1] !== 0))?.coordinates;

    const centerCoordinates: [number, number] = pendingTripParams.selectedPlace?.coordinates
      || template.centerCoordinates
      || firstActCoord
      || (curated ? curated.center : getDestinationCenterCoordinates(pendingTripParams.destination));

    const country = pendingTripParams.selectedPlace?.country || (curated ? curated.country : '');

    const newTrip: Trip = {
      id: `trip_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      userId: currentUser?.id,
      title: template.title,
      destination: pendingTripParams.destination,
      country,
      coverImage,
      daysCount: pendingTripParams.daysCount,
      partyType: pendingTripParams.partyType,
      vibes: pendingTripParams.vibes,
      budget: undefined,
      specialInstructions: pendingTripParams.specialInstructions,
      startDate: pendingTripParams.startDate || template.startDate || new Date().toISOString().split('T')[0],
      endDate: pendingTripParams.endDate || template.endDate || undefined,
      status: 'draft',
      centerCoordinates,
      days: template.days,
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

  const handleLaunchSampleTrip = () => {
    const sampleTrip = createSampleMasterpieceTrip(currentUser?.id);
    saveTrip(sampleTrip);
    toast.success('Loaded Rome Ancient Wonders Masterpiece Canvas! Explore all features.', 'Sample Trip Loaded');
    navigate(`/plan/${sampleTrip.id}`);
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
        savedTrips={userTrips}
        onStartNewTrip={handleStartNewTrip}
        onOpenTrip={handleOpenTrip}
        onDeleteTrip={(id) => {
          deleteTrip(id);
          toast.info('Trip removed from your collections.', 'Trip Deleted');
        }}
        onUpdateTrip={(updated) => saveTrip(updated)}
        onOpenRoamMap={() => navigate('/myatlas')}
        onLaunchSampleTrip={handleLaunchSampleTrip}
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

      {/* AI Failure Modal (Retry, Curated Blueprints, or Blank Canvas) */}
      {isAIFailureOpen && pendingTripParams && (
        <AIFailureModal
          isOpen={isAIFailureOpen}
          destination={pendingTripParams.destination}
          daysCount={pendingTripParams.daysCount}
          partyType={pendingTripParams.partyType}
          budget={pendingTripParams.budget || 75000}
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
          onUseCurated={() => {
            setIsAIFailureOpen(false);
            if (pendingTripParams) {
              const fallback = generateAITripTemplates(
                pendingTripParams.destination,
                pendingTripParams.daysCount,
                pendingTripParams.partyType,
                pendingTripParams.vibes,
                pendingTripParams.budget || 75000,
                pendingTripParams.specialInstructions,
                pendingTripParams.startDate,
                pendingTripParams.endDate,
                pendingTripParams.selectedPlace?.coordinates,
                currentUser?.preferredCurrency || 'INR'
              );
              setAiTemplates(fallback);
              setIsAITemplateOpen(true);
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
                pendingTripParams.endDate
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

      {/* AI Quota Exceeded Modal (5 / 5 limit reached) */}
      {isAIQuotaExceededOpen && pendingTripParams && (
        <AIQuotaExceededModal
          isOpen={isAIQuotaExceededOpen}
          destination={pendingTripParams.destination}
          onClose={() => {
            setIsAIQuotaExceededOpen(false);
            setPendingTripParams(null);
          }}
          onUseCurated={() => {
            setIsAIQuotaExceededOpen(false);
            if (pendingTripParams) {
              const fallback = generateAITripTemplates(
                pendingTripParams.destination,
                pendingTripParams.daysCount,
                pendingTripParams.partyType,
                pendingTripParams.vibes,
                pendingTripParams.budget || 75000,
                pendingTripParams.specialInstructions,
                pendingTripParams.startDate,
                pendingTripParams.endDate,
                pendingTripParams.selectedPlace?.coordinates,
                currentUser?.preferredCurrency || 'INR'
              );
              setAiTemplates(fallback);
              setIsAITemplateOpen(true);
            }
          }}
          onSelfPlan={() => {
            setIsAIQuotaExceededOpen(false);
            if (pendingTripParams) {
              const blank = createBlankTrip(
                pendingTripParams.destination,
                pendingTripParams.daysCount,
                pendingTripParams.partyType,
                pendingTripParams.vibes,
                pendingTripParams.selectedPlace,
                pendingTripParams.specialInstructions,
                pendingTripParams.startDate,
                pendingTripParams.endDate
              );
              setPendingTripParams(null);
              toast.success(`Created your ${pendingTripParams.destination} trip canvas!`, 'Trip Ready');
              navigate(`/plan/${blank.id}`);
            }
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
                pendingTripParams.endDate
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
          onUpdateUser={(updated) => {
            updateProfile(updated);
            toast.success('Your profile settings have been updated.', 'Profile Saved');
          }}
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
