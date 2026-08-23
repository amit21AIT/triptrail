import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Heart,
  Copy,
  Camera,
  MapPin,
  Globe,
  Search,
  CheckCircle2,
  BookOpen
} from 'lucide-react';
import type { Trip } from '../../types/trip';
import { useAuth } from '../../context/AuthContext';
import { getPublicTrips, toggleTripLike, hasUserLikedTrip, cloneTripToWorkspace } from '../../services/shareService';
import { ALL_WORLD_COUNTRIES } from '../../services/countriesList';
import { useToast } from '../Toast';
import confetti from 'canvas-confetti';

interface CommunityTripsSectionProps {
  onOpenTrip: (trip: Trip, mode: 'itinerary' | 'memories') => void;
  onTripAdopted?: (newTrip: Trip) => void;
}

export const CommunityTripsSection: React.FC<CommunityTripsSectionProps> = ({
  onOpenTrip,
  onTripAdopted
}) => {
  const { currentUser } = useAuth();
  const toast = useToast();

  const [communityTrips, setCommunityTrips] = useState<Trip[]>(() => getPublicTrips());
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedVibeFilter, setSelectedVibeFilter] = useState<string>('all');
  const [adoptedIds, setAdoptedIds] = useState<Record<string, boolean>>({});

  // Reload when component mounts
  useEffect(() => {
    setCommunityTrips(getPublicTrips());
  }, []);

  const handleLike = (tripId: string) => {
    const res = toggleTripLike(tripId, currentUser?.id || 'guest');
    setCommunityTrips(prev => prev.map(t => {
      if (t.id === tripId) {
        return { ...t, likesCount: res.newCount };
      }
      return t;
    }));

    if (res.isLiked) {
      try {
        confetti({
          particleCount: 30,
          spread: 45,
          origin: { y: 0.8 }
        });
      } catch {
        // Safe fallback
      }
    }
  };

  const handleAdopt = (trip: Trip) => {
    try {
      const cloned = cloneTripToWorkspace(trip, currentUser?.id);
      setAdoptedIds(prev => ({ ...prev, [trip.id]: true }));
      try {
        confetti({
          particleCount: 60,
          spread: 60,
          origin: { y: 0.6 }
        });
      } catch {
        // Safe fallback
      }
      toast.success(
        `Adopted ${trip.title} by ${trip.creatorName || 'Traveler'} into your Trip Studio!`,
        '✨ Trip Saved to My Workspace'
      );
      if (onTripAdopted) {
        onTripAdopted(cloned);
      }
    } catch {
      toast.error('Could not adopt trip.', 'Error');
    }
  };

  const filtered = communityTrips.filter(t => {
    const matchesSearch = !searchQuery.trim() ||
      t.destination.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t.creatorName && t.creatorName.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesVibe = selectedVibeFilter === 'all' || (t.vibes && t.vibes.includes(selectedVibeFilter));

    return matchesSearch && matchesVibe;
  });

  return (
    <section className="community-showcase-section">
      {/* Header */}
      <div className="community-header">
        <div className="community-header-text">
          <div className="community-badge">
            <Sparkles size={14} color="var(--accent-sunset)" />
            <span>Community Travel Showcase & Flaunt</span>
          </div>
          <h2 className="community-title">
            Explore & Adopt <span>Curated Itineraries</span>
          </h2>
          <p className="community-subtitle">
            Browse genuine multi-day itineraries and polaroid memory books shared by our traveler community. Like, explore, and adopt any trip directly to your studio!
          </p>
        </div>

        {/* Filter / Search Bar */}
        <div className="community-search-bar">
          <div className="input-wrapper" style={{ flex: 1, minWidth: '220px' }}>
            <Search className="input-icon" size={17} />
            <input
              type="text"
              className="input-field"
              placeholder="Search community trips, cities, creators..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="community-vibe-filter">
            {['all', 'Relaxing & Slow', 'Food & Culinary', 'Connect with Nature', 'History & Culture'].map((v) => (
              <button
                key={v}
                type="button"
                className={`community-vibe-btn ${selectedVibeFilter === v ? 'active' : ''}`}
                onClick={() => setSelectedVibeFilter(v)}
              >
                {v === 'all' ? 'All Vibes' : v}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Grid of Community Trips */}
      {filtered.length === 0 ? (
        <div className="community-empty-card">
          <Globe size={32} color="var(--accent-sunset)" style={{ margin: '0 auto 0.6rem' }} />
          <h4>No community trips match your search</h4>
          <p>Try searching for a different destination or view All Vibes.</p>
        </div>
      ) : (
        <div className="community-trips-grid">
          {filtered.map((trip) => {
            const isLiked = hasUserLikedTrip(trip.id, currentUser?.id || 'guest');
            const totalActivities = trip.days.reduce((acc, d) => acc + d.activities.length, 0);
            const countryObj = trip.creatorHomeCountry
              ? ALL_WORLD_COUNTRIES.find(c => c.code.toLowerCase() === trip.creatorHomeCountry?.toLowerCase())
              : null;
            const hasAdopted = Boolean(adoptedIds[trip.id]);

            return (
              <div key={trip.id} className="community-card">
                {/* Image Cover */}
                <div
                  className="community-card-cover"
                  onClick={() => onOpenTrip(trip, 'itinerary')}
                >
                  <img src={trip.coverImage} alt={trip.title} loading="lazy" />

                  <div className="community-cover-overlay">
                    <div className="community-card-top-tags">
                      <span className="community-chip">
                        {trip.partyType === 'solo' ? '🧭' : trip.partyType === 'couple' ? '💑' : trip.partyType === 'family' ? '👨‍👩‍👧‍👦' : '👥'} {trip.daysCount} Days
                      </span>
                      {trip.isMemoriesPublic && (
                        <span className="community-chip" style={{ background: 'rgba(236, 72, 153, 0.85)' }}>
                          <Camera size={11} /> Scrapbook
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Body */}
                <div className="community-card-body">
                  {/* Creator Info */}
                  <div className="community-creator-row">
                    <div className="community-creator-avatar-wrap">
                      {trip.creatorAvatar ? (
                        <img src={trip.creatorAvatar} alt={trip.creatorName} className="community-creator-avatar" />
                      ) : (
                        <div className="community-creator-avatar-fallback">
                          {(trip.creatorName || 'T').charAt(0).toUpperCase()}
                        </div>
                      )}
                      {countryObj?.flag && (
                        <span className="community-flag-badge">{countryObj.flag}</span>
                      )}
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="community-creator-name">
                        {trip.creatorName || 'Fellow Traveler'}
                      </div>
                      <div className="community-trip-loc">
                        <MapPin size={12} />
                        <span>{trip.destination}</span>
                      </div>
                    </div>

                    {/* Like Heart */}
                    <button
                      type="button"
                      className={`community-heart-btn ${isLiked ? 'liked' : ''}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleLike(trip.id);
                      }}
                      title="Like this trip"
                    >
                      <Heart size={16} fill={isLiked ? '#ef4444' : 'none'} color={isLiked ? '#ef4444' : 'currentColor'} />
                      <span>{trip.likesCount || 0}</span>
                    </button>
                  </div>

                  {/* Trip Title */}
                  <h4
                    className="community-card-title"
                    onClick={() => onOpenTrip(trip, 'itinerary')}
                  >
                    {trip.title}
                  </h4>

                  {trip.creatorBio && (
                    <p className="community-card-bio">
                      "{trip.creatorBio}"
                    </p>
                  )}

                  {/* Stops & Vibes */}
                  <div className="community-meta-row">
                    <span className="community-stops-count">
                      📍 {totalActivities} curated stops
                    </span>
                    {trip.vibes.slice(0, 2).map((v, i) => (
                      <span key={i} className="badge badge-category" style={{ fontSize: '0.72rem' }}>
                        {v}
                      </span>
                    ))}
                  </div>

                  {/* Action Buttons */}
                  <div className="community-card-actions">
                    <button
                      type="button"
                      className="btn btn-sm btn-secondary"
                      onClick={() => onOpenTrip(trip, 'itinerary')}
                      style={{ flex: 1, justifyContent: 'center' }}
                    >
                      <BookOpen size={13} />
                      <span>Magazine</span>
                    </button>

                    {trip.isMemoriesPublic && (
                      <button
                        type="button"
                        className="btn btn-sm btn-memory"
                        onClick={() => onOpenTrip(trip, 'memories')}
                        title="View Polaroid Memories"
                      >
                        <Camera size={13} />
                      </button>
                    )}

                    <button
                      type="button"
                      className={`btn btn-sm btn-primary ${hasAdopted ? 'adopted' : ''}`}
                      onClick={() => handleAdopt(trip)}
                      disabled={hasAdopted}
                      title="Adopt trip to your workspace"
                    >
                      {hasAdopted ? (
                        <>
                          <CheckCircle2 size={13} />
                          <span>Saved</span>
                        </>
                      ) : (
                        <>
                          <Copy size={13} />
                          <span>Adopt</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
