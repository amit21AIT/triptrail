import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Search,
  Plus,
  MapPin,
  Clock,
  Sparkles,
  Loader2,
  Copy,
  Check,
  Compass,
  Tag,
  Hourglass,
  FileText,
  Upload,
  Trash2,
  Image as ImageIcon
} from 'lucide-react';
import { type Activity, type ActivityCategory, type TimeOfDay, formatDurationHours } from '../types/trip';
import { searchPlacesAutocomplete } from '../services/geocoding';
import type { PlaceSuggestion } from '../services/geocoding';
import {
  getRandomPlacePhoto,
  type CuratedPOI
} from '../services/destinationsData';
import { processProfileImageFile } from '../services/timezoneUtils';
import { fetchRealPlacePhoto, buildGoogleMapsUrl, getContextualFamousPlaces } from '../services/photoAndMapsService';
import { useToast } from './Toast';
import { CustomDropdown } from './common/CustomDropdown';

function getCategoryEmoji(category: string): string {
  switch (category) {
    case 'culture': return '🏛️';
    case 'sightseeing': return '📍';
    case 'nature': return '🌿';
    case 'adventure': return '🥾';
    case 'food': return '🍽️';
    case 'wellness': return '🧘';
    case 'shopping': return '🛍️';
    case 'stay': return '🏨';
    default: return '✨';
  }
}

interface AddPlaceModalProps {
  isOpen: boolean;
  dayNumber: number;
  destination: string;
  centerCoordinates: [number, number];
  existingDayActivities?: Activity[];
  initialActivity?: Activity | null;
  onAddActivity: (activity: Omit<Activity, 'id'>) => void;
  onClose: () => void;
}

export const AddPlaceModal: React.FC<AddPlaceModalProps> = ({
  isOpen,
  dayNumber,
  destination,
  centerCoordinates,
  existingDayActivities = [],
  initialActivity,
  onAddActivity,
  onClose
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<PlaceSuggestion[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedPoiName, setSelectedPoiName] = useState<string | null>(null);
  const [isLocationCopied, setIsLocationCopied] = useState(false);

  // Form State
  const [name, setName] = useState('');
  const [locationName, setLocationName] = useState('');
  const [coordinates, setCoordinates] = useState<[number, number]>(centerCoordinates);
  const [category, setCategory] = useState<ActivityCategory>('sightseeing');
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('morning');
  const [durationMinutes, setDurationMinutes] = useState<number>(90);
  const [notes, setNotes] = useState('');
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const toast = useToast();

  // Contextual reference for Criterion 1 vs Criterion 2
  const isDayEmpty = !existingDayActivities || existingDayActivities.length === 0;
  const lastActivity = !isDayEmpty ? existingDayActivities[existingDayActivities.length - 1] : null;
  const referenceCoords = lastActivity ? lastActivity.coordinates : centerCoordinates;

  const [famousPlaces, setFamousPlaces] = useState<(CuratedPOI & { distanceKm?: number })[]>([]);
  const [_isLoadingFamous, setIsLoadingFamous] = useState(false);

  // Sync form state when editing an existing activity or resetting
  useEffect(() => {
    if (initialActivity) {
      setName(initialActivity.name);
      setLocationName(initialActivity.locationName);
      setCoordinates(initialActivity.coordinates);
      setCategory(initialActivity.category);
      setTimeOfDay(initialActivity.timeOfDay);
      setDurationMinutes(initialActivity.durationMinutes);
      setNotes(initialActivity.notes || '');
      setUploadedImage(initialActivity.photoUrl || null);
      setSelectedPoiName(initialActivity.name);
    } else {
      setName('');
      setLocationName('');
      setCoordinates(referenceCoords);
      setCategory('sightseeing');
      setTimeOfDay('morning');
      setDurationMinutes(90);
      setNotes('');
      setUploadedImage(null);
      setSelectedPoiName(null);
    }
  }, [initialActivity, isOpen, referenceCoords[0], referenceCoords[1]]);

  // Load contextual famous places based on Criteria 1 and 2
  useEffect(() => {
    if (!isOpen) return;
    let isCancelled = false;
    setIsLoadingFamous(true);

    const existingNames = existingDayActivities.map(a => a.name);
    getContextualFamousPlaces(destination, referenceCoords, existingNames, isDayEmpty)
      .then(res => {
        if (!isCancelled) {
          setFamousPlaces(res);
        }
      })
      .catch(() => {
        if (!isCancelled) setFamousPlaces([]);
      })
      .finally(() => {
        if (!isCancelled) setIsLoadingFamous(false);
      });

    return () => { isCancelled = true; };
  }, [isOpen, destination, referenceCoords[0], referenceCoords[1], isDayEmpty, existingDayActivities.length]);

  // Real-time debounced search with cancelable abort controller
  useEffect(() => {
    if (!searchQuery.trim() || searchQuery.trim().length < 2) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    const abortController = new AbortController();

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const results = await searchPlacesAutocomplete(searchQuery, {
          destinationContext: destination,
          centerCoordinates: referenceCoords,
          signal: abortController.signal
        });
        if (!abortController.signal.aborted) {
          setSearchResults(results);
        }
      } catch (err: any) {
        if (err.name !== 'AbortError') {
          console.error('AddPlace search error:', err);
        }
      } finally {
        if (!abortController.signal.aborted) {
          setIsSearching(false);
        }
      }
    }, 400);

    return () => {
      clearTimeout(timer);
      abortController.abort();
    };
  }, [searchQuery, destination, referenceCoords[0], referenceCoords[1]]);

  if (!isOpen) return null;

  const handleSelectSearchResult = async (res: PlaceSuggestion) => {
    setName(res.name);
    setLocationName(res.locationName);
    setCoordinates(res.coordinates);
    setCategory(res.category);
    if (res.durationMinutes) setDurationMinutes(res.durationMinutes);
    if (res.timeOfDay) setTimeOfDay(res.timeOfDay);
    if (res.description) setNotes(res.description);
    setSelectedPoiName(res.name);
    setSearchResults([]);
    setSearchQuery('');

    // Fetch verified real landmark photo from Wikipedia / Wikimedia
    const realPhoto = await fetchRealPlacePhoto(res.name, res.locationName || destination, res.category);
    setUploadedImage(realPhoto || res.photoUrl || null);
  };

  const handleSelectFamousPOI = async (poi: CuratedPOI) => {
    setName(poi.name);
    setLocationName(poi.locationName);
    setCoordinates([poi.lat, poi.lng]);
    setCategory(poi.category);
    setTimeOfDay(poi.timeOfDay || 'morning');
    setDurationMinutes(poi.durationMinutes || 90);
    setNotes(poi.description || '');
    setSelectedPoiName(poi.name);

    // Fetch verified real landmark photo from Wikipedia / Wikimedia
    const realPhoto = await fetchRealPlacePhoto(poi.name, poi.locationName || destination, poi.category);
    setUploadedImage(realPhoto || poi.photoUrl || null);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessingImage(true);
    try {
      const dataUrl = await processProfileImageFile(file);
      setUploadedImage(dataUrl);
      toast.success('Custom photo attached for this place!', 'Photo Uploaded');
    } catch (err: any) {
      toast.error(err?.message || 'Failed to process image');
    } finally {
      setIsProcessingImage(false);
    }
  };

  const handleRemoveUploadedImage = () => {
    setUploadedImage(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    toast.info('Reverted to automatic place scenic placeholder image.');
  };

  const handleCopyLocation = async () => {
    // Generate full Google Maps search/location URL
    let googleMapsUrl = '';
    if (coordinates && (coordinates[0] !== 0 || coordinates[1] !== 0)) {
      googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${coordinates[0]},${coordinates[1]}`;
    } else {
      const placeQuery = [name.trim(), locationName.trim() || destination].filter(Boolean).join(', ');
      googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(placeQuery)}`;
    }

    try {
      await navigator.clipboard.writeText(googleMapsUrl);
      setIsLocationCopied(true);
      toast.success('Google Maps location copied to clipboard!', 'Location Copied');
      setTimeout(() => setIsLocationCopied(false), 2000);
    } catch {
      toast.info(`Google Maps: ${googleMapsUrl}`);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalName = name.trim() || (initialActivity ? initialActivity.name : `Experience ${dayNumber}`);
    const finalDuration = durationMinutes > 0 ? durationMinutes : 60;
    // If image is uploaded by the user, use that image; otherwise use the automatic scenic photo placeholder
    const finalPhoto = uploadedImage || getRandomPlacePhoto(finalName, category);

    const googleMapsUrl = buildGoogleMapsUrl(finalName, locationName.trim() || destination, coordinates);

    onAddActivity({
      name: finalName,
      locationName: locationName.trim() || destination,
      category,
      coordinates,
      durationMinutes: finalDuration,
      timeOfDay,
      notes: notes.trim(),
      photoUrl: finalPhoto,
      googleMapsUrl,
      bookings: initialActivity?.bookings,
      booking: initialActivity?.booking,
      costEstimate: initialActivity?.costEstimate
    });

    toast.success(initialActivity ? `Updated "${finalName}"!` : `Added "${finalName}" to Day ${dayNumber}!`);

    // Reset & Close
    setName('');
    setLocationName('');
    setNotes('');
    setUploadedImage(null);
    setSelectedPoiName(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    onClose();
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-content" style={{ maxWidth: '680px', maxHeight: '92vh', display: 'flex', flexDirection: 'column' }} data-tour="add-place-modal">
        <div className="modal-header">
          <div>
            <h2 style={{ fontSize: '1.35rem', marginBottom: '0.2rem' }}>
              {initialActivity ? 'Edit Place' : `Add Place to Day ${dayNumber}`}
            </h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              {initialActivity
                ? `Update place details, planned activities & tips for ${initialActivity.name}`
                : <>Search real-time locations or handpick must-visit spots in <strong>{destination}</strong></>}
            </p>
          </div>
          <button className="modal-close-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div style={{ padding: '1.5rem 1.75rem', overflowY: 'auto' }}>
          {/* Universal Live Places Search Bar */}
          <div className="form-group" style={{ marginBottom: '1.15rem', position: 'relative' }}>
            <label className="form-label">
              <Search size={14} /> Universal Search (Attraction, Restaurant, Cafe, Park, Nightclub...)
            </label>
            <div className="input-wrapper">
              {isSearching ? (
                <Loader2 className="input-icon animate-spin" size={18} color="var(--accent-sunset)" />
              ) : (
                <Search className="input-icon" size={18} />
              )}
              <input
                type="text"
                className="input-field"
                placeholder={`Search any spot in ${destination} (e.g. cafe, restaurant, park, club, viewpoint)...`}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                autoComplete="off"
              />
            </div>

            {/* Live Autocomplete Results */}
            {searchResults.length > 0 && (
              <div className="autocomplete-dropdown" style={{ position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 100, maxHeight: '320px' }}>
                <div style={{ padding: '0.4rem 0.6rem 0.2rem', fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Live Search Highlights in {destination}:
                </div>
                {searchResults.map((res) => (
                  <div
                    key={res.id}
                    className="autocomplete-item"
                    onClick={() => handleSelectSearchResult(res)}
                    style={{ alignItems: 'flex-start' }}
                  >
                    <div className={`autocomplete-icon-badge cat-${res.category}`}>
                      {getCategoryEmoji(res.category)}
                    </div>
                    <div className="autocomplete-info" style={{ flex: 1 }}>
                      <div className="autocomplete-name" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                        <span>{res.name}</span>
                        {res.vibeTag && (
                          <span style={{ fontSize: '0.68rem', color: '#ff8b70', fontWeight: 600, background: 'rgba(255,139,112,0.12)', padding: '1px 6px', borderRadius: '4px' }}>
                            {res.vibeTag}
                          </span>
                        )}
                      </div>
                      <div className="autocomplete-location" style={{ marginTop: '2px' }}>{res.locationName}</div>
                      {res.description && (
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '3px', lineHeight: 1.3, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                          {res.description}
                        </div>
                      )}
                    </div>
                    <span className="badge badge-category" style={{ fontSize: '0.72rem', textTransform: 'capitalize', alignSelf: 'center' }}>
                      {res.category}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Famous Places & Must-Visit Highlights in Destination or Nearby */}
          {famousPlaces.length > 0 && (
            <div className="famous-places-container">
              <div className="famous-places-header">
                <div className="famous-places-title">
                  <Sparkles size={13} color="#ff8b70" />
                  <span>
                    {isDayEmpty
                      ? `Famous in ${destination}`
                      : `Famous Places near ${lastActivity?.name || 'today\'s stops'}`}
                  </span>
                </div>
                <span className="famous-places-hint">
                  {isDayEmpty ? 'Tap to auto-fill' : 'Sorted by distance'}
                </span>
              </div>

              <div className="famous-places-grid">
                {famousPlaces.map((poi) => (
                  <div
                    key={poi.name}
                    className={`famous-place-card ${selectedPoiName === poi.name ? 'active' : ''}`}
                    onClick={() => handleSelectFamousPOI(poi)}
                    title={poi.name}
                  >
                    <div className="famous-place-name">{poi.name}</div>
                    <div className="famous-place-meta">
                      <span className="famous-badge">{poi.category}</span>
                      {typeof poi.distanceKm === 'number' && (
                        <span style={{ fontSize: '0.68rem', color: 'var(--accent-sunset-light)', fontWeight: 600 }}>
                          {poi.distanceKm} km
                        </span>
                      )}
                      <span>{formatDurationHours(poi.durationMinutes)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Place Details Form */}
          <form onSubmit={handleSubmit} noValidate>
            <div className="modal-form-grid-2">
              <div className="form-group">
                <label className="form-label" style={{ minHeight: '22px', display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.45rem' }}>
                  <MapPin size={14} color="var(--accent-sunset)" /> Place Name
                </label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. Sinhagad Fort, Louvre Museum, Arashiyama..."
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  style={{ paddingLeft: '1rem' }}
                />
              </div>

              <div className="form-group">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', minHeight: '22px', marginBottom: '0.45rem' }}>
                  <label className="form-label" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <Compass size={14} color="var(--accent-azure)" /> Location / Address
                  </label>
                  {!locationName && (
                    <button
                      type="button"
                      onClick={() => setLocationName(destination)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--accent-sunset)',
                        fontSize: '0.74rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        padding: 0
                      }}
                    >
                      + Use {destination}
                    </button>
                  )}
                </div>
                <div className="input-wrapper" style={{ position: 'relative' }}>
                  <MapPin className="input-icon" size={16} />
                  <input
                    type="text"
                    className="input-field"
                    placeholder="Neighborhood, district, or landmark"
                    value={locationName}
                    onChange={(e) => setLocationName(e.target.value)}
                    style={{ paddingRight: '2.8rem' }}
                  />
                  <button
                    type="button"
                    className={`input-copy-action-btn ${isLocationCopied ? 'copied' : ''}`}
                    onClick={handleCopyLocation}
                    title={isLocationCopied ? "Copied Google Maps link!" : "Copy Google Maps location link"}
                    aria-label="Copy Google Maps location link"
                  >
                    {isLocationCopied ? <Check size={15} /> : <Copy size={15} />}
                  </button>
                </div>
              </div>
            </div>

            <div className="modal-form-grid-3">
              <div className="form-group">
                <label className="form-label" style={{ minHeight: '22px', display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.45rem' }}>
                  <Tag size={13} color="var(--accent-gold)" /> Category
                </label>
                <CustomDropdown<ActivityCategory>
                  options={[
                    { value: 'sightseeing', label: 'Sightseeing & Landmark', icon: '🏛️' },
                    { value: 'food', label: 'Restaurant / Cafe / Food', icon: '🍽️' },
                    { value: 'nature', label: 'Park / Beach / Nature', icon: '🌿' },
                    { value: 'culture', label: 'Nightclub / Nightlife / Culture', icon: '🌙' },
                    { value: 'wellness', label: 'Wellness & Spa', icon: '🧘' },
                    { value: 'adventure', label: 'Adventure & Sport', icon: '🥾' },
                    { value: 'shopping', label: 'Shopping & Market', icon: '🛍️' },
                    { value: 'stay', label: 'Hotel / Stay', icon: '🏨' },
                  ]}
                  value={category}
                  onChange={(val) => setCategory(val)}
                  minWidth="100%"
                />
              </div>

              <div className="form-group">
                <label className="form-label" style={{ minHeight: '22px', display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.45rem' }}>
                  <Clock size={13} color="var(--accent-sunset)" /> Time of Day
                </label>
                <CustomDropdown<TimeOfDay>
                  options={[
                    { value: 'morning', label: 'Morning', icon: '🌅' },
                    { value: 'afternoon', label: 'Afternoon', icon: '☀️' },
                    { value: 'evening', label: 'Evening', icon: '🌇' },
                    { value: 'night', label: 'Night', icon: '🌙' },
                  ]}
                  value={timeOfDay}
                  onChange={(val) => setTimeOfDay(val)}
                  minWidth="100%"
                />
              </div>

              <div className="form-group">
                <label className="form-label" style={{ minHeight: '22px', display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.45rem' }}>
                  <Hourglass size={13} color="var(--accent-emerald)" /> Time at Place (Mins)
                </label>
                <input
                  type="number"
                  className="input-field"
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(parseInt(e.target.value) || 60)}
                  style={{ paddingLeft: '1rem' }}
                />
              </div>
            </div>

            {/* Image Upload (Optional) Section */}
            <div className="form-group" style={{ marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', minHeight: '22px', marginBottom: '0.45rem' }}>
                <label className="form-label" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <ImageIcon size={13} color="var(--accent-sunset)" /> Place Image (Optional)
                </label>
                {uploadedImage && (
                  <span style={{ fontSize: '0.72rem', color: 'var(--accent-emerald)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    <Check size={12} /> Custom Image Uploaded
                  </span>
                )}
              </div>

              <input
                type="file"
                ref={fileInputRef}
                accept="image/*"
                style={{ display: 'none' }}
                onChange={handleFileUpload}
              />

              {uploadedImage ? (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.65rem 0.85rem',
                    background: 'var(--bg-surface-elevated)',
                    border: '1px solid rgba(16, 185, 129, 0.4)',
                    borderRadius: 'var(--radius-md)',
                    gap: '0.85rem'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <img
                      src={uploadedImage}
                      alt="Uploaded Preview"
                      style={{
                        width: '46px',
                        height: '46px',
                        borderRadius: 'var(--radius-md)',
                        objectFit: 'cover',
                        border: '1px solid var(--border-medium)',
                        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.25)'
                      }}
                      onError={(e) => {
                        e.currentTarget.src = getRandomPlacePhoto(name || destination, category);
                      }}
                    />
                    <div>
                      <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                        Custom Photo Uploaded
                      </div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                        Will be used across Trip Canvas & Itinerary Magazine
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isProcessingImage}
                      style={{ fontSize: '0.75rem', padding: '0.35rem 0.65rem' }}
                    >
                      <Upload size={12} />
                      <span>Change</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={handleRemoveUploadedImage}
                      style={{ fontSize: '0.75rem', padding: '0.35rem 0.5rem', color: 'var(--text-muted)' }}
                      title="Remove custom photo and use automatic scenic placeholder"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.75rem 1rem',
                    background: 'var(--bg-surface-elevated)',
                    border: '1.5px dashed var(--border-medium)',
                    borderRadius: 'var(--radius-md)',
                    cursor: 'pointer',
                    transition: 'all var(--transition-fast)'
                  }}
                  className="image-upload-zone"
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div
                      style={{
                        width: '38px',
                        height: '38px',
                        borderRadius: 'var(--radius-md)',
                        background: 'rgba(255, 107, 74, 0.12)',
                        border: '1px solid rgba(255, 107, 74, 0.25)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'var(--accent-sunset)'
                      }}
                    >
                      {isProcessingImage ? (
                        <Loader2 className="animate-spin" size={16} />
                      ) : (
                        <Upload size={16} />
                      )}
                    </div>
                    <div>
                      <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                        Upload Custom Photo (Optional)
                      </div>
                      <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                        Click to browse image. If skipped, an automatic scenic placeholder will be used.
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ fontSize: '0.74rem', padding: '0.3rem 0.75rem', pointerEvents: 'none' }}
                  >
                    Browse...
                  </button>
                </div>
              )}
            </div>

            {/* Description & Activities */}
            <div className="form-group" style={{ marginBottom: '1.25rem' }}>
              <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.35rem', fontSize: '0.78rem' }}>
                <FileText size={13} color="var(--text-secondary)" /> Notes & Planned Activities (Optional)
              </label>
              <textarea
                className="input-field"
                rows={2}
                placeholder="Key activities, best time to visit, tickets info..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                style={{ padding: '0.55rem 0.85rem', resize: 'vertical', fontSize: '0.82rem' }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
              <button type="button" className="btn btn-secondary" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                {initialActivity ? <Check size={16} /> : <Plus size={16} />}
                <span>{initialActivity ? 'Save Changes' : `Add Place to Day ${dayNumber}`}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
