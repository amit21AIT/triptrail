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
import { BookOpen, Edit3, ArrowLeft, CheckCircle2, Share2 } from 'lucide-react';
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

  const activeTrip = (tripId ? userTrips.find(t => t.id === tripId) : null) || currentTrip || userTrips[0];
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
        {/* Unified Top Toolbar containing All Trips, Status, 3D Preview/Studio Toggle, Edit Planner & Share */}
        <div className="no-print status-toggle-banner" style={{ width: '100%', maxWidth: '1420px', margin: '0 auto 2rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', flexWrap: 'wrap' }}>
            {/* All Trips button */}
            <button
              className="btn btn-sm btn-primary all-trips-btn"
              onClick={() => navigate('/')}
              title="Back to All Trips"
              aria-label="Back to All Trips"
            >
              <ArrowLeft size={16} />
              <span className="all-trips-btn-text">All Trips</span>
            </button>

            {/* Trip Status */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <span style={{ fontSize: '0.92rem', color: 'var(--text-secondary)' }}>
                Trip status: <strong style={{ color: activeTrip.status === 'completed' ? 'var(--accent-emerald)' : 'var(--text-primary)', textTransform: 'capitalize' }}>
                  {activeTrip.status}
                </strong>
              </span>

              {activeTrip.status === 'draft' && (
                <button
                  className="btn btn-sm btn-primary"
                  onClick={() => handleToggleTripStatus('completed')}
                  title="Mark this trip as completed"
                >
                  <CheckCircle2 size={14} />
                  <span>Mark as Complete 🎉</span>
                </button>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
            {/* 3D Animated Preview / Memories Studio Toggle */}
            <button
              className="btn btn-sm"
              onClick={() => setScrapbookPreview(!scrapbookPreview)}
              style={{
                background: scrapbookPreview
                  ? 'linear-gradient(135deg, #ff4b4b 0%, #ff7643 100%)'
                  : 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                color: scrapbookPreview ? '#ffffff' : '#0f172a',
                fontWeight: 800,
                border: 'none',
                boxShadow: scrapbookPreview
                  ? '0 4px 14px rgba(255, 75, 75, 0.35)'
                  : '0 4px 14px rgba(245, 158, 11, 0.35)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px'
              }}
              title={scrapbookPreview ? "Switch to Memories Upload & Editing Studio" : "View 3D Animated Physical Scrapbook"}
            >
              {scrapbookPreview ? (
                <>
                  <Edit3 size={15} />
                  <span>Memories Upload Studio</span>
                </>
              ) : (
                <>
                  <BookOpen size={15} />
                  <span>3D Scrapbook Preview ✨</span>
                </>
              )}
            </button>

            <button
              className="btn btn-secondary btn-sm"
              onClick={() => {
                if (activeTrip.status === 'completed') {
                  handleUpdateTrip({ ...activeTrip, status: 'draft', updatedAt: new Date().toISOString() });
                }
                navigate(`/plan/${activeTrip.id}`);
              }}
            >
              <Edit3 size={15} />
              <span>Edit Planner</span>
            </button>

            <button
              className="btn btn-primary btn-sm"
              onClick={() => setIsShareModalOpen(true)}
              title="Share Memories & Export PDF"
            >
              <Share2 size={15} />
              <span>Share</span>
            </button>
          </div>
        </div>

        {/* Render View (Scrapbook 3D or Memories Studio) */}
        {scrapbookPreview ? (
          <ScrapbookView
            trip={activeTrip}
            onOpenShareModal={() => setIsShareModalOpen(true)}
          />
        ) : (
          <TripMemoriesView
            trip={activeTrip}
            onUpdateTrip={handleUpdateTrip}
            hideHeaderToolbar={true}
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
            toast.info('You have been signed out.', 'Signed Out');
            navigate('/');
          }}
        />
      )}
    </div>
  );
};
