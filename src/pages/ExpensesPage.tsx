import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTrip } from '../context/TripContext';
import { useTheme } from '../context/ThemeContext';
import { Navbar } from '../components/Navbar';
import { TripExpensesView } from '../components/TripExpensesView';
import { UserProfileModal } from '../components/UserProfileModal';
import { useToast } from '../components/Toast';
import { getTrackedCountries } from '../services/travelTrackerStorage';
import type { Trip } from '../types/trip';

export const ExpensesPage: React.FC = () => {
  const { tripId } = useParams<{ tripId: string }>();
  const navigate = useNavigate();
  const { currentUser, signOut, updateProfile } = useAuth();
  const { currentTrip, userTrips, isSyncingTrips, loadTripById, ensureTripLoaded, saveTrip } = useTrip();
  const { theme, toggleTheme } = useTheme();
  const toast = useToast();

  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (tripId) {
      if (!currentTrip || currentTrip.id !== tripId) {
        const loaded = loadTripById(tripId);
        if (!loaded && !isSyncingTrips) {
          void ensureTripLoaded(tripId).then(fetched => {
            if (cancelled || fetched) return;
            if (userTrips.length > 0) {
              navigate(`/expenses/${userTrips[0].id}`, { replace: true });
            } else {
              navigate('/', { replace: true });
            }
          });
        }
      }
    } else if (currentTrip) {
      navigate(`/expenses/${currentTrip.id}`, { replace: true });
    } else if (userTrips.length > 0) {
      navigate(`/expenses/${userTrips[0].id}`, { replace: true });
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

  if (!activeTrip) return null;

  return (
    <div className="app-layout">
      <Navbar
        currentTrip={activeTrip}
        currentUser={currentUser}
        viewMode="expenses"
        theme={theme}
        visitedCountriesCount={visitedCountriesCount}
        onToggleTheme={toggleTheme}
        onNavigateLanding={() => navigate('/')}
        onNavigateRoamMap={() => navigate('/myatlas')}
        onSwitchViewMode={(mode) => {
          if (mode === 'planner') {
            if (activeTrip.status === 'completed') {
              handleUpdateTrip({ ...activeTrip, status: 'draft', updatedAt: new Date().toISOString() });
            }
            navigate(`/plan/${activeTrip.id}`);
          }
          else if (mode === 'itinerary') navigate(`/itinerary/${activeTrip.id}`);
          else if (mode === 'expenses') navigate(`/expenses/${activeTrip.id}`);
          else if (mode === 'memories') navigate(`/memories/${activeTrip.id}`);
        }}
        onOpenAuth={() => navigate('/auth')}
        onOpenProfile={() => setIsProfileModalOpen(true)}
      />

      <main className="main-content">
        <TripExpensesView
          trip={activeTrip}
          onUpdateTrip={handleUpdateTrip}
          onNavigateLanding={() => navigate('/')}
          onToggleTripStatus={(status) => {
            const updated = { ...activeTrip, status, updatedAt: new Date().toISOString() };
            handleUpdateTrip(updated);
            if (status === 'completed') toast.success('🎉 Marked as complete!');
          }}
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
