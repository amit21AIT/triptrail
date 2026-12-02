import React, { useState, useEffect } from 'react';
import {
  Printer,
  Edit3,
  Calendar,
  Users,
  MapPin,
  Clock,
  Navigation,
  Hotel,
  Plane,
  Train,
  Ticket,
  Link as LinkIcon,
  FileText,
  Sparkles,
  CheckCircle2,
  Camera,
  ArrowLeft,
  Receipt,
  Share2,
  Check,
  X,
  CalendarDays,
  Copy,
  Briefcase
} from 'lucide-react';
import {
  type Trip,
  getActivityBookings,
  getAllTripBookings,
  calculateDayExpenses,
  calculateActivityExpenses,
  getDefaultPartySplitCount,
  formatCurrency,
  normalizeCurrencyCode,
  normalizeExternalUrl
} from '../types/trip';
import { useAuth } from '../context/AuthContext';
import { MapView } from './MapView';
import { FormattedPlaceNotes } from './FormattedPlaceNotes';
import { useToast } from './Toast';
import { calculateHaversineDistance, estimateCommuteTime } from '../services/mapAndRouting';
import { getRandomPlacePhoto } from '../services/destinationsData';
import { downloadTripCalendar } from '../services/calendarExport';

interface ItineraryViewProps {
  trip: Trip;
  onEditTrip?: () => void;
  onViewMemories?: () => void;
  onNavigateLanding?: () => void;
  onToggleTripStatus?: (newStatus: 'draft' | 'completed') => void;
  onUpdateTrip?: (updatedTrip: Trip) => void;
  onPrint: () => void;
  onOpenShareModal?: () => void;
  hideHeaderToolbar?: boolean;
}

export const ItineraryView: React.FC<ItineraryViewProps> = ({
  trip,
  onEditTrip,
  onViewMemories,
  onNavigateLanding,
  onToggleTripStatus,
  onUpdateTrip,
  onPrint,
  onOpenShareModal,
  hideHeaderToolbar = false
}) => {
  const { currentUser } = useAuth();
  const toast = useToast();
  const currency = normalizeCurrencyCode(currentUser?.preferredCurrency || 'INR');

  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [editedTitle, setEditedTitle] = useState(trip.title);
  const [copiedRefKey, setCopiedRefKey] = useState<string | null>(null);

  const allBookings = !hideHeaderToolbar ? getAllTripBookings(trip) : [];

  const handleExportCalendar = () => {
    try {
      const tripForCalendar: Trip = trip.startDate
        ? trip
        : { ...trip, startDate: new Date().toISOString().slice(0, 10) };
      downloadTripCalendar(tripForCalendar);
      toast.success(
        trip.startDate
          ? 'Downloaded itinerary calendar (.ics) for Apple, Google & Outlook!'
          : 'Downloaded calendar (.ics) starting from today — set trip dates for exact days.',
        'Calendar Exported'
      );
    } catch (err: any) {
      toast.error(err?.message || 'Could not export calendar file.');
    }
  };

  useEffect(() => {
    setEditedTitle(trip.title);
  }, [trip.title]);

  const handleSaveTitle = () => {
    const trimmed = editedTitle.trim();
    if (trimmed && trimmed !== trip.title && onUpdateTrip) {
      onUpdateTrip({
        ...trip,
        title: trimmed,
        updatedAt: new Date().toISOString()
      });
    }
    setIsEditingTitle(false);
  };

  const handleCancelTitleEdit = () => {
    setEditedTitle(trip.title);
    setIsEditingTitle(false);
  };

  // Compute total trip statistics
  const totalActivities = trip.days.reduce((sum, d) => sum + d.activities.length, 0);

  let totalDistanceKm = 0;
  let totalCommuteMin = 0;

  trip.days.forEach(day => {
    const sortedActs = day.activities;
    for (let i = 0; i < sortedActs.length - 1; i++) {
      const dist = calculateHaversineDistance(
        sortedActs[i].coordinates,
        sortedActs[i + 1].coordinates
      );
      totalDistanceKm += dist;
      totalCommuteMin += estimateCommuteTime(dist, 'drive');
    }
  });

  return (
    <div className="itinerary-view-container" style={{ marginTop: hideHeaderToolbar ? '0' : undefined }}>
      {/* Top Action Bar: Only visible in studio workspace (hidden on shared pages) */}
      {!hideHeaderToolbar && (
        <div className="no-print status-toggle-banner" style={{ marginBottom: '2.5rem' }} data-tour="itinerary-banner">
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', flexWrap: 'wrap' }}>
            {/* Highlighted Orange All Trips Button */}
            {onNavigateLanding && (
              <button
                className="btn btn-sm btn-primary all-trips-btn"
                onClick={onNavigateLanding}
                title="Back to All Trips"
                aria-label="Back to All Trips"
              >
                <ArrowLeft size={16} />
                <span className="all-trips-btn-text">All Trips</span>
              </button>
            )}

            {/* Trip Status & Action Button */}
            {onToggleTripStatus && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                <span style={{ fontSize: '0.92rem', color: 'var(--text-secondary)' }}>
                  Trip status: <strong style={{ color: trip.status === 'completed' ? 'var(--accent-emerald)' : 'var(--text-primary)', textTransform: 'capitalize' }}>
                    {trip.status}
                  </strong>
                </span>

                {trip.status === 'draft' && (
                  <button
                    className="btn btn-sm btn-secondary"
                    onClick={() => onToggleTripStatus('completed')}
                    title="Mark this trip as completed"
                  >
                    <CheckCircle2 size={14} />
                    <span>Mark as Complete 🎉</span>
                  </button>
                )}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
            {onEditTrip && (
              <button className="btn btn-secondary btn-sm" onClick={onEditTrip}>
                <Edit3 size={15} />
                <span>Edit Planner</span>
              </button>
            )}
            {trip.status === 'completed' && onViewMemories && (
              <button className="btn btn-secondary btn-sm" onClick={onViewMemories}>
                <Camera size={15} />
                <span>Trip Memories</span>
              </button>
            )}

            {/* Calendar (.ics) Export */}
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleExportCalendar}
              title="Export itinerary to Apple, Google, or Outlook Calendar (.ics)"
            >
              <CalendarDays size={15} />
              <span>Export Calendar</span>
            </button>

            {/* Unified Share Button (Sharable Links, Privacy & PDF Export) */}
            {onOpenShareModal ? (
              <button
                className="btn btn-secondary btn-sm"
                data-triptrail-action="share_itinerary" onClick={onOpenShareModal}
                title="Share Itinerary & Export PDF"
              >
                <Share2 size={15} />
                <span>Share</span>
              </button>
            ) : (
              <button className="btn btn-secondary btn-sm" onClick={onPrint}>
                <Share2 size={15} />
                <span>Share</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Hero Cover (Magazine Lookbook Style) */}
      <div className="itinerary-hero" style={{ marginTop: hideHeaderToolbar ? '0.5rem' : undefined }}>
        <img src={trip.coverImage} alt={trip.destination} />
        <div className="itinerary-hero-overlay">
          <div style={{ display: 'flex', gap: '0.65rem', marginBottom: '0.85rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <span
              className="badge"
              style={{
                background: 'rgba(255, 107, 74, 0.25)',
                color: '#ffaa90',
                border: '1px solid rgba(255, 107, 74, 0.55)',
                backdropFilter: 'blur(8px)',
                WebkitBackdropFilter: 'blur(8px)',
                textTransform: 'capitalize',
                fontSize: '0.85rem',
                fontWeight: 700,
                padding: '0.35rem 0.85rem'
              }}
            >
              <Users size={13} /> {trip.partyType} Adventure
            </span>
            <span
              className="badge"
              style={{
                background: 'rgba(255, 255, 255, 0.18)',
                color: '#ffffff',
                border: '1px solid rgba(255, 255, 255, 0.4)',
                backdropFilter: 'blur(8px)',
                WebkitBackdropFilter: 'blur(8px)',
                fontSize: '0.85rem',
                fontWeight: 700,
                padding: '0.35rem 0.85rem'
              }}
            >
              <Calendar size={13} /> {trip.daysCount} Days Guide
            </span>
            {trip.vibes.map((v, i) => {
              const displayVibe = v.toLowerCase() === 'relaxing & slow' ? 'Beach & Coastal' : v;
              return (
                <span
                  key={i}
                  className="badge"
                  style={{
                    background: 'rgba(15, 23, 42, 0.75)',
                    color: '#f1f5f9',
                    border: '1px solid rgba(255, 255, 255, 0.28)',
                    backdropFilter: 'blur(8px)',
                    WebkitBackdropFilter: 'blur(8px)',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    padding: '0.35rem 0.85rem'
                  }}
                >
                  {displayVibe}
                </span>
              );
            })}
          </div>

          {isEditingTitle ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.6rem', flexWrap: 'wrap' }}>
              <input
                type="text"
                className="input-field"
                style={{
                  fontSize: 'clamp(1.4rem, 3vw, 2rem)',
                  fontWeight: 800,
                  maxWidth: '480px',
                  background: 'rgba(15, 23, 42, 0.88)',
                  border: '1.5px solid var(--accent-sunset)',
                  color: '#ffffff',
                  padding: '0.4rem 0.85rem',
                  borderRadius: 'var(--radius-md)'
                }}
                value={editedTitle}
                onChange={(e) => setEditedTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSaveTitle();
                  if (e.key === 'Escape') handleCancelTitleEdit();
                }}
                autoFocus
                placeholder="Enter trip title..."
              />
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={handleSaveTitle}
                title="Save title"
                style={{ padding: '0.5rem 0.9rem' }}
              >
                <Check size={16} />
                <span>Save</span>
              </button>
              <button
                type="button"
                className="btn btn-sm btn-secondary"
                onClick={handleCancelTitleEdit}
                title="Cancel"
                style={{ padding: '0.5rem 0.9rem' }}
              >
                <X size={16} />
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.4rem', flexWrap: 'wrap' }}>
              {onUpdateTrip && (
                <button
                  type="button"
                  className="itinerary-title-edit-btn"
                  onClick={() => {
                    setEditedTitle(trip.title);
                    setIsEditingTitle(true);
                  }}
                  title="Edit trip title"
                  aria-label="Edit trip title"
                >
                  <Edit3 size={18} />
                </button>
              )}
              <h1 style={{ fontSize: 'clamp(2rem, 5vw, 3.4rem)', color: '#ffffff', margin: 0, textShadow: '0 2px 14px rgba(0,0,0,0.7)', lineHeight: '1.15' }}>
                {trip.title}
              </h1>
            </div>
          )}

          <div style={{ fontSize: '1.15rem', color: '#e2e8f0', display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600 }}>
            <MapPin size={18} color="#ff8b70" />
            <span>{trip.destination}{trip.country ? `, ${trip.country}` : ''}</span>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className={`itinerary-stats-grid ${trip.budget ? 'has-budget' : ''}`}>
        <div className="stat-item">
          <span className="stat-value">{trip.daysCount}</span>
          <span className="stat-label">Total Days</span>
        </div>
        <div className="stat-item">
          <span className="stat-value">{totalActivities}</span>
          <span className="stat-label">Handpicked Stops</span>
        </div>
        <div className="stat-item">
          <span className="stat-value">~{totalDistanceKm.toFixed(1)} km</span>
          <span className="stat-label">Total Distance</span>
        </div>
        <div className="stat-item">
          <span className="stat-value">~{totalCommuteMin} mins</span>
          <span className="stat-label">Transit Time</span>
        </div>
        {trip.budget ? (
          <div className="stat-item">
            <span className="stat-value" style={{ color: 'var(--accent-emerald)' }}>
              {formatCurrency(trip.budget, currency)}
            </span>
            <span className="stat-label">Est. Trip Budget</span>
          </div>
        ) : null}
      </div>

      {/* Owner-only Travel Bookings & Confirmations Quick Summary */}
      {!hideHeaderToolbar && allBookings.length > 0 && (
        <div
          className="no-print"
          style={{
            background: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-xl)',
            padding: '1.35rem 1.5rem',
            marginBottom: '2.5rem'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
            <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-primary)' }}>
              <Briefcase size={17} color="var(--accent-sunset)" />
              <span>Travel Bookings & Confirmations ({allBookings.length})</span>
            </h3>
            <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)', fontWeight: 600 }}>
              🔒 Private to you — hidden on shared itinerary links
            </span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '0.85rem' }}>
            {allBookings.map((item, idx) => {
              const bk = item.booking;
              const bKey = `${item.activityId}_${bk.id || idx}`;
              const safeUrl = normalizeExternalUrl(bk.bookingUrl);
              return (
                <div
                  key={bKey}
                  style={{
                    background: 'var(--bg-surface-elevated)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 'var(--radius-lg)',
                    padding: '0.85rem 1rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.45rem'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontWeight: 800, fontSize: '0.88rem', color: 'var(--text-primary)' }}>
                      {bk.type === 'hotel' && <Hotel size={14} color="#ec4899" />}
                      {bk.type === 'flight' && <Plane size={14} color="#38bdf8" />}
                      {(bk.type === 'train' || bk.type === 'bus') && <Train size={14} color="#a78bfa" />}
                      {(bk.type === 'activity' || bk.type === 'custom') && <Ticket size={14} color="#10b981" />}
                      <span>{bk.providerName || `${bk.type.toUpperCase()} Booking`}</span>
                    </span>
                    <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--accent-sunset-light)' }}>
                      Day {item.dayNumber}
                    </span>
                  </div>

                  <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                    {item.activityName}
                    {bk.checkInTime ? ` • ${bk.checkInTime}${bk.checkOutTime ? `–${bk.checkOutTime}` : ''}` : bk.timing ? ` • ${bk.timing}` : ''}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap', marginTop: '0.15rem' }}>
                    {bk.referenceCode && (
                      <button
                        type="button"
                        className="booking-chip"
                        style={{ cursor: 'pointer', border: '1px solid var(--border-medium)', background: 'var(--bg-surface)' }}
                        onClick={() => {
                          navigator.clipboard.writeText(bk.referenceCode!);
                          setCopiedRefKey(bKey);
                          toast.success(`Copied PNR "${bk.referenceCode}"!`, 'Copied');
                          setTimeout(() => setCopiedRefKey(null), 1600);
                        }}
                        title="Copy confirmation code"
                      >
                        {copiedRefKey === bKey ? <Check size={11} color="#10b981" /> : <Copy size={11} />}
                        <span>Ref: <strong>{bk.referenceCode}</strong></span>
                      </button>
                    )}
                    {safeUrl && (
                      <a href={safeUrl} target="_blank" rel="noreferrer" className="booking-link-pill">
                        <LinkIcon size={11} />
                        <span>Open ↗</span>
                      </a>
                    )}
                    {bk.attachmentName && bk.attachmentData && (
                      <a href={bk.attachmentData} download={bk.attachmentName} className="booking-attach-pill">
                        <FileText size={11} />
                        <span>Voucher 📥</span>
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Day by Day Sections */}
      <div className="itinerary-days-list" style={{ display: 'flex', flexDirection: 'column', gap: '4rem' }}>
        {trip.days.map((day) => {
          const defaultSplit = getDefaultPartySplitCount(trip.partyType);
          const daySpend = calculateDayExpenses(trip.expenses, day.dayNumber, defaultSplit);

          // Calculate estimated day budget from activities
          let estimatedDayCost = 0;
          (day.activities || []).forEach(a => {
            if (a.costEstimate) {
              const parsed = parseFloat(a.costEstimate.replace(/[^0-9.]/g, ''));
              if (!isNaN(parsed) && parsed > 0) estimatedDayCost += parsed;
            }
          });

          return (
            <section key={day.dayNumber} className="itinerary-day-section">
              {/* Day Header */}
              <div className="itinerary-day-header" style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderBottom: '2px solid var(--border-medium)',
                paddingBottom: '0.85rem',
                marginBottom: '1.75rem',
                flexWrap: 'wrap',
                gap: '0.75rem'
              }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap', marginBottom: '0.4rem' }}>
                    <span className="badge badge-afternoon" style={{ fontSize: '0.85rem' }}>
                      Day {day.dayNumber}
                    </span>

                    {/* Show Estimated Day Budget in public shared view */}
                    {hideHeaderToolbar && estimatedDayCost > 0 && (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.35rem',
                          fontSize: '0.78rem',
                          fontWeight: 800,
                          color: 'var(--accent-emerald)',
                          background: 'rgba(16, 185, 129, 0.12)',
                          border: '1px solid rgba(16, 185, 129, 0.35)',
                          padding: '2px 9px',
                          borderRadius: '6px'
                        }}
                        title="Estimated day activity budget"
                      >
                        <span>🏷️ Est. Day Budget: {formatCurrency(estimatedDayCost, currency)}</span>
                      </span>
                    )}

                    {/* Show Recorded Day Spend in private studio workspace */}
                    {!hideHeaderToolbar && daySpend.total > 0 && (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.35rem',
                          fontSize: '0.78rem',
                          fontWeight: 800,
                          color: '#ffffff',
                          background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.3) 0%, rgba(5, 150, 105, 0.35) 100%)',
                          border: '1px solid rgba(16, 185, 129, 0.5)',
                          padding: '2px 9px',
                          borderRadius: '6px',
                          boxShadow: '0 2px 8px rgba(16, 185, 129, 0.15)'
                        }}
                      >
                        <Receipt size={12} color="#34d399" />
                        <span>Day Spend: {formatCurrency(daySpend.perPerson, currency)}/p</span>
                      </span>
                    )}
                  </div>
                  <h2 style={{ fontSize: '1.85rem', margin: 0 }}>{day.title}</h2>
                  {day.theme && (
                    <p style={{ fontSize: '0.92rem', color: 'var(--accent-sunset-light)', marginTop: '0.25rem', fontWeight: 600 }}>
                      <Sparkles size={14} style={{ display: 'inline', marginRight: '4px' }} />
                      {day.theme}
                    </p>
                  )}
                </div>

                <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)', fontWeight: 700 }}>
                  {day.activities.length} stops scheduled
                </span>
              </div>

              {/* Day Layout: Left timeline + Right Day Map (Screen Only) */}
              {(() => {
                const orderedActivities = day.activities;
                return (
                  <div className={`itinerary-day-grid ${orderedActivities.length > 0 ? 'has-map' : 'no-map'}`}>
                    {/* Timeline Column */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
                      {orderedActivities.length === 0 ? (
                        <p style={{ color: 'var(--text-muted)', fontStyle: 'italic', padding: '1rem' }}>
                          No stops scheduled for this day. Free leisure day!
                        </p>
                      ) : (
                        orderedActivities.map((act, idx) => {
                          let nextDist = 0;
                          let nextDur = 0;
                          if (idx < orderedActivities.length - 1) {
                            nextDist = calculateHaversineDistance(act.coordinates, orderedActivities[idx + 1].coordinates);
                            nextDur = estimateCommuteTime(nextDist, 'drive');
                          }

                          const timeMap: Record<string, { label: string; icon: string }> = {
                            morning: { label: 'Morning', icon: '🌅' },
                            afternoon: { label: 'Afternoon', icon: '☀️' },
                            evening: { label: 'Evening', icon: '🌆' },
                            night: { label: 'Night', icon: '🌙' }
                          };
                          const tKey = (act.timeOfDay || 'morning').toLowerCase();
                          const timeInfo = timeMap[tKey] || { label: tKey.charAt(0).toUpperCase() + tKey.slice(1), icon: '🕒' };

                          return (
                            <React.Fragment key={act.id}>
                              <div className="activity-card" style={{ padding: '1.15rem' }}>
                                <div className="activity-card-main">
                                  <img
                                    src={act.photoUrl || getRandomPlacePhoto(act.name, act.category)}
                                    alt={act.name}
                                    className="activity-photo"
                                    loading="lazy"
                                    onError={(e) => {
                                      e.currentTarget.src = getRandomPlacePhoto(act.name, act.category);
                                    }}
                                  />

                                  <div className="activity-details">
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.35rem' }}>
                                      <span style={{
                                        background: 'var(--accent-sunset)',
                                        color: '#ffffff',
                                        width: '24px',
                                        height: '24px',
                                        borderRadius: '50%',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        fontSize: '12px',
                                        fontWeight: '800'
                                      }}>
                                        {idx + 1}
                                      </span>
                                      <h4 style={{ fontSize: '1.15rem', color: 'var(--text-primary)' }}>{act.name}</h4>
                                    </div>

                                    {(() => {
                                      const actSpend = calculateActivityExpenses(trip.expenses, act.id, defaultSplit);
                                      return (
                                        <div className="activity-badges" style={{ marginBottom: '0.45rem', display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                                          <span className={`badge badge-${tKey}`}>
                                            <span style={{ marginRight: '2px' }}>{timeInfo.icon}</span> {timeInfo.label}
                                          </span>
                                          <span className="badge badge-category">
                                            ⏱️ {act.durationMinutes} mins
                                          </span>

                                          {/* Place Estimated Cost / Budget */}
                                          {act.costEstimate && (
                                            <span
                                              className="badge"
                                              style={{
                                                background: 'rgba(16, 185, 129, 0.12)',
                                                border: '1px solid rgba(16, 185, 129, 0.35)',
                                                color: 'var(--accent-emerald)',
                                                fontWeight: 700,
                                                fontSize: '0.78rem'
                                              }}
                                              title="Estimated Cost / Budget for this place"
                                            >
                                              🏷️ {act.costEstimate}
                                            </span>
                                          )}

                                          {/* Recorded Actual Spend - ONLY shown in private studio workspace */}
                                          {!hideHeaderToolbar && actSpend.perPerson > 0 && (
                                            <span
                                              className="badge"
                                              style={{
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                gap: '0.3rem',
                                                background: 'rgba(16, 185, 129, 0.14)',
                                                border: '1px solid rgba(16, 185, 129, 0.4)',
                                                color: 'var(--accent-emerald)',
                                                fontWeight: 700,
                                                fontSize: '0.78rem'
                                              }}
                                              title={`Total spend for this place: ${formatCurrency(actSpend.total, currency)} (${formatCurrency(actSpend.perPerson, currency)} per person)`}
                                            >
                                              <Receipt size={12} />
                                              <span>{formatCurrency(actSpend.perPerson, currency)}/p</span>
                                            </span>
                                          )}
                                        </div>
                                      );
                                    })()}

                                {/* Description of this place (Activities & Tips in new lines) */}
                                <FormattedPlaceNotes notes={act.notes} />

                                {/* Booking Accordions - Only visible in private workspace (hidden on shared links) */}
                                {!hideHeaderToolbar && getActivityBookings(act).map((bk, bkIdx) => {
                                  const hasDetails = Boolean(bk.referenceCode || bk.bookingUrl || bk.attachmentName || bk.notes);
                                  const safeUrl = normalizeExternalUrl(bk.bookingUrl);
                                  const trimFileName = (name: string, maxLen: number = 24) => {
                                    if (!name || name.length <= maxLen) return name;
                                    const dotIdx = name.lastIndexOf('.');
                                    if (dotIdx > 0 && dotIdx > name.length - 8) {
                                      const ext = name.slice(dotIdx);
                                      const base = name.slice(0, dotIdx);
                                      const avail = maxLen - ext.length - 3;
                                      if (avail > 3) return `${base.slice(0, avail)}...${ext}`;
                                    }
                                    return `${name.slice(0, maxLen - 3)}...`;
                                  };

                                  return (
                                    <div key={bk.id || bkIdx} className="booking-accordion">
                                      {/* Row 1: Title, Icon & Check-in/out Timing */}
                                      <div className="booking-header">
                                        <div className="booking-provider-meta">
                                          <span className="booking-provider-title">
                                            {bk.type === 'hotel' && <Hotel size={13} />}
                                            {bk.type === 'flight' && <Plane size={13} />}
                                            {bk.type === 'train' && <Train size={13} />}
                                            {bk.type === 'activity' && <Ticket size={13} />}
                                            <span>{bk.providerName || `${bk.type.toUpperCase()} Booking`}</span>
                                          </span>

                                          {bk.checkInTime && (
                                            <span className="booking-chip" title="Check-in & Check-out timing">
                                              <Clock size={11} />
                                              <span>{bk.checkInTime}{bk.checkOutTime ? ` – ${bk.checkOutTime}` : ''}</span>
                                            </span>
                                          )}

                                          {bk.timing && !bk.checkInTime && (
                                            <span className="booking-chip" title="Scheduled timing">
                                              <Clock size={11} />
                                              <span>{bk.timing}</span>
                                            </span>
                                          )}
                                        </div>
                                      </div>

                                      {/* Row 2: Confirmation Code, Reservation Link, Trimmed Attachment, and Notes */}
                                      {hasDetails && (
                                        <div className="booking-details-bar">
                                          {bk.referenceCode && (
                                            <span className="booking-chip" title="Confirmation / PNR code">
                                              <span>Ref: <strong>{bk.referenceCode}</strong></span>
                                            </span>
                                          )}

                                          {safeUrl && (
                                            <a
                                              href={safeUrl}
                                              target="_blank"
                                              rel="noreferrer"
                                              className="booking-link-pill"
                                              title={`Open ${safeUrl}`}
                                            >
                                              <LinkIcon size={11} />
                                              <span>Reservation Link ↗</span>
                                            </a>
                                          )}

                                          {bk.attachmentName && (
                                            bk.attachmentData ? (
                                              <a
                                                href={bk.attachmentData}
                                                download={bk.attachmentName}
                                                className="booking-attach-pill"
                                                title={`Download: ${bk.attachmentName}`}
                                              >
                                                <FileText size={11} />
                                                <span>{trimFileName(bk.attachmentName)} 📥</span>
                                              </a>
                                            ) : (
                                              <span className="booking-attach-pill" title={bk.attachmentName}>
                                                <FileText size={11} />
                                                <span>{trimFileName(bk.attachmentName)}</span>
                                              </span>
                                            )
                                          )}

                                          {bk.notes && (
                                            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                                              {bk.notes}
                                            </span>
                                          )}
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          </div>

                          {/* Route Connector */}
                          {idx < orderedActivities.length - 1 && (
                            <div className="route-connector" style={{ padding: '0.5rem 0' }}>
                              <div className="route-commute-badge" style={{ fontSize: '0.8rem', padding: '0.3rem 0.85rem' }}>
                                <Navigation size={13} />
                                <span>🚗 ~{nextDist.toFixed(1)} km • {nextDur} mins commute</span>
                              </div>
                            </div>
                          )}
                        </React.Fragment>
                      );
                    })
                  )}
                </div>

                {/* Day Map Column (Timeline on Left, Map on Right) */}
                {orderedActivities.length > 0 && (
                  <div className="itinerary-day-map-box" style={{ height: '340px', borderRadius: 'var(--radius-xl)', overflow: 'hidden', border: '1px solid var(--border-subtle)' }}>
                    <MapView
                      centerCoordinates={trip.centerCoordinates}
                      activities={orderedActivities}
                      height="100%"
                    />
                  </div>
                )}
              </div>
            );
          })()}
            </section>
          );
        })}
      </div>

      {/* Footer CTA */}
      <div className="no-print" style={{ textAlign: 'center', marginTop: '4.5rem', padding: '2.5rem', borderTop: '1px solid var(--border-subtle)' }}>
        <Sparkles size={28} color="#ff8b70" style={{ margin: '0 auto 0.6rem' }} />
        <h3 style={{ fontSize: '1.4rem', marginBottom: '0.4rem' }}>Ready for an unforgettable journey?</h3>
        <p style={{ fontSize: '0.92rem', color: 'var(--text-secondary)', marginBottom: '1.75rem' }}>
          Save or export your itinerary as a clean Lookbook PDF to keep on your phone or print before departure.
        </p>
        <button className="btn btn-primary btn-lg" onClick={onPrint}>
          <Printer size={18} />
          <span>Export / Print Lookbook PDF</span>
        </button>
      </div>
    </div>
  );
};
