import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTrip } from '../context/TripContext';
import { useTheme } from '../context/ThemeContext';
import { Navbar } from '../components/Navbar';
import { TripMemoriesView } from '../components/TripMemoriesView';
import { ScrapbookView } from '../components/ScrapbookView';
import { ShareModal } from '../components/ShareModal';
import { UserProfileModal } from '../components/UserProfileModal';
import { useToast } from '../components/Toast';
import { getTrackedCountries } from '../services/travelTrackerStorage';
import { BookOpen, Edit3 } from 'lucide-react';
import type { Trip } from '../types/trip';

export const MemoriesPage: React.FC = () => {
  const { tripId } = useParams<{ tripId: string }>();
  const navigate = useNavigate();
  const { currentUser, signOut, updateProfile } = useAuth();
  const { currentTrip, userTrips, loadTripById, saveTrip } = useTrip();
  const { theme, toggleTheme } = useTheme();
  const toast = useToast();

  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [scrapbookPreview, setScrapbookPreview] = useState(false);

  useEffect(() => {
    if (tripId) {
      if (!currentTrip || currentTrip.id !== tripId) {
        const loaded = loadTripById(tripId);
        if (!loaded && userTrips.length > 0 && !userTrips.some(t => t.id === tripId)) {
          navigate(`/memories/${userTrips[0].id}`, { replace: true });
        } else if (!loaded && userTrips.length === 0) {
          navigate('/', { replace: true });
        }
      }
    } else if (currentTrip) {
      navigate(`/memories/${currentTrip.id}`, { replace: true });
    } else if (userTrips.length > 0) {
      navigate(`/memories/${userTrips[0].id}`, { replace: true });
    } else {
      navigate('/', { replace: true });
    }
  }, [tripId, currentTrip, loadTripById, userTrips, navigate]);

  const activeTrip = tripId
    ? (userTrips.find(t => t.id === tripId) || (currentTrip?.id === tripId ? currentTrip : null))
    : currentTrip;
  const visitedCountriesCount = getTrackedCountries(currentUser?.id).filter(c => c.status === 'visited').length;

  const handleUpdateTrip = (updatedTrip: Trip) => {
    saveTrip(updatedTrip);
  };

  const handleToggleTripStatus = (newStatus: 'draft' | 'completed' = 'completed') => {
    if (!activeTrip) return;
    const updated: Trip = { ...activeTrip, status: newStatus, updatedAt: new Date().toISOString() };
    saveTrip(updated);
    toast.success(`Trip marked as ${newStatus.toUpperCase()}! 🎉`, 'Status Updated');
  };

  const handlePrint = () => {
    window.print();
  };

  if (!activeTrip) return null;

  return (
    <div className="app-layout">
      <Navbar
        currentTrip={activeTrip}
        currentUser={currentUser}
        viewMode="memories"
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

      <main className="main-content" style={{ paddingTop: '2rem' }}>
        {/* Scrapbook Mode Switcher (Studio Editor vs 3D Animated Physical Preview) */}
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '2.25rem' }}>
          <div style={{
            display: 'inline-flex',
            background: 'rgba(15, 23, 42, 0.85)',
            padding: '5px',
            borderRadius: '9999px',
            border: '1px solid rgba(255, 255, 255, 0.14)',
            gap: '6px',
            boxShadow: '0 10px 28px rgba(0, 0, 0, 0.45)',
            backdropFilter: 'blur(16px)',
            WebkitBackdropFilter: 'blur(16px)'
          }}>
            <button
              type="button"
              onClick={() => setScrapbookPreview(false)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                borderRadius: '9999px',
                padding: '8px 20px',
                fontSize: '0.88rem',
                fontWeight: !scrapbookPreview ? 800 : 600,
                border: 'none',
                cursor: 'pointer',
                transition: 'all 0.25s ease',
                background: !scrapbookPreview ? 'linear-gradient(135deg, #ff4b4b 0%, #ff7643 100%)' : 'transparent',
                color: !scrapbookPreview ? '#ffffff' : '#94a3b8',
                boxShadow: !scrapbookPreview ? '0 4px 14px rgba(255, 75, 75, 0.35)' : 'none'
              }}
            >
              <Edit3 size={15} />
              <span>Scrapbook Studio (Upload & Edit)</span>
            </button>
            <button
              type="button"
              onClick={() => setScrapbookPreview(true)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                borderRadius: '9999px',
                padding: '8px 20px',
                fontSize: '0.88rem',
                fontWeight: scrapbookPreview ? 800 : 600,
                border: 'none',
                cursor: 'pointer',
                transition: 'all 0.25s ease',
                background: scrapbookPreview ? 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)' : 'transparent',
                color: scrapbookPreview ? '#0f172a' : '#94a3b8',
                boxShadow: scrapbookPreview ? '0 4px 14px rgba(245, 158, 11, 0.35)' : 'none'
              }}
            >
              <BookOpen size={15} />
              <span>3D Animated Scrapbook Preview ✨</span>
            </button>
          </div>
        </div>

        {scrapbookPreview ? (
          <ScrapbookView
            trip={activeTrip}
            onOpenShareModal={() => setIsShareModalOpen(true)}
            onPrint={handlePrint}
          />
        ) : (
          <TripMemoriesView
            trip={activeTrip}
            onUpdateTrip={handleUpdateTrip}
            onNavigatePlanner={() => {
              if (activeTrip.status === 'completed') {
                handleUpdateTrip({ ...activeTrip, status: 'draft', updatedAt: new Date().toISOString() });
              }
              navigate(`/plan/${activeTrip.id}`);
            }}
            onNavigateLanding={() => navigate('/')}
            onToggleTripStatus={handleToggleTripStatus}
            onPrintMemories={handlePrint}
            onOpenShareModal={() => setIsShareModalOpen(true)}
          />
        )}
      </main>

      {isShareModalOpen && activeTrip && (
        <ShareModal
          isOpen={isShareModalOpen}
          trip={activeTrip}
          shareType="memories"
          onClose={() => setIsShareModalOpen(false)}
          onUpdateTrip={handleUpdateTrip}
          onExportPDF={handlePrint}
        />
      )}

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
