import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTrip } from '../context/TripContext';
import { useTheme } from '../context/ThemeContext';
import { Navbar } from '../components/Navbar';
import { PlannerWorkspace } from '../components/PlannerWorkspace';
import { UserProfileModal } from '../components/UserProfileModal';
import { TripLoadingState } from '../components/common/TripLoadingState';
import { getTrackedCountries } from '../services/travelTrackerStorage';
import type { Trip } from '../types/trip';

export const PlannerPage: React.FC = () => {
  const { tripId } = useParams<{ tripId: string }>();
  const navigate = useNavigate();
  const { currentUser, signOut, updateProfile } = useAuth();
  const { currentTrip, userTrips, isSyncingTrips, loadTripById, ensureTripLoaded, saveTrip } = useTrip();
  const { theme, toggleTheme } = useTheme();

  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  // Load trip by URL param on mount or param change, waiting for cloud sync if needed
  useEffect(() => {
    let cancelled = false;
    if (tripId) {
      if (!currentTrip || currentTrip.id !== tripId) {
        const loaded = loadTripById(tripId);
        if (!loaded && !isSyncingTrips) {
          void ensureTripLoaded(tripId).then(fetched => {
            if (cancelled || fetched) return;
            if (userTrips.length > 0) {
              navigate(`/plan/${userTrips[0].id}`, { replace: true });
            } else {
              navigate('/', { replace: true });
            }
          });
        }
      }
    } else if (currentTrip) {
      navigate(`/plan/${currentTrip.id}`, { replace: true });
    } else if (userTrips.length > 0) {
      navigate(`/plan/${userTrips[0].id}`, { replace: true });
    } else if (!isSyncingTrips) {
      navigate('/', { replace: true });
    }
    return () => { cancelled = true; };
  }, [tripId, currentTrip, isSyncingTrips, loadTripById, ensureTripLoaded, userTrips, navigate]);

  const activeTrip = tripId
    ? (userTrips.find(t => t.id === tripId) || (currentTrip?.id === tripId ? currentTrip : null))
    : currentTrip;
  const visitedCountriesCount = getTrackedCountries(currentUser?.id).filter(c => c.status === 'visited').length;

  const handleUpdateTrip = (updatedTrip: Trip) => {
    saveTrip(updatedTrip);
  };

  if (!activeTrip) {
    return <TripLoadingState message="Loading your trip planner..." />;
  }

  return (
    <div className="app-layout">
      <Navbar
        currentTrip={activeTrip}
        currentUser={currentUser}
        viewMode="planner"
        theme={theme}
        visitedCountriesCount={visitedCountriesCount}
        onToggleTheme={toggleTheme}
        onNavigateLanding={() => navigate('/')}
        onNavigateRoamMap={() => navigate('/myatlas')}
        onSwitchViewMode={(mode) => {
          if (mode === 'planner') navigate(`/plan/${activeTrip.id}`);
          else if (mode === 'itinerary') navigate(`/itinerary/${activeTrip.id}`);
          else if (mode === 'expenses') navigate(`/expenses/${activeTrip.id}`);
          else if (mode === 'memories') navigate(`/memories/${activeTrip.id}`);
        }}
        onOpenAuth={() => navigate('/auth')}
        onOpenProfile={() => setIsProfileModalOpen(true)}
      />

      <main className="main-content">
        <PlannerWorkspace
          trip={activeTrip}
          onUpdateTrip={handleUpdateTrip}
          onViewMemories={() => navigate(`/memories/${activeTrip.id}`)}
          onNavigateLanding={() => navigate('/')}
        />
      </main>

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
