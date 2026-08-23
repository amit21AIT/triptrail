import React, { useState, useRef } from 'react';
import {
  Upload,
  Plus,
  Edit3,
  Printer,
  X,
  ArrowLeft,
  Sparkles,
  CheckCircle2,
  Image as ImageIcon,
  Link as LinkIcon,
  Share2,
  Globe,
  Lock
} from 'lucide-react';
import type { Trip, DayMemory, MemoryPhoto } from '../types/trip';
import { useToast } from './Toast';

interface TripMemoriesViewProps {
  trip: Trip;
  onUpdateTrip: (updatedTrip: Trip) => void;
  onNavigatePlanner: () => void;
  onNavigateLanding: () => void;
  onToggleTripStatus?: (newStatus: 'draft' | 'completed') => void;
  onPrintMemories: () => void;
  onOpenShareModal?: () => void;
}

const MAX_PHOTOS_PER_DAY = 10;

export const TripMemoriesView: React.FC<TripMemoriesViewProps> = ({
  trip,
  onUpdateTrip,
  onNavigatePlanner,
  onNavigateLanding,
  onToggleTripStatus,
  onPrintMemories,
  onOpenShareModal
}) => {
  const toast = useToast();
  const isMemoriesPublic = Boolean(trip.isMemoriesPublic);
  const [activeUploadDayNum, setActiveUploadDayNum] = useState<number | null>(null);
  const [quickPhotoUrl, setQuickPhotoUrl] = useState('');
  const [quickCaption, setQuickCaption] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Initialize day memories
  const memories: DayMemory[] = trip.memories || trip.days.map(d => ({
    dayNumber: d.dayNumber,
    photos: d.activities.filter(a => !!a.photoUrl).slice(0, 4).map((a, i) => ({
      id: `p-${d.dayNumber}-${i}`,
      url: a.photoUrl || '',
      caption: a.name
    })),
    highlightStory: `Magical day exploring ${d.title}`,
    favoriteMoment: d.activities[0]?.name || 'Sunset walk',
    moodEmoji: '✨'
  }));

  const handleUpdateDayMemory = (dayNum: number, updates: Partial<DayMemory>) => {
    const updatedMemories = memories.map(m => {
      if (m.dayNumber === dayNum) {
        return { ...m, ...updates };
      }
      return m;
    });

    onUpdateTrip({
      ...trip,
      memories: updatedMemories
    });
  };

  const handleBulkFileUpload = (e: React.ChangeEvent<HTMLInputElement>, dayNum: number) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const existingPhotos = memories.find(m => m.dayNumber === dayNum)?.photos || [];
    const availableSlots = MAX_PHOTOS_PER_DAY - existingPhotos.length;
    if (availableSlots <= 0) {
      toast.warning(`Maximum of ${MAX_PHOTOS_PER_DAY} photos per day reached.`, 'Limit Reached');
      return;
    }

    const validFiles: File[] = [];
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/jpg'];

    Array.from(files).slice(0, availableSlots).forEach(file => {
      // Validate file format
      if (!allowedTypes.includes(file.type.toLowerCase()) && !/\.(jpe?g|png|webp|heic)$/i.test(file.name)) {
        toast.error(`File "${file.name}" is not a supported image format. Please upload JPG, PNG, WebP or HEIC.`, 'Invalid Format');
        return;
      }
      // Validate size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        toast.error(`File "${file.name}" exceeds the 5MB size limit.`, 'File Too Large');
        return;
      }
      validFiles.push(file);
    });

    validFiles.forEach(file => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const base64 = ev.target?.result as string;
        if (base64) {
          const newPhoto: MemoryPhoto = {
            id: `photo-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
            url: base64,
            caption: file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ')
          };

          const current = memories.find(m => m.dayNumber === dayNum)?.photos || [];
          if (current.length < MAX_PHOTOS_PER_DAY) {
            handleUpdateDayMemory(dayNum, {
              photos: [...current, newPhoto]
            });
          }
        }
      };
      reader.readAsDataURL(file);
    });

    if (fileInputRef.current) fileInputRef.current.value = '';
    setActiveUploadDayNum(null);
  };

  const handleAddSinglePhotoUrl = (dayNum: number) => {
    if (!quickPhotoUrl.trim()) return;
    const existingPhotos = memories.find(m => m.dayNumber === dayNum)?.photos || [];
    if (existingPhotos.length >= MAX_PHOTOS_PER_DAY) {
      toast.warning(`Maximum of ${MAX_PHOTOS_PER_DAY} photos per day reached.`, 'Limit Reached');
      return;
    }

    const newPhoto: MemoryPhoto = {
      id: `url-photo-${Date.now()}`,
      url: quickPhotoUrl.trim(),
      caption: quickCaption.trim() || 'Candid moment'
    };

    handleUpdateDayMemory(dayNum, {
      photos: [...existingPhotos, newPhoto]
    });

    setQuickPhotoUrl('');
    setQuickCaption('');
    setActiveUploadDayNum(null);
  };

  const handleUpdateCaption = (dayNum: number, photoId: string, newCaption: string) => {
    const existingPhotos = memories.find(m => m.dayNumber === dayNum)?.photos || [];
    const updated = existingPhotos.map(p => {
      if (p.id === photoId) return { ...p, caption: newCaption };
      return p;
    });
    handleUpdateDayMemory(dayNum, { photos: updated });
  };

  const handleDeletePhoto = (dayNum: number, photoId: string) => {
    const existingPhotos = memories.find(m => m.dayNumber === dayNum)?.photos || [];
    handleUpdateDayMemory(dayNum, {
      photos: existingPhotos.filter(p => p.id !== photoId)
    });
  };

  return (
    <div className="memories-studio-container">
      {/* Top Sub-Bar: Consistent with Planner and Itinerary views */}
      <div className="no-print status-toggle-banner" style={{ marginBottom: '2.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', flexWrap: 'wrap' }}>
          {/* All Trips button */}
          <button
            className="btn btn-sm btn-primary all-trips-btn"
            onClick={onNavigateLanding}
            title="Back to All Trips"
            aria-label="Back to All Trips"
          >
            <ArrowLeft size={16} />
            <span className="all-trips-btn-text">All Trips</span>
          </button>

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
                  className="btn btn-sm btn-primary"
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
          <button className="btn btn-secondary btn-sm" onClick={onNavigatePlanner}>
            <Edit3 size={15} />
            <span>Edit Planner</span>
          </button>

          {/* Unified Share Button (Sharable Links, Privacy & PDF Export) */}
          {onOpenShareModal ? (
            <button
              className="btn btn-primary btn-sm"
              onClick={onOpenShareModal}
              title="Share Memories & Export PDF"
            >
              <Share2 size={15} />
              <span>Share</span>
            </button>
          ) : (
            <button className="btn btn-primary btn-sm" onClick={onPrintMemories}>
              <Share2 size={15} />
              <span>Share</span>
            </button>
          )}
        </div>
      </div>

      {/* Clean Scrapbook Header */}
      <div className="memories-clean-header" style={{ textAlign: 'center', marginBottom: '2.5rem', position: 'relative' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.6rem', flexWrap: 'wrap', justifyContent: 'center' }}>
          <span className="badge badge-afternoon" style={{ fontSize: '0.85rem' }}>
            <Sparkles size={14} /> Polaroid Travel Scrapbook
          </span>

          <span
            className="badge"
            style={{
              background: isMemoriesPublic ? 'rgba(236, 72, 153, 0.22)' : 'rgba(15, 23, 42, 0.45)',
              color: isMemoriesPublic ? 'var(--accent-sunset-light)' : 'var(--text-secondary)',
              border: `1px solid ${isMemoriesPublic ? 'rgba(236, 72, 153, 0.4)' : 'var(--border-medium)'}`,
              fontSize: '0.8rem',
              padding: '0.25rem 0.75rem',
              cursor: onOpenShareModal ? 'pointer' : 'default',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px'
            }}
            onClick={onOpenShareModal}
            title={isMemoriesPublic ? 'Publicly sharable scrapbook active' : 'Private scrapbook'}
          >
            {isMemoriesPublic ? <Globe size={12} /> : <Lock size={12} />}
            <span>{isMemoriesPublic ? 'Public Memories' : 'Private Memories'}</span>
          </span>
        </div>
        <div style={{ fontFamily: 'serif', fontStyle: 'italic', fontSize: '1.4rem', color: 'var(--accent-sunset)', marginBottom: '-4px', fontWeight: 600 }}>
          My Travel Stories & Moments
        </div>
        <h1 style={{ fontSize: 'clamp(2.4rem, 5vw, 3.4rem)', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.03em', margin: 0 }}>
          {trip.destination}
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '1rem', maxWidth: '600px', margin: '0.5rem auto 0' }}>
          {trip.daysCount} Days of unforgettable moments • Polaroid collection & handwritten stories
        </p>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', color: 'var(--accent-sunset)', marginTop: '0.75rem', opacity: 0.7, fontSize: '0.85rem' }}>
          <span>✈️ - - - - - - - - - 📍</span>
        </div>
      </div>

      {/* Day-by-Day Clean Polaroid Spreads */}
      <div className="memories-days-list" data-tour="memories-grid" style={{ display: 'flex', flexDirection: 'column', gap: '3rem' }}>
        {memories.map((dayMem) => {
          const dayPhotos = dayMem.photos || [];
          const correspondingDay = trip.days.find(d => d.dayNumber === dayMem.dayNumber);
          const isUploadingThisDay = activeUploadDayNum === dayMem.dayNumber;

          return (
            <section key={dayMem.dayNumber} className="memories-day-section">
              {/* Day Top Bar */}
              <div className="memories-day-topbar">
                <div>
                  <span className="badge badge-afternoon" style={{ marginBottom: '0.35rem' }}>
                    Day {dayMem.dayNumber}
                  </span>
                  <h2 style={{ fontSize: '1.65rem' }}>
                    {correspondingDay?.title || `Day ${dayMem.dayNumber} Exploration`}
                  </h2>
                </div>

                <div className="no-print" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                    {dayPhotos.length} / {MAX_PHOTOS_PER_DAY} polaroids
                  </span>
                  {dayPhotos.length < MAX_PHOTOS_PER_DAY && (
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => setActiveUploadDayNum(isUploadingThisDay ? null : dayMem.dayNumber)}
                    >
                      <Plus size={14} />
                      <span>{isUploadingThisDay ? 'Cancel' : 'Add Photos'}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Highlight Quote Banner (Preserved in print and screen) */}
              {dayMem.highlightStory ? (
                <div className="memory-story-banner">
                  <span className="memory-story-quote-mark">“</span>
                  <input
                    type="text"
                    className="memory-story-input no-print"
                    placeholder={`Write a personal highlight story or quote for Day ${dayMem.dayNumber}...`}
                    value={dayMem.highlightStory}
                    onChange={(e) => handleUpdateDayMemory(dayMem.dayNumber, { highlightStory: e.target.value })}
                  />
                  <span className="print-only" style={{ fontStyle: 'italic', fontSize: '0.95rem', color: 'var(--text-secondary)' }}>
                    {dayMem.highlightStory}
                  </span>
                </div>
              ) : (
                <div className="memory-story-banner no-print">
                  <span className="memory-story-quote-mark">“</span>
                  <input
                    type="text"
                    className="memory-story-input"
                    placeholder={`Write a personal highlight story or quote for Day ${dayMem.dayNumber}...`}
                    value=""
                    onChange={(e) => handleUpdateDayMemory(dayMem.dayNumber, { highlightStory: e.target.value })}
                  />
                </div>
              )}

              {/* Clean Modern Upload Drawer (When active for this day) */}
              {isUploadingThisDay && (
                <div className="photo-upload-drawer no-print">
                  <div className="photo-upload-drawer-header">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <div className="drawer-header-icon">
                        <ImageIcon size={18} color="#ffffff" />
                      </div>
                      <div>
                        <h4 style={{ fontSize: '1.15rem', fontWeight: 800, margin: 0 }}>
                          Upload Photos for Day {dayMem.dayNumber}
                        </h4>
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: '0.15rem 0 0' }}>
                          Add camera snaps or paste image links into your Polaroid scrapbook
                        </p>
                      </div>
                    </div>
                    <button
                      className="modal-close-btn"
                      onClick={() => setActiveUploadDayNum(null)}
                      title="Close Uploader"
                    >
                      <X size={15} />
                    </button>
                  </div>

                  <div className="photo-upload-drawer-body">
                    {/* Left: Device Dropzone */}
                    <div
                      className="photo-dropzone-box"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <div className="dropzone-badge-icon">
                        <Upload size={24} color="#ff6b4a" />
                      </div>
                      <h5 className="dropzone-title">Upload from Your Device</h5>
                      <p className="dropzone-desc">Drag & drop photos here or click to browse files</p>
                      <div className="dropzone-chips">
                        <span className="dropzone-chip">📁 JPG, PNG, WebP, HEIC (Max 5MB)</span>
                        <span className="dropzone-chip">⚡ Up to 10 snaps / day</span>
                      </div>
                      <input
                        type="file"
                        ref={fileInputRef}
                        style={{ display: 'none' }}
                        accept="image/jpeg,image/png,image/webp,image/heic"
                        multiple
                        onChange={(e) => handleBulkFileUpload(e, dayMem.dayNumber)}
                      />
                    </div>

                    {/* Middle: OR Divider */}
                    <div className="upload-drawer-divider">
                      <span>OR</span>
                    </div>

                    {/* Right: URL & Caption Form */}
                    <div className="photo-url-box">
                      <h5 style={{ fontSize: '0.95rem', fontWeight: 800, marginBottom: '0.85rem' }}>
                        Import via Image URL
                      </h5>

                      <div className="form-group" style={{ marginBottom: '0.85rem' }}>
                        <label className="form-label" style={{ fontSize: '0.78rem' }}>Image Link</label>
                        <div className="input-wrapper">
                          <LinkIcon className="input-icon" size={16} />
                          <input
                            type="url"
                            className="input-field"
                            placeholder="https://images.unsplash.com/..."
                            value={quickPhotoUrl}
                            onChange={(e) => setQuickPhotoUrl(e.target.value)}
                          />
                        </div>
                      </div>

                      <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                        <label className="form-label" style={{ fontSize: '0.78rem' }}>Handwritten Caption</label>
                        <div className="input-wrapper">
                          <Edit3 className="input-icon" size={16} />
                          <input
                            type="text"
                            className="input-field"
                            placeholder="e.g. Sunset over the cliffs..."
                            value={quickCaption}
                            onChange={(e) => setQuickCaption(e.target.value)}
                          />
                        </div>
                      </div>

                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => handleAddSinglePhotoUrl(dayMem.dayNumber)}
                        disabled={!quickPhotoUrl.trim()}
                        style={{ width: '100%', justifyContent: 'center' }}
                      >
                        <Plus size={16} />
                        <span>Add Polaroid to Day {dayMem.dayNumber}</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Clean Polaroid Grid */}
              {dayPhotos.length === 0 ? (
                <div
                  className="no-print"
                  style={{
                    textAlign: 'center',
                    padding: '3rem 2rem',
                    background: 'var(--bg-surface-elevated)',
                    border: '1px dashed var(--border-medium)',
                    borderRadius: 'var(--radius-lg)',
                    cursor: 'pointer'
                  }}
                  onClick={() => setActiveUploadDayNum(dayMem.dayNumber)}
                >
                  <ImageIcon size={32} color="#ff8b70" style={{ margin: '0 auto 0.6rem' }} />
                  <h4 style={{ fontSize: '1.05rem', marginBottom: '0.25rem' }}>No polaroids added for Day {dayMem.dayNumber} yet</h4>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
                    Click here or "Add Photos" to upload up to 10 photos.
                  </p>
                  <button className="btn btn-secondary btn-sm" onClick={(e) => { e.stopPropagation(); setActiveUploadDayNum(dayMem.dayNumber); }}>
                    <Plus size={14} />
                    <span>Upload Snaps</span>
                  </button>
                </div>
              ) : (
                <div className="polaroid-grid">
                  {dayPhotos.map((photo, pIdx) => {
                    const rotations = ['-2deg', '2deg', '-1.5deg', '2.5deg', '-2.5deg', '1.5deg', '-1deg', '2deg'];
                    const rot = rotations[pIdx % rotations.length];

                    return (
                      <div
                        key={photo.id}
                        className="polaroid-card"
                        style={{ '--rot': rot } as React.CSSProperties}
                      >
                        {/* Tape sticker on top */}
                        <div className="tape-sticker" />

                        {/* Image */}
                        <div className="polaroid-img-box">
                          <img
                            src={photo.url}
                            alt={photo.caption || 'Polaroid Memory'}
                            loading="lazy"
                          />
                        </div>

                        {/* Handwritten Caption */}
                        <div className="polaroid-caption">
                          <input
                            type="text"
                            className="no-print"
                            value={photo.caption || ''}
                            placeholder="Add handwritten caption..."
                            onChange={(e) => handleUpdateCaption(dayMem.dayNumber, photo.id, e.target.value)}
                            style={{
                              fontFamily: 'var(--font-handwritten)',
                              fontSize: '1.35rem',
                              color: '#0f172a',
                              border: 'none',
                              background: 'transparent',
                              textAlign: 'center',
                              width: '100%',
                              outline: 'none'
                            }}
                          />
                          <span className="print-only">
                            {photo.caption || 'Candid memory'}
                          </span>
                        </div>

                        {/* Delete button on hover */}
                        <button
                          type="button"
                          className="polaroid-delete-btn no-print"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeletePhoto(dayMem.dayNumber, photo.id);
                          }}
                          title="Delete photo"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* Bottom Export CTA */}
      <div className="no-print" style={{ textAlign: 'center', marginTop: '4rem', padding: '2.5rem', borderTop: '1px solid var(--border-subtle)' }}>
        <Sparkles size={28} color="#ff8b70" style={{ margin: '0 auto 0.6rem' }} />
        <h3 style={{ fontSize: '1.4rem', marginBottom: '0.4rem' }}>Ready to export your Polaroid Scrapbook?</h3>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', marginBottom: '1.5rem' }}>
          Save or export your complete memory book as a clean, high-resolution PDF.
        </p>
        <button className="btn btn-primary btn-lg" onClick={onPrintMemories}>
          <Printer size={18} />
          <span>Export / Print Scrapbook PDF</span>
        </button>
      </div>
    </div>
  );
};
