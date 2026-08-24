import React, { useState } from 'react';
import {
  Heart,
  Copy,
  Sparkles,
  BookOpen,
  Camera,
  ArrowLeft,
  Share2,
  CheckCircle2,
  Lock,
  Globe
} from 'lucide-react';
import type { Trip } from '../../types/trip';
import { useAuth } from '../../context/AuthContext';
import { hasUserLikedTrip, toggleTripLike, cloneTripToWorkspace } from '../../services/shareService';
import { ALL_WORLD_COUNTRIES } from '../../services/countriesList';
import { useToast } from '../Toast';
import confetti from 'canvas-confetti';

interface ShareCreatorBannerProps {
  trip: Trip;
  currentMode: 'itinerary' | 'memories';
  onSwitchMode: (mode: 'itinerary' | 'memories') => void;
  onNavigateHome: () => void;
  onOpenShareModal: () => void;
}

export const ShareCreatorBanner: React.FC<ShareCreatorBannerProps> = ({
  trip,
  currentMode,
  onSwitchMode,
  onNavigateHome,
  onOpenShareModal
}) => {
  const { currentUser } = useAuth();
  const toast = useToast();

  const isOwner = Boolean(currentUser?.id && trip.userId && currentUser.id === trip.userId);
  const isItineraryPublic = Boolean(trip.isItineraryPublic);
  const isMemoriesPublic = Boolean(trip.isMemoriesPublic);
  const canShowItineraryTab = isItineraryPublic || isOwner;
  const canShowMemoriesTab = isMemoriesPublic || isOwner;
  const canSwitchBetweenBoth = canShowItineraryTab && canShowMemoriesTab;

  const [isLiked, setIsLiked] = useState(() => hasUserLikedTrip(trip.id, currentUser?.id || 'guest'));
  const [likesCount, setLikesCount] = useState<number>(trip.likesCount || 0);
  const [isAdopting, setIsAdopting] = useState(false);
  const [hasAdopted, setHasAdopted] = useState(false);

  // Country Flag helper
  const countryObj = trip.creatorHomeCountry
    ? ALL_WORLD_COUNTRIES.find(c => c.code.toLowerCase() === trip.creatorHomeCountry?.toLowerCase())
    : null;

  const handleLike = () => {
    const res = toggleTripLike(trip.id, currentUser?.id || 'guest');
    setIsLiked(res.isLiked);
    setLikesCount(res.newCount);

    if (res.isLiked) {
      try {
        confetti({
          particleCount: 35,
          spread: 50,
          origin: { y: 0.7 }
        });
      } catch {
        // Safe fallback
      }
      toast.success(`You liked ${trip.title}! ❤️`, 'Liked Trip');
    }
  };

  const handleAdoptTrip = () => {
    setIsAdopting(true);
    try {
      cloneTripToWorkspace(trip, currentUser?.id);
      setHasAdopted(true);
      try {
        confetti({
          particleCount: 70,
          spread: 70,
          origin: { y: 0.5 }
        });
      } catch {
        // Safe fallback
      }
      toast.success(
        `Adopted ${trip.title} into your personal Trip Studio! You can now customize and plan with it.`,
        '✨ Trip Saved to My Workspace'
      );
    } catch (err: any) {
      toast.error('Failed to clone trip to your workspace.', 'Error');
    } finally {
      setIsAdopting(false);
    }
  };

  return (
    <div className="share-creator-banner no-print">
      {/* Top Bar Navigation */}
      <div className="share-banner-topbar">
        <button
          type="button"
          className="btn btn-sm btn-primary all-trips-btn"
          onClick={onNavigateHome}
          title="Go to TripTrail Workspace"
        >
          <ArrowLeft size={16} />
          <span>My Trips Studio</span>
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
          {/* Mode Switcher Tabs between Itinerary and Memories only if BOTH are public */}
          {canSwitchBetweenBoth && (
            <div className="share-view-switcher">
              <button
                type="button"
                className={`share-view-btn ${currentMode === 'itinerary' ? 'active' : ''}`}
                onClick={() => onSwitchMode('itinerary')}
                title="View Itinerary Magazine"
              >
                <BookOpen size={14} />
                <span>Itinerary Magazine</span>
              </button>

              <button
                type="button"
                className={`share-view-btn ${currentMode === 'memories' ? 'active' : ''}`}
                onClick={() => onSwitchMode('memories')}
                title="View Trip Memories & Polaroids"
              >
                <Camera size={14} />
                <span>Trip Memories</span>
              </button>
            </div>
          )}

          {/* Share & Privacy Button */}
          <button
            type="button"
            className="btn btn-sm btn-secondary"
            onClick={onOpenShareModal}
            title="Share & Privacy Settings"
          >
            <Share2 size={14} />
            <span>Share & Privacy</span>
          </button>
        </div>
      </div>

      {/* Main Creator Showcase Header Card */}
      <div className="share-creator-card">
        <div className="share-creator-profile">
          <div className="share-creator-avatar-wrap">
            {trip.creatorAvatar ? (
              <img
                src={trip.creatorAvatar}
                alt={trip.creatorName || 'Creator'}
                className="share-creator-avatar"
              />
            ) : (
              <div className="share-creator-avatar-fallback">
                {(trip.creatorName || 'Traveler').charAt(0).toUpperCase()}
              </div>
            )}
            {countryObj?.flag && (
              <span className="share-creator-flag-badge" title={countryObj.name}>
                {countryObj.flag}
              </span>
            )}
          </div>

          <div className="share-creator-details">
            <div className="share-creator-name-row">
              <span className="share-curated-badge">
                <Sparkles size={12} color="var(--accent-sunset)" /> Curated Community Trip
              </span>
              {isOwner && (
                <span className="badge badge-afternoon" style={{ fontSize: '0.72rem' }}>
                  👤 You are the Creator
                </span>
              )}
            </div>

            <h2 className="share-creator-name">
              {trip.creatorName || 'TripTrail Traveler'}
            </h2>

            {trip.creatorBio && (
              <p className="share-creator-bio">
                "{trip.creatorBio}"
              </p>
            )}

            <div className="share-trip-meta-chips">
              <span className="share-meta-chip">
                📍 {trip.destination}{trip.country ? `, ${trip.country}` : ''}
              </span>
              <span className="share-meta-chip">
                📅 {trip.daysCount} Days Guide
              </span>
              <span className="share-meta-chip">
                {trip.partyType === 'solo' ? '🧭 Solo' : trip.partyType === 'couple' ? '💑 Couple' : trip.partyType === 'family' ? '👨‍👩‍👧‍👦 Family' : '👥 Friends'}
              </span>
              <span className="share-meta-chip share-privacy-chip">
                {currentMode === 'itinerary'
                  ? (isItineraryPublic ? <><Globe size={12} /> Public Magazine</> : <><Lock size={12} /> Private Magazine</>)
                  : (isMemoriesPublic ? <><Globe size={12} /> Public Memories</> : <><Lock size={12} /> Private Memories</>)}
              </span>
            </div>
          </div>
        </div>

        {/* Right CTA Actions: Like Counter & Adopt Button */}
        <div className="share-creator-actions">
          {/* Like / React Button */}
          <button
            type="button"
            className={`share-like-btn ${isLiked ? 'liked' : ''}`}
            onClick={handleLike}
            title={isLiked ? 'Unlike trip' : 'Love this trip itinerary!'}
          >
            <Heart size={18} fill={isLiked ? '#ef4444' : 'none'} color={isLiked ? '#ef4444' : 'currentColor'} />
            <span style={{ fontWeight: 700 }}>{likesCount}</span>
          </button>

          {/* Adopt Trip Button */}
          {!isOwner && (
            <button
              type="button"
              className={`btn btn-primary btn-sm share-adopt-btn ${hasAdopted ? 'adopted' : ''}`}
              onClick={handleAdoptTrip}
              disabled={isAdopting || hasAdopted}
            >
              {hasAdopted ? (
                <>
                  <CheckCircle2 size={15} color="#ffffff" />
                  <span>Saved to My Trips!</span>
                </>
              ) : (
                <>
                  <Copy size={15} />
                  <span>Adopt / Save to My Trips</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
