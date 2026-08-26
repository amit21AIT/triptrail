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
  Share2
} from 'lucide-react';
import type { Trip, DayMemory, MemoryPhoto } from '../types/trip';
import { useToast } from './Toast';

interface TripMemoriesViewProps {
  trip: Trip;
  onUpdateTrip: (updatedTrip: Trip) => void;
  onNavigatePlanner?: () => void;
  onNavigateLanding?: () => void;
  onToggleTripStatus?: (newStatus: 'draft' | 'completed') => void;
  onPrintMemories: () => void;
  onOpenShareModal?: () => void;
  hideHeaderToolbar?: boolean;
  readOnly?: boolean;
}

const MAX_PHOTOS_PER_DAY = 10;

/**
 * Client-side image compression utility.
 * Resizes high-res device photos to max 1200px and compresses to clean, lightweight JPEG (~80KB-120KB).
 * Prevents LocalStorage QuotaExceededError and ensures lightning-fast cloud sync.
 */
function compressImage(file: File, maxWidth = 1200, maxHeight = 1200, quality = 0.82): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        if (width > maxWidth || height > maxHeight) {
          if (width / height > maxWidth / maxHeight) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          } else {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(event.target?.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => resolve(event.target?.result as string);
      img.src = event.target?.result as string;
    };
    reader.onerror = () => resolve('');
    reader.readAsDataURL(file);
  });
}

export const TripMemoriesView: React.FC<TripMemoriesViewProps> = ({
  trip,
  onUpdateTrip,
  onNavigatePlanner,
  onNavigateLanding,
  onToggleTripStatus,
  onPrintMemories,
  onOpenShareModal,
  hideHeaderToolbar = false,
  readOnly = false
}) => {
  const toast = useToast();
  const [activeUploadDayNum, setActiveUploadDayNum] = useState<number | null>(null);
  const [quickPhotoUrl, setQuickPhotoUrl] = useState('');
  const [quickCaption, setQuickCaption] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Initialize day memories strictly with photos explicitly added by the user (no prefetching)
  const memories: DayMemory[] = trip.days.map(d => {
    const existing = trip.memories?.find(m => m.dayNumber === d.dayNumber);
    if (existing) {
      return existing;
    }
    return {
      dayNumber: d.dayNumber,
      photos: [], // Only photos explicitly uploaded or added by the user
      highlightStory: '',
      favoriteMoment: '',
      moodEmoji: '✨'
    };
  });

  const handleUpdateDayMemory = (dayNum: number, updates: Partial<DayMemory>) => {
    if (readOnly) return;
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

  const handleBulkFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, dayNum: number) => {
    if (readOnly) return;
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
      // Validate size (max 10MB before compression)
      if (file.size > 10 * 1024 * 1024) {
        toast.error(`File "${file.name}" exceeds the 10MB size limit.`, 'File Too Large');
        return;
      }
      validFiles.push(file);
    });

    if (validFiles.length === 0) return;

    try {
      const readPromises = validFiles.map(async (file) => {
        const compressedBase64 = await compressImage(file);
        return {
          id: `photo-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          url: compressedBase64,
          caption: file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ')
        };
      });

      const newPhotos = await Promise.all(readPromises);
      handleUpdateDayMemory(dayNum, {
        photos: [...existingPhotos, ...newPhotos]
      });
      toast.success(`Added ${newPhotos.length} photo${newPhotos.length > 1 ? 's' : ''} to Day ${dayNum}!`, 'Photos Added');
    } catch {
      toast.error('Failed to process uploaded photos.', 'Upload Error');
    }

    if (e.target) {
      e.target.value = '';
    }
  };

  const handleAddSinglePhotoUrl = (dayNum: number) => {
    if (readOnly) return;
    if (!quickPhotoUrl.trim()) {
      toast.error('Please enter a valid image URL.', 'Missing URL');
      return;
    }

    const existingPhotos = memories.find(m => m.dayNumber === dayNum)?.photos || [];
    if (existingPhotos.length >= MAX_PHOTOS_PER_DAY) {
      toast.warning(`Maximum of ${MAX_PHOTOS_PER_DAY} photos per day reached.`, 'Limit Reached');
      return;
    }

    const newPhoto: MemoryPhoto = {
      id: `photo-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      url: quickPhotoUrl.trim(),
      caption: quickCaption.trim() || `Day ${dayNum} memory`
    };

    handleUpdateDayMemory(dayNum, {
      photos: [...existingPhotos, newPhoto]
    });

    setQuickPhotoUrl('');
    setQuickCaption('');
    setActiveUploadDayNum(null);
    toast.success(`Photo added to Day ${dayNum}!`, 'Photo Added');
  };

  const handleUpdateCaption = (dayNum: number, photoId: string, newCaption: string) => {
    if (readOnly) return;
    const existingPhotos = memories.find(m => m.dayNumber === dayNum)?.photos || [];
    const updated = existingPhotos.map(p => {
      if (p.id === photoId) return { ...p, caption: newCaption };
      return p;
    });
    handleUpdateDayMemory(dayNum, { photos: updated });
  };

  const handleDeletePhoto = (dayNum: number, photoId: string) => {
    if (readOnly) return;
    const existingPhotos = memories.find(m => m.dayNumber === dayNum)?.photos || [];
    handleUpdateDayMemory(dayNum, {
      photos: existingPhotos.filter(p => p.id !== photoId)
    });
    toast.info('Photo removed from scrapbook.', 'Photo Removed');
  };

  return (
    <div className="trip-memories-container" style={{ marginTop: hideHeaderToolbar ? '0' : undefined }}>
      {/* Top Sub-Bar: Only visible in studio workspace (hidden on shared pages) */}
      {!hideHeaderToolbar && (
        <div className="no-print status-toggle-banner" style={{ marginBottom: '2.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', flexWrap: 'wrap' }}>
            {/* All Trips button */}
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
            {onNavigatePlanner && (
              <button className="btn btn-secondary btn-sm" onClick={onNavigatePlanner}>
                <Edit3 size={15} />
                <span>Edit Planner</span>
              </button>
            )}

            {/* Unified Share Button (Sharable Links, Privacy & PDF Export) */}
            {onOpenShareModal ? (
              <button
                className="btn btn-secondary btn-sm"
                onClick={onOpenShareModal}
                title="Share Memories & Export PDF"
              >
                <Share2 size={15} />
                <span>Share</span>
              </button>
            ) : (
              <button className="btn btn-secondary btn-sm" onClick={onPrintMemories}>
                <Share2 size={15} />
                <span>Share</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Clean Scrapbook Header */}
      <div className="memories-clean-header" style={{ textAlign: 'center', marginBottom: '2.5rem', position: 'relative' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.6rem', flexWrap: 'wrap', justifyContent: 'center' }}>
          <span className="badge badge-afternoon" style={{ fontSize: '0.85rem' }}>
            <Sparkles size={14} /> Polaroid Travel Scrapbook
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
                    {dayPhotos.length} {dayPhotos.length === 1 ? 'polaroid' : 'polaroids'}
                  </span>
                  {!readOnly && dayPhotos.length < MAX_PHOTOS_PER_DAY && (
                    <button
                      className="btn btn-secondary btn-sm"
                      data-tour="memories-add-photo"
                      onClick={() => setActiveUploadDayNum(isUploadingThisDay ? null : dayMem.dayNumber)}
                    >
                      <Plus size={14} />
                      <span>{isUploadingThisDay ? 'Cancel' : 'Add Photos'}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Highlight Quote Banner */}
              {readOnly ? (
                dayMem.highlightStory && dayMem.highlightStory.trim() ? (
                  <div className="memory-story-banner">
                    <span className="memory-story-quote-mark">“</span>
                    <p style={{ fontStyle: 'italic', fontSize: '1.05rem', color: 'var(--text-primary)', margin: 0, lineHeight: 1.4 }}>
                      {dayMem.highlightStory}
                    </p>
                  </div>
                ) : null
              ) : (
                <div className="memory-story-banner no-print">
                  <span className="memory-story-quote-mark">“</span>
                  <input
                    type="text"
                    className="memory-story-input"
                    placeholder={`Write a personal highlight story or quote for Day ${dayMem.dayNumber}...`}
                    value={dayMem.highlightStory || ''}
                    onChange={(e) => handleUpdateDayMemory(dayMem.dayNumber, { highlightStory: e.target.value })}
                  />
                </div>
              )}

              {/* Clean Modern Upload Drawer (Owner only, when active) */}
              {!readOnly && isUploadingThisDay && (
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
                        <span className="dropzone-chip">📁 JPG, PNG, WebP, HEIC</span>
                        <span className="dropzone-chip">⚡ Auto-compressed • Fast Sync</span>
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

              {/* Polaroid Grid / Empty State */}
              {dayPhotos.length === 0 ? (
                readOnly ? (
                  <div
                    style={{
                      textAlign: 'center',
                      padding: '2.5rem 1.5rem',
                      background: 'rgba(255, 255, 255, 0.02)',
                      border: '1px dashed var(--border-subtle)',
                      borderRadius: 'var(--radius-lg)'
                    }}
                  >
                    <ImageIcon size={28} color="var(--text-muted)" style={{ margin: '0 auto 0.4rem', opacity: 0.6 }} />
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', margin: 0, fontStyle: 'italic' }}>
                      No polaroids shared for Day {dayMem.dayNumber} yet.
                    </p>
                  </div>
                ) : (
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
                )
              ) : (
                <div className="polaroid-grid">
                  {dayPhotos.map((photo, pIdx) => {
                    const rotations = ['-2deg', '2deg', '-1.5deg', '2.5deg', '-2.5deg', '1.5deg', '-1deg', '2deg'];
                    const rot = rotations[pIdx % rotations.length];

                    return (
                      <div
                        key={photo.id}
                        className="polaroid-card"
                        {...(pIdx === 0 && dayMem.dayNumber === 1 ? { 'data-tour': 'first-polaroid-card' } : {})}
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
                          {readOnly ? (
                            <p
                              style={{
                                fontFamily: 'var(--font-handwritten)',
                                fontSize: '1.35rem',
                                color: '#0f172a',
                                margin: 0,
                                textAlign: 'center',
                                lineHeight: 1.2
                              }}
                            >
                              {photo.caption || ''}
                            </p>
                          ) : (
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
                          )}
                          <span className="print-only">
                            {photo.caption || ''}
                          </span>
                        </div>

                        {/* Delete button on hover (Owner only) */}
                        {!readOnly && (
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
                        )}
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
