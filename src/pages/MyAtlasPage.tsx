import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTrip } from '../context/TripContext';
import { useTheme } from '../context/ThemeContext';
import { Navbar } from '../components/Navbar';
import { MyAtlas } from '../components/MyAtlas';
import { UserProfileModal } from '../components/UserProfileModal';
import { getTrackedCountries } from '../services/travelTrackerStorage';

export const MyAtlasPage: React.FC = () => {
  const navigate = useNavigate();
  const { currentUser, signOut, updateProfile } = useAuth();
  const { userTrips, currentTrip } = useTrip();
  const { theme, toggleTheme } = useTheme();

  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  const visitedCountriesCount = getTrackedCountries(currentUser?.id).filter(c => c.status === 'visited').length;

  return (
    <div className="app-layout">
      <Navbar
        currentTrip={currentTrip}
        currentUser={currentUser}
        viewMode="roammap"
        theme={theme}
        visitedCountriesCount={visitedCountriesCount}
        onToggleTheme={toggleTheme}
        onNavigateLanding={() => navigate('/')}
        onNavigateRoamMap={() => navigate('/myatlas')}
        onSwitchViewMode={(mode) => {
          const routePrefix = mode === 'planner' ? 'plan' : mode;
          if (currentTrip) {
            navigate(`/${routePrefix}/${currentTrip.id}`);
          } else if (userTrips.length > 0) {
            navigate(`/${routePrefix}/${userTrips[0].id}`);
          } else {
            navigate('/');
          }
        }}
        onOpenAuth={() => navigate('/auth')}
        onOpenProfile={() => setIsProfileModalOpen(true)}
      />

      <main className="main-content">
        <MyAtlas
          userId={currentUser?.id}
          homeCountry={currentUser?.homeCountry}
          theme={theme}
          onBackToLanding={() => navigate('/')}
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
          }}
        />
      )}
    </div>
  );
};
