import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { Navbar } from '../components/Navbar';
import { ScrapbookView } from '../components/ScrapbookView';
import { ShareCreatorBanner } from '../components/common/ShareCreatorBanner';
import { ShareModal } from '../components/ShareModal';
import { UserProfileModal } from '../components/UserProfileModal';
import { cloneTripToWorkspace, findTripForSharing, fetchTripForSharing, canViewMemories } from '../services/shareService';
import { useToast } from '../components/Toast';
import { useTrip } from '../context/TripContext';
import { getTrackedCountries } from '../services/travelTrackerStorage';
import { Lock, Compass, ArrowLeft, Globe, Loader2 } from 'lucide-react';
import type { Trip } from '../types/trip';

export const SharedMemoriesPage: React.FC = () => {
  const { tripId } = useParams<{ tripId: string }>();
  const navigate = useNavigate();
  const { currentUser, signOut, updateProfile } = useAuth();
  const { saveTrip, userTrips } = useTrip();
  const { theme, toggleTheme } = useTheme();

  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const [activeTrip, setActiveTrip] = useState<Trip | null>(() => {
    return findTripForSharing(tripId || '', currentUser?.id);
  });

  useEffect(() => {
    let isMounted = true;
    if (!tripId) {
      setIsLoading(false);
      return;
    }

    fetchTripForSharing(tripId, currentUser?.id).then((found) => {
      if (isMounted) {
        if (found) {
          setActiveTrip(found);
        }
        setIsLoading(false);
      }
    });

    return () => {
      isMounted = false;
    };
  }, [tripId, currentUser?.id]);

  const visitedCountriesCount = getTrackedCountries(currentUser?.id).filter(c => c.status === 'visited').length;

  if (isLoading) {
    return (
      <div className="app-layout">
        <Navbar
          currentTrip={null}
          currentUser={currentUser}
          viewMode="memories"
          theme={theme}
          visitedCountriesCount={visitedCountriesCount}
          onToggleTheme={toggleTheme}
          onNavigateLanding={() => navigate('/')}
          onNavigateRoamMap={() => navigate('/myatlas')}
          onSwitchViewMode={() => navigate('/')}
          onOpenAuth={() => navigate('/auth')}
          onOpenProfile={() => setIsProfileModalOpen(true)}
        />
        <main className="main-content" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '70vh', gap: '1rem' }}>
          <Loader2 className="animate-spin" size={36} color="var(--accent-sunset)" />
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', fontWeight: 600 }}>
            Loading Trip Memories...
          </p>
        </main>
      </div>
    );
  }

  if (!activeTrip) {
    return (
      <div className="app-layout">
        <Navbar
          currentTrip={null}
          currentUser={currentUser}
          viewMode="memories"
          theme={theme}
          visitedCountriesCount={visitedCountriesCount}
          onToggleTheme={toggleTheme}
          onNavigateLanding={() => navigate('/')}
          onNavigateRoamMap={() => navigate('/myatlas')}
          onSwitchViewMode={() => navigate('/')}
          onOpenAuth={() => navigate('/auth')}
          onOpenProfile={() => setIsProfileModalOpen(true)}
        />
        <main className="main-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '70vh' }}>
          <div className="share-private-lock-card">
            <div className="lock-icon-circle">
              <Compass size={36} color="var(--accent-sunset)" />
            </div>
            <h2>Trip Memories Not Found</h2>
            <p>
              We couldn't locate this trip in the TripTrail community records. It may have been deleted or the link might be incorrect.
            </p>
            <button className="btn btn-primary" onClick={() => navigate('/')}>
              <ArrowLeft size={16} />
              <span>Back to Trip Studio</span>
            </button>
          </div>
        </main>
      </div>
    );
  }

  const isAllowed = canViewMemories(activeTrip, currentUser?.id);

  if (!isAllowed) {
    return (
      <div className="app-layout">
        <Navbar
          currentTrip={null}
          currentUser={currentUser}
          viewMode="memories"
          theme={theme}
          visitedCountriesCount={visitedCountriesCount}
          onToggleTheme={toggleTheme}
          onNavigateLanding={() => navigate('/')}
          onNavigateRoamMap={() => navigate('/myatlas')}
          onSwitchViewMode={() => navigate('/')}
          onOpenAuth={() => navigate('/auth')}
          onOpenProfile={() => setIsProfileModalOpen(true)}
        />
        <main className="main-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '70vh' }}>
          <div className="share-private-lock-card">
            <div className="lock-icon-circle">
              <Lock size={36} color="var(--accent-sunset)" />
            </div>
            <h2>These Memories are Private</h2>
            <p>
              <strong>{activeTrip.creatorName || 'The creator'}</strong> has marked their photo memories for <strong>{activeTrip.destination}</strong> as private.
            </p>
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
              <button className="btn btn-primary" onClick={() => navigate('/')}>
                <Globe size={16} />
                <span>Explore Community Trips</span>
              </button>
              <button className="btn btn-secondary" onClick={() => navigate('/')}>
                <ArrowLeft size={16} />
                <span>My Workspace</span>
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const toast = useToast();

  const handleCloneTrip = () => {
    if (!currentUser?.id) {
      toast.warning('Please sign in to clone this trip to your workspace.', 'Sign In Required');
      navigate('/auth');
      return;
    }
    const cloned = cloneTripToWorkspace(activeTrip, currentUser.id);
    toast.success(`Cloned "${cloned.title}" to your workspace! 🎉`, 'Trip Cloned');
    navigate(`/plan/${cloned.id}`);
  };

  const handleUpdateTrip = (updated: Trip) => {
    setActiveTrip(updated);
    saveTrip(updated);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="app-layout">
      <Navbar
        currentTrip={null}
        currentUser={currentUser}
        viewMode="memories"
        theme={theme}
        visitedCountriesCount={visitedCountriesCount}
        onToggleTheme={toggleTheme}
        onNavigateLanding={() => navigate('/')}
        onNavigateRoamMap={() => navigate('/myatlas')}
        onSwitchViewMode={() => navigate('/')}
        onOpenAuth={() => navigate('/auth')}
        onOpenProfile={() => setIsProfileModalOpen(true)}
      />

      <main className="main-content shared-public-page">
        <div className="shared-public-container">
          {/* Creator Showcase Banner */}
          <ShareCreatorBanner
            trip={activeTrip}
            currentMode="memories"
            onSwitchMode={(mode) => {
              if (mode === 'itinerary') {
                navigate(`/share/itinerary/${activeTrip.shareSlug || activeTrip.id}`);
              }
            }}
            onNavigateHome={() => navigate('/')}
            onOpenShareModal={() => setIsShareModalOpen(true)}
          />

          {/* 3D Animated Physical Travel Scrapbook */}
          <ScrapbookView
            trip={activeTrip}
            onOpenShareModal={() => setIsShareModalOpen(true)}
            onCloneTrip={handleCloneTrip}
            onPrint={handlePrint}
          />
        </div>
      </main>

      {/* Share & Privacy Studio Modal */}
      {isShareModalOpen && (
        <ShareModal
          isOpen={isShareModalOpen}
          trip={activeTrip}
          shareType="memories"
          onClose={() => setIsShareModalOpen(false)}
          onUpdateTrip={handleUpdateTrip}
          onExportPDF={handlePrint}
        />
      )}

      {/* Profile Modal */}
      {isProfileModalOpen && currentUser && (
        <UserProfileModal
          isOpen={isProfileModalOpen}
          user={currentUser}
          trips={userTrips}
          onClose={() => setIsProfileModalOpen(false)}
          onUpdateUser={(updated) => updateProfile(updated)}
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
