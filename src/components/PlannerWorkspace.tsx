import React, { useState, useEffect, useMemo } from 'react';
import confetti from 'canvas-confetti';
import {
  Plus,
  Trash2,
  Edit3,
  ChevronUp,
  ChevronDown,
  Clock,
  Hotel,
  Plane,
  Train,
  Ticket,
  Link as LinkIcon,
  FileText,
  Navigation,
  Sparkles,
  Camera,
  CheckCircle2,
  ArrowLeft,
  GripVertical,
  Receipt,
  Map as MapIcon,
  List as ListIcon,
  Check,
  X,
  Zap,
  ExternalLink,
  Star
} from 'lucide-react';
import {
  type Trip,
  type Activity,
  type BookingDetails,
  type TripExpense,
  getActivityBookings,
  calculateDayExpenses,
  calculateActivityExpenses,
  getDefaultPartySplitCount,
  formatCurrency,
  formatDurationHours
} from '../types/trip';
import { useAuth } from '../context/AuthContext';
import { useTour } from '../context/TourContext';
import { MapView } from './MapView';
import { DayPhotoCollage } from './DayPhotoCollage';
import { AddPlaceModal } from './AddPlaceModal';
import { BookingModal } from './BookingModal';
import { ExpenseModal } from './ExpenseModal';
import { ConfirmModal } from './ConfirmModal';
import { FormattedPlaceNotes } from './FormattedPlaceNotes';
import { useToast } from './Toast';
import { calculateDayRouteSegments, optimizeDayRoute } from '../services/mapAndRouting';
import { getRandomPlacePhoto } from '../services/destinationsData';

interface PlannerWorkspaceProps {
  trip: Trip;
  onUpdateTrip: (updatedTrip: Trip) => void;
  onViewMemories: () => void;
  onNavigateLanding: () => void;
}

export const PlannerWorkspace: React.FC<PlannerWorkspaceProps> = ({
  trip,
  onUpdateTrip,
  onViewMemories,
  onNavigateLanding
}) => {
  const toast = useToast();
  const { currentUser } = useAuth();
  const { isTourActive, currentStep } = useTour();
  const currency = currentUser?.preferredCurrency || 'INR';
  const [selectedDayNumber, setSelectedDayNumber] = useState<number>(1);
  const [mobileViewMode, setMobileViewMode] = useState<'plan' | 'map'>('plan');
  const [isAddPlaceOpen, setIsAddPlaceOpen] = useState(false);

  // Automatically open AddPlaceModal when tour is on add-place-modal-step
  useEffect(() => {
    if (isTourActive && currentStep?.id === 'add-place-modal-step') {
      setIsAddPlaceOpen(true);
    } else if (isTourActive && currentStep?.id !== 'add-place-modal-step' && isAddPlaceOpen) {
      setIsAddPlaceOpen(false);
    }
  }, [isTourActive, currentStep]);

  const [editingActivity, setEditingActivity] = useState<Activity | null>(null);
  const [activeBookingModal, setActiveBookingModal] = useState<{
    activityId: string;
    activityName: string;
    booking?: BookingDetails | null;
  } | null>(null);
  const [activeExpensePlace, setActiveExpensePlace] = useState<{
    dayNumber: number;
    activityId?: string;
    activityName?: string;
  } | null>(null);
  const [confirmDeleteActivity, setConfirmDeleteActivity] = useState<{ id: string; name: string } | null>(null);
  const [confirmDeleteBooking, setConfirmDeleteBooking] = useState<{ activityId: string; bookingId: string; name: string } | null>(null);
  const [selectedActivityId, setSelectedActivityId] = useState<string | null>(null);
  const [commuteSegments, setCommuteSegments] = useState<any[]>([]);
  const [movingAnim, setMovingAnim] = useState<{ activeId: string; partnerId: string; direction: 'up' | 'down' } | null>(null);

  const defaultSplit = getDefaultPartySplitCount(trip.partyType);

  const handleSaveExpense = (expenseData: Omit<TripExpense, 'id' | 'createdAt' | 'updatedAt'>) => {
    const newExp: TripExpense = {
      id: `exp-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      ...expenseData,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    const updatedExpenses = [newExp, ...(trip.expenses || [])];
    onUpdateTrip({
      ...trip,
      expenses: updatedExpenses,
      updatedAt: new Date().toISOString()
    });
    toast.success(`Logged ${formatCurrency(expenseData.amount, currency)} for ${expenseData.title}!`, 'Expense Added');
    setActiveExpensePlace(null);
  };

  // Draggable Map Width State
  const [mapWidth, setMapWidth] = useState<number>(() => {
    const saved = localStorage.getItem('roamcanvas_map_width');
    return saved ? parseInt(saved, 10) : 520;
  });
  const [isResizing, setIsResizing] = useState(false);

  useEffect(() => {
    localStorage.setItem('roamcanvas_map_width', mapWidth.toString());
  }, [mapWidth]);

  const handleStartResize = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    setIsResizing(true);
    const startX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const startWidth = mapWidth;

    const handleMove = (moveEvent: MouseEvent | TouchEvent) => {
      const currentX = 'touches' in moveEvent ? moveEvent.touches[0].clientX : moveEvent.clientX;
      const delta = startX - currentX;
      const minW = 320;
      const maxW = Math.max(minW, window.innerWidth - 420);
      const newWidth = Math.max(minW, Math.min(maxW, startWidth + delta));
      setMapWidth(newWidth);
    };

    const handleEnd = () => {
      setIsResizing(false);
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleEnd);
      window.removeEventListener('touchmove', handleMove);
      window.removeEventListener('touchend', handleEnd);
    };

    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleEnd);
    window.addEventListener('touchmove', handleMove);
    window.addEventListener('touchend', handleEnd);
  };

  const currentDay = useMemo(() => {
    return trip.days.find(d => d.dayNumber === selectedDayNumber) || trip.days[0];
  }, [trip.days, selectedDayNumber]);

  // Recalculate route commute distance & times when day activities change
  useEffect(() => {
    if (currentDay && currentDay.activities) {
      calculateDayRouteSegments(currentDay.activities).then(segments => {
        setCommuteSegments(segments);
      });
    }
  }, [currentDay?.activities]);

  // When the user edits any part of the plan, update the trip and set status to 'draft' if it was completed
  const handlePlanUpdate = (planUpdates: Partial<Trip>) => {
    onUpdateTrip({
      ...trip,
      ...planUpdates,
      status: 'draft',
      updatedAt: new Date().toISOString()
    });
  };

  const handleSaveActivity = (actData: Omit<Activity, 'id'>) => {
    if (editingActivity) {
      // Update existing activity
      const updatedDays = trip.days.map(d => {
        if (d.dayNumber === selectedDayNumber) {
          const updated = d.activities.map(a => a.id === editingActivity.id ? { ...a, ...actData } : a);
          return {
            ...d,
            activities: updated
          };
        }
        return d;
      });
      handlePlanUpdate({ days: updatedDays });
      setEditingActivity(null);
    } else {
      // Add new activity
      handleAddActivity(actData);
    }
  };

  const handleAddActivity = (newActData: Omit<Activity, 'id'>) => {
    const newActivity: Activity = {
      ...newActData,
      id: `act-${Date.now()}`
    };

    const updatedDays = trip.days.map(d => {
      if (d.dayNumber === selectedDayNumber) {
        return {
          ...d,
          activities: [...d.activities, newActivity]
        };
      }
      return d;
    });

    handlePlanUpdate({ days: updatedDays });
    setSelectedActivityId(newActivity.id);
  };

  const handleDeleteActivity = (actId: string) => {
    const updatedDays = trip.days.map(d => {
      if (d.dayNumber === selectedDayNumber) {
        return {
          ...d,
          activities: d.activities.filter(a => a.id !== actId)
        };
      }
      return d;
    });
    handlePlanUpdate({ days: updatedDays });
    if (selectedActivityId === actId) setSelectedActivityId(null);
  };

  const handleMoveActivity = (index: number, direction: 'up' | 'down') => {
    if (!currentDay) return;
    const activities = [...currentDay.activities];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= activities.length) return;

    const currentAct = activities[index];
    const partnerAct = activities[targetIndex];

    // Trigger subtle reordering animation
    setMovingAnim({
      activeId: currentAct.id,
      partnerId: partnerAct.id,
      direction
    });

    // Swap positions and also swap their timeOfDay so slot sequence (morning/afternoon/evening/night) stays intuitive
    const currentTimeOfDay = currentAct.timeOfDay;
    const partnerTimeOfDay = partnerAct.timeOfDay;

    activities[index] = { ...partnerAct, timeOfDay: currentTimeOfDay };
    activities[targetIndex] = { ...currentAct, timeOfDay: partnerTimeOfDay };

    const updatedDays = trip.days.map(d => {
      if (d.dayNumber === selectedDayNumber) {
        return { ...d, activities };
      }
      return d;
    });

    handlePlanUpdate({ days: updatedDays });

    // Clean up animation class after animation completes
    setTimeout(() => {
      setMovingAnim(null);
    }, 750);
  };

  const handleOptimizeCurrentDayRoute = () => {
    if (!currentDay || currentDay.activities.length < 2) return;

    const optimized = optimizeDayRoute(currentDay.activities);
    const updatedDays = trip.days.map(d => {
      if (d.dayNumber === selectedDayNumber) {
        return { ...d, activities: optimized };
      }
      return d;
    });

    handlePlanUpdate({ days: updatedDays });
    toast.success(`Day ${selectedDayNumber} stops reordered for minimal commute distance & travel time!`, 'Route Optimized');
  };

  const handleSaveBooking = (bookingData: BookingDetails) => {
    if (!activeBookingModal) return;
    const { activityId, booking } = activeBookingModal;

    const updatedDays = trip.days.map(d => {
      if (d.dayNumber === selectedDayNumber) {
        return {
          ...d,
          activities: d.activities.map(a => {
            if (a.id === activityId) {
              const currentBookings = getActivityBookings(a);
              let updatedBookings: BookingDetails[];

              if (booking && booking.id) {
                // Edit existing booking
                updatedBookings = currentBookings.map(b => b.id === booking.id ? bookingData : b);
              } else {
                // Add new booking
                const newBookingWithId: BookingDetails = {
                  ...bookingData,
                  id: bookingData.id || `bk-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`
                };
                updatedBookings = [...currentBookings, newBookingWithId];
              }

              return {
                ...a,
                booking: updatedBookings[0] || undefined,
                bookings: updatedBookings
              };
            }
            return a;
          })
        };
      }
      return d;
    });

    handlePlanUpdate({ days: updatedDays });
    setActiveBookingModal(null);
  };

  const handleRemoveBooking = () => {
    if (!activeBookingModal || !activeBookingModal.booking?.id) return;
    const { activityId, booking } = activeBookingModal;

    const updatedDays = trip.days.map(d => {
      if (d.dayNumber === selectedDayNumber) {
        return {
          ...d,
          activities: d.activities.map(a => {
            if (a.id === activityId) {
              const currentBookings = getActivityBookings(a);
              const updatedBookings = currentBookings.filter(b => b.id !== booking.id);
              return {
                ...a,
                booking: updatedBookings[0] || undefined,
                bookings: updatedBookings
              };
            }
            return a;
          })
        };
      }
      return d;
    });

    handlePlanUpdate({ days: updatedDays });
    setActiveBookingModal(null);
  };

  // Toggle status: party popper confetti fires ONLY when marking as completed
  const handleMarkComplete = () => {
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 }
    });
    onUpdateTrip({ ...trip, status: 'completed', updatedAt: new Date().toISOString() });
    onViewMemories();
  };

  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [editedTitle, setEditedTitle] = useState(trip.title);

  useEffect(() => {
    setEditedTitle(trip.title);
  }, [trip.title]);

  const handleSaveTitle = () => {
    const trimmed = editedTitle.trim();
    if (trimmed && trimmed !== trip.title) {
      onUpdateTrip({
        ...trip,
        title: trimmed,
        updatedAt: new Date().toISOString()
      });
      toast.success('Trip title updated!', 'Saved');
    }
    setIsEditingTitle(false);
  };

  const handleCancelTitleEdit = () => {
    setEditedTitle(trip.title);
    setIsEditingTitle(false);
  };

  return (
    <div
      className={`workspace-layout ${isResizing ? 'resizing' : ''} mobile-view-${mobileViewMode}`}
      style={{ '--map-pane-width': `${mapWidth}px` } as React.CSSProperties}
    >
      {/* Left Pane: Interactive Day Timeline */}
      <div className="planner-pane">
        {/* Status & All Trips Unified Banner (All Trips button in same line as Trip title & status) */}
        <div className="status-toggle-banner">
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.1rem', flexWrap: 'wrap', flex: 1, minWidth: 0 }}>
            {/* Highlighted Orange All Trips Button */}
            <button
              className="btn btn-sm btn-primary all-trips-btn"
              onClick={onNavigateLanding}
              title="Back to All Trips"
              aria-label="Back to All Trips"
            >
              <ArrowLeft size={16} />
              <span className="all-trips-btn-text">All Trips</span>
            </button>

            {/* Editable Trip Title with Small Edit Button in front */}
            {isEditingTitle ? (
              <div className="planner-trip-title-edit-form">
                <input
                  type="text"
                  className="input-field planner-title-input"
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
                >
                  <Check size={14} />
                  <span>Save</span>
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-secondary"
                  onClick={handleCancelTitleEdit}
                  title="Cancel"
                >
                  <X size={14} />
                </button>
              </div>
            ) : (
              <div className="planner-trip-title-display">
                <button
                  type="button"
                  className="planner-title-edit-btn"
                  onClick={() => {
                    setEditedTitle(trip.title);
                    setIsEditingTitle(true);
                  }}
                  title="Edit trip title"
                  aria-label="Edit trip title"
                >
                  <Edit3 size={14} />
                </button>
                <h2 className="planner-trip-heading" title={trip.title}>
                  {trip.title}
                </h2>
              </div>
            )}

            {/* Trip Status & Action Button */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <span style={{ fontSize: '0.92rem', color: 'var(--text-secondary)' }}>
                Trip status: <strong style={{ color: trip.status === 'completed' ? 'var(--accent-emerald)' : 'var(--text-primary)', textTransform: 'capitalize' }}>
                  {trip.status}
                </strong>
              </span>

              {trip.status === 'draft' && (
                <button
                  className="btn btn-sm btn-secondary"
                  onClick={handleMarkComplete}
                  title="Mark this trip as completed"
                >
                  <CheckCircle2 size={14} />
                  <span>Mark as Complete 🎉</span>
                </button>
              )}
            </div>
          </div>

          {trip.status === 'completed' && (
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <button className="btn btn-memory btn-sm" onClick={onViewMemories}>
                <Camera size={14} />
                <span>Trip Memories & Photos ✨</span>
              </button>
            </div>
          )}
        </div>

        {/* Tablet & Mobile View Switcher Tabs (Only shown on screens < 1024px) */}
        <div className="planner-mobile-view-tabs no-print">
          <button
            type="button"
            className={`planner-mobile-view-tab ${mobileViewMode === 'plan' ? 'active' : ''}`}
            onClick={() => setMobileViewMode('plan')}
          >
            <ListIcon size={15} />
            <span>Day Plan</span>
          </button>
          <button
            type="button"
            className={`planner-mobile-view-tab ${mobileViewMode === 'map' ? 'active' : ''}`}
            onClick={() => setMobileViewMode('map')}
          >
            <MapIcon size={15} />
            <span>Map View</span>
          </button>
        </div>

        {/* Day Selector Pills */}
        <div className="day-selector-bar" data-tour="day-selector-bar">
          {trip.days.map((day) => (
            <button
              key={day.dayNumber}
              className={`day-tab-btn ${selectedDayNumber === day.dayNumber ? 'active' : ''}`}
              onClick={() => {
                setSelectedDayNumber(day.dayNumber);
                setSelectedActivityId(null);
              }}
            >
              <span className="day-tab-number">Day {day.dayNumber}</span>
              <span className="day-tab-count">{day.activities.length} stops</span>
            </button>
          ))}
        </div>

        {/* Day Header Banner */}
        {currentDay && (
          <DayPhotoCollage
            dayNumber={currentDay.dayNumber}
            dayTitle={currentDay.title}
            dayTheme={currentDay.theme}
            activities={currentDay.activities}
            destination={trip.destination}
            tripCoverImage={trip.coverImage}
            daySpend={calculateDayExpenses(trip.expenses, selectedDayNumber, defaultSplit)}
          />
        )}

        {/* Add Place Primary CTA & Route Optimizer */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.75rem', gap: '0.75rem', flexWrap: 'wrap' }} data-tour="add-place-action">
          <button
            className="btn btn-primary btn-lg"
            onClick={() => {
              setEditingActivity(null);
              setIsAddPlaceOpen(true);
            }}
          >
            <Plus size={18} />
            <span>Add Place to Day {selectedDayNumber}</span>
          </button>

          {currentDay && currentDay.activities.length >= 2 && (
            <button
              type="button"
              className="btn btn-secondary btn-md"
              onClick={handleOptimizeCurrentDayRoute}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                borderColor: 'var(--accent-sunset)',
                color: 'var(--accent-sunset-light)',
                fontWeight: 700
              }}
              title="Mathematically reorder stops to minimize commute distance & avoid backtracking"
            >
              <Zap size={16} color="var(--accent-sunset)" />
              <span>Optimize Day Route</span>
            </button>
          )}
        </div>

        {/* Activities List with Commute Connectors */}
        {currentDay && currentDay.activities.length === 0 ? (
          <div style={{
            textAlign: 'center',
            padding: '3.5rem 2rem',
            background: 'var(--bg-surface)',
            border: '1px dashed var(--border-medium)',
            borderRadius: 'var(--radius-xl)'
          }}>
            <Sparkles size={32} color="#ff8b70" style={{ margin: '0 auto 0.75rem' }} />
            <h3 style={{ fontSize: '1.25rem', marginBottom: '0.4rem' }}>No places added for Day {selectedDayNumber} yet</h3>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
              Add must-visit spots, coffee breaks, scenic viewpoints or relaxing walks.
            </p>
            <button className="btn btn-primary" onClick={() => { setEditingActivity(null); setIsAddPlaceOpen(true); }}>
              <Plus size={16} />
              <span>Add First Place</span>
            </button>
          </div>
        ) : (
          <div className="activities-list">
            {currentDay?.activities.map((act, index) => {
              const commute = commuteSegments[index];
              const isSelected = act.id === selectedActivityId;
              const attachedBookings = getActivityBookings(act);

              // Calculate movement animation class
              let moveClass = '';
              if (movingAnim) {
                if (act.id === movingAnim.activeId) {
                  moveClass = movingAnim.direction === 'up' ? 'activity-moved-up' : 'activity-moved-down';
                } else if (act.id === movingAnim.partnerId) {
                  moveClass = movingAnim.direction === 'up' ? 'activity-moved-down' : 'activity-moved-up';
                }
              }

              return (
                <React.Fragment key={act.id}>
                  {/* Activity Card */}
                  <div
                    className={`activity-card ${isSelected ? 'selected' : ''} ${moveClass}`}
                    style={{
                      borderColor: isSelected ? 'var(--accent-sunset)' : 'var(--border-subtle)',
                      boxShadow: isSelected ? 'var(--shadow-glow)' : undefined
                    }}
                    onClick={() => setSelectedActivityId(act.id)}
                    {...(index === 0 ? { 'data-tour': 'first-activity-card' } : {})}
                  >
                    <div className="activity-card-main">
                      {/* Photo Thumbnail */}
                      <img
                        src={act.photoUrl || getRandomPlacePhoto(act.name, act.category)}
                        alt={act.name}
                        className="activity-photo"
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.src = getRandomPlacePhoto(act.name, act.category);
                        }}
                      />

                      {/* Content */}
                      <div className="activity-details">
                        <div className="activity-header">
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                            <span style={{
                              background: 'var(--accent-sunset)',
                              color: '#ffffff',
                              width: '26px',
                              height: '26px',
                              borderRadius: '50%',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '13px',
                              fontWeight: '800'
                            }}>
                              {index + 1}
                            </span>
                            <h3 className="activity-title">{act.name}</h3>
                          </div>

                          {/* Reorder, Edit, and Delete Actions */}
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                            <button
                              className="counter-btn"
                              style={{ width: '32px', height: '32px' }}
                              onClick={(e) => { e.stopPropagation(); handleMoveActivity(index, 'up'); }}
                              disabled={index === 0}
                              title="Move Up"
                            >
                              <ChevronUp size={16} />
                            </button>
                            <button
                              className="counter-btn"
                              style={{ width: '32px', height: '32px' }}
                              onClick={(e) => { e.stopPropagation(); handleMoveActivity(index, 'down'); }}
                              disabled={index === currentDay.activities.length - 1}
                              title="Move Down"
                            >
                              <ChevronDown size={16} />
                            </button>
                            {/* View on Google Maps Link Button */}
                            <a
                              href={act.googleMapsUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(act.name + ', ' + act.locationName)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="counter-btn"
                              style={{ width: '32px', height: '32px', color: '#60a5fa', textDecoration: 'none' }}
                              onClick={(e) => e.stopPropagation()}
                              title={`View ${act.name} on Google Maps`}
                            >
                              <ExternalLink size={15} />
                            </a>
                            {/* Edit Activity Button */}
                            <button
                              className="counter-btn"
                              style={{ width: '32px', height: '32px', color: 'var(--accent-sunset-light)' }}
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingActivity(act);
                                setIsAddPlaceOpen(true);
                              }}
                              title="Edit Experience / Place"
                            >
                              <Edit3 size={15} />
                            </button>
                            <button
                              className="counter-btn"
                              style={{ width: '32px', height: '32px', color: '#f43f5e' }}
                              onClick={(e) => {
                                e.stopPropagation();
                                setConfirmDeleteActivity({ id: act.id, name: act.name });
                              }}
                              title="Remove Place"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </div>

                        {/* Badges - Time of day, Total duration, and Placewise Spend Per Person */}
                        {(() => {
                          const actSpend = calculateActivityExpenses(trip.expenses, act.id, defaultSplit);
                          const timeIcons: Record<string, string> = {
                            morning: '🌅',
                            afternoon: '☀️',
                            evening: '🌆',
                            night: '🌙'
                          };
                          const tKey = (act.timeOfDay || 'morning').toLowerCase();
                          const timeLabel = tKey.charAt(0).toUpperCase() + tKey.slice(1);

                          return (
                            <div className="activity-badges" style={{ marginBottom: '0.45rem', display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                              {act.rating && (
                                <span style={{ background: 'rgba(234, 179, 8, 0.15)', color: '#fbbf24', fontSize: '0.74rem', padding: '2px 7px', borderRadius: '4px', display: 'inline-flex', alignItems: 'center', gap: '3px', fontWeight: 700 }}>
                                  <Star size={11} fill="#fbbf24" color="#fbbf24" /> {act.rating}
                                </span>
                              )}
                              {act.placeType && (
                                <span style={{ background: 'rgba(255, 255, 255, 0.06)', color: 'var(--text-secondary)', fontSize: '0.74rem', padding: '2px 7px', borderRadius: '4px', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                                  📍 {act.placeType}
                                </span>
                              )}
                              <span style={{ background: 'rgba(255, 255, 255, 0.06)', color: 'var(--text-secondary)', fontSize: '0.74rem', padding: '2px 7px', borderRadius: '4px', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                                <span>{timeIcons[tKey] || '🕒'}</span> {timeLabel}
                              </span>
                              <span style={{ background: 'rgba(255, 255, 255, 0.06)', color: 'var(--text-secondary)', fontSize: '0.74rem', padding: '2px 7px', borderRadius: '4px', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                                ⏱️ {formatDurationHours(act.durationMinutes)}
                              </span>
                              {actSpend.perPerson > 0 && (
                                <span
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '0.3rem',
                                    background: 'rgba(16, 185, 129, 0.14)',
                                    border: '1px solid rgba(16, 185, 129, 0.4)',
                                    color: 'var(--accent-emerald)',
                                    fontWeight: 700,
                                    fontSize: '0.74rem',
                                    padding: '2px 7px',
                                    borderRadius: '4px'
                                  }}
                                  title={`Total spent at this place: ${formatCurrency(actSpend.total, currency)} (${formatCurrency(actSpend.perPerson, currency)} per person)`}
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

                        {/* Attached Bookings & Logistics Entries List */}
                        {attachedBookings.map((bk, bkIdx) => {
                          const hasDetails = Boolean(bk.bookingUrl || bk.attachmentName || bk.notes);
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
                            <div key={bk.id || bkIdx} className="booking-accordion" data-tour="attached-booking-badge">
                              {/* Row 1: Title, Icon, Check-in/out Timing & Action Buttons */}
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

                                <div className="booking-actions-row">
                                  <button
                                    type="button"
                                    className="btn btn-sm"
                                    style={{ color: 'var(--accent-emerald)', background: 'transparent', padding: '0.1rem 0.35rem', border: 'none', cursor: 'pointer', fontWeight: 700, fontSize: '0.74rem' }}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setActiveBookingModal({ activityId: act.id, activityName: act.name, booking: bk });
                                    }}
                                  >
                                    Edit
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-sm"
                                    style={{ color: '#f43f5e', background: 'transparent', padding: '0.1rem 0.35rem', border: 'none', cursor: 'pointer' }}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setConfirmDeleteBooking({
                                        activityId: act.id,
                                        bookingId: bk.id || '',
                                        name: bk.providerName || bk.type.toUpperCase()
                                      });
                                    }}
                                    title="Remove this booking"
                                  >
                                    <Trash2 size={12} />
                                  </button>
                                </div>
                              </div>

                              {/* Row 2: Reservation Link, Trimmed Attachment, and Notes */}
                              {hasDetails && (
                                <div className="booking-details-bar">
                                  {bk.bookingUrl && (
                                    <a
                                      href={bk.bookingUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="booking-link-pill"
                                      onClick={(e) => e.stopPropagation()}
                                      title={`Open ${bk.bookingUrl}`}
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
                                        onClick={(e) => e.stopPropagation()}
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

                        {/* Bottom Action & Placewise Spend Bar (Synchronized Buttons) */}
                        <div style={{ marginTop: '0.55rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.65rem', paddingTop: '0.5rem', borderTop: '1px solid var(--border-subtle)' }}>
                          {/* Attach Booking Button */}
                          <button
                            type="button"
                            className="btn btn-sm btn-secondary"
                            style={{
                              fontSize: '0.76rem',
                              padding: '0.28rem 0.75rem',
                              borderRadius: 'var(--radius-full)',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.35rem',
                              fontWeight: 700
                            }}
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveBookingModal({ activityId: act.id, activityName: act.name, booking: null });
                            }}
                          >
                            <Plus size={12} />
                            <span>Attach Booking</span>
                          </button>

                          {/* Add Expense Button */}
                          <button
                            type="button"
                            className="btn btn-sm btn-secondary"
                            style={{
                              fontSize: '0.76rem',
                              padding: '0.28rem 0.75rem',
                              borderRadius: 'var(--radius-full)',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.35rem',
                              fontWeight: 700
                            }}
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveExpensePlace({
                                dayNumber: selectedDayNumber,
                                activityId: act.id,
                                activityName: act.name
                              });
                            }}
                            title="Add an expense for this place"
                          >
                            <Plus size={12} />
                            <span>Add expense</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Route Segment Connector between activities */}
                  {index < currentDay.activities.length - 1 && commute && (
                    <div className="route-connector">
                      <div className="route-commute-badge">
                        <Navigation size={14} />
                        <span>🚗 ~{commute.distanceKm} km • {commute.durationMinutes} mins commute</span>
                      </div>
                    </div>
                  )}
                </React.Fragment>
              );
            })}
          </div>
        )}
      </div>

      {/* Draggable Resizer Divider Bar */}
      <div
        className={`workspace-resizer ${isResizing ? 'active' : ''}`}
        onMouseDown={handleStartResize}
        onTouchStart={handleStartResize}
        title="Drag left/right to resize map width"
      >
        <div className="resizer-handle-pill">
          <GripVertical size={13} />
        </div>
      </div>

      {/* Right Pane: Interactive Map */}
      <div className="map-pane" data-tour="map-container">
        {/* Mobile Map Header Bar with Day Plan / Map View button group */}
        <div className="planner-mobile-map-header no-print">
          <div className="planner-mobile-view-tabs" style={{ display: 'flex', margin: 0, width: '100%', maxWidth: '380px' }}>
            <button
              type="button"
              className={`planner-mobile-view-tab ${mobileViewMode === 'plan' ? 'active' : ''}`}
              onClick={() => setMobileViewMode('plan')}
            >
              <ListIcon size={15} />
              <span>Day Plan</span>
            </button>
            <button
              type="button"
              className={`planner-mobile-view-tab ${mobileViewMode === 'map' ? 'active' : ''}`}
              onClick={() => setMobileViewMode('map')}
            >
              <MapIcon size={15} />
              <span>Map View</span>
            </button>
          </div>
        </div>

        <MapView
          centerCoordinates={trip.centerCoordinates}
          activities={currentDay?.activities || []}
          selectedActivityId={selectedActivityId}
          onSelectActivity={(id) => setSelectedActivityId(id)}
        />
      </div>

      {/* Floating View Switcher Button (Only on mobile / tablet < 1024px) */}
      <button
        className="planner-floating-view-btn no-print"
        onClick={() => setMobileViewMode(mobileViewMode === 'plan' ? 'map' : 'plan')}
        type="button"
        title={mobileViewMode === 'plan' ? 'View Map & Route' : 'Back to Day Plan'}
        aria-label="Toggle between Day Plan and Route Map"
      >
        {mobileViewMode === 'plan' ? (
          <>
            <MapIcon size={18} />
            <span>Map & Route</span>
          </>
        ) : (
          <>
            <ListIcon size={18} />
            <span>Day Plan</span>
          </>
        )}
      </button>

      {/* Add / Edit Place Modal */}
      {isAddPlaceOpen && (
        <AddPlaceModal
          isOpen={isAddPlaceOpen}
          dayNumber={selectedDayNumber}
          destination={trip.destination}
          centerCoordinates={trip.centerCoordinates}
          existingDayActivities={currentDay?.activities || []}
          initialActivity={editingActivity}
          onAddActivity={handleSaveActivity}
          onClose={() => {
            setIsAddPlaceOpen(false);
            setEditingActivity(null);
          }}
        />
      )}

      {/* Booking Details Modal */}
      {activeBookingModal && (
        <BookingModal
          isOpen={!!activeBookingModal}
          activityName={activeBookingModal.activityName}
          existingBooking={activeBookingModal.booking}
          onSaveBooking={handleSaveBooking}
          onRemoveBooking={handleRemoveBooking}
          onClose={() => setActiveBookingModal(null)}
        />
      )}

      {/* Confirm Delete Activity Modal */}
      {confirmDeleteActivity && (
        <ConfirmModal
          isOpen={!!confirmDeleteActivity}
          title="Remove Experience / Place"
          message={
            <>
              Are you sure you want to remove <strong>"{confirmDeleteActivity.name}"</strong> from Day {selectedDayNumber}?
            </>
          }
          confirmText="Remove Place"
          variant="danger"
          onConfirm={() => {
            handleDeleteActivity(confirmDeleteActivity.id);
            setConfirmDeleteActivity(null);
          }}
          onClose={() => setConfirmDeleteActivity(null)}
        />
      )}

      {/* Confirm Delete Booking Modal */}
      {confirmDeleteBooking && (
        <ConfirmModal
          isOpen={!!confirmDeleteBooking}
          title="Remove Booking / Logistics"
          message={
            <>
              Are you sure you want to remove this attached booking entry (<strong>{confirmDeleteBooking.name}</strong>)?
            </>
          }
          confirmText="Remove Booking"
          variant="danger"
          onConfirm={() => {
            const { activityId, bookingId } = confirmDeleteBooking;
            const updatedDays = trip.days.map(d => {
              if (d.dayNumber === selectedDayNumber) {
                return {
                  ...d,
                  activities: d.activities.map(a => {
                    if (a.id === activityId) {
                      const remaining = getActivityBookings(a).filter(b => b.id !== bookingId);
                      return {
                        ...a,
                        booking: remaining[0] || undefined,
                        bookings: remaining
                      };
                    }
                    return a;
                  })
                };
              }
              return d;
            });
            handlePlanUpdate({ days: updatedDays });
            setConfirmDeleteBooking(null);
          }}
          onClose={() => setConfirmDeleteBooking(null)}
        />
      )}
      {/* Log Expense Modal (Pre-populated for specific activity/day) */}
      {activeExpensePlace && (
        <ExpenseModal
          isOpen={!!activeExpensePlace}
          trip={trip}
          defaultDayNumber={activeExpensePlace.dayNumber}
          defaultActivityId={activeExpensePlace.activityId}
          onSave={handleSaveExpense}
          onClose={() => setActiveExpensePlace(null)}
        />
      )}
    </div>
  );
};
