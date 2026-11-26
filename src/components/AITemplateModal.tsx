import React, { useState } from 'react';
import {
  Sparkles,
  X,
  ArrowRight,
  ArrowLeft,
  Compass,
  MapPin,
  Wallet,
  Eye,
  Hotel,
  Calendar,
  Info,
  Star
} from 'lucide-react';
import type { AITripTemplate } from '../types/trip';
import { formatCurrency, formatDailyBudget, normalizeCurrencyCode, sortActivitiesByTime, formatDurationHours } from '../types/trip';
import { getRandomPlacePhoto } from '../services/destinationsData';
import { useAuth } from '../context/AuthContext';

interface AITemplateModalProps {
  isOpen: boolean;
  destination: string;
  targetBudget?: number;
  templates: AITripTemplate[];
  onSelectTemplate: (template: AITripTemplate) => void;
  onSelfPlan: () => void;
  onClose: () => void;
}

export const AITemplateModal: React.FC<AITemplateModalProps> = ({
  isOpen,
  destination,
  targetBudget = 75000,
  templates,
  onSelectTemplate,
  onSelfPlan,
  onClose
}) => {
  const { currentUser } = useAuth();
  const currency = normalizeCurrencyCode(currentUser?.preferredCurrency || 'INR');
  const [previewTemplate, setPreviewTemplate] = useState<AITripTemplate | null>(null);

  if (!isOpen) return null;

  const getTemplateKeyPlaces = (tpl: AITripTemplate): string[] => {
    const rawList = (tpl.keyLocations && tpl.keyLocations.length > 0)
      ? tpl.keyLocations
      : tpl.days.flatMap((d) => d.activities.map((a) => a.name));

    const cleaned: string[] = [];
    rawList.forEach((item) => {
      // Remove suffixes like ' (Day 1)', ' - Discovery', ' - Experience', etc.
      let name = item.split(' (')[0].split(' - ')[0].trim();
      // If starts with destination name + space, remove prefix for concise badge
      if (destination && name.toLowerCase().startsWith(destination.toLowerCase() + ' ')) {
        const stripped = name.slice(destination.length).trim();
        if (stripped.length >= 3) name = stripped;
      }
      if (name && !cleaned.includes(name)) {
        cleaned.push(name);
      }
    });

    return cleaned.slice(0, 4);
  };

  // ----------------------------------------------------
  // Render Itinerary Magazine Popup View for Selected Blueprint
  // ----------------------------------------------------
  if (previewTemplate) {
    const totalActivities = previewTemplate.days.reduce(
      (sum, d) => sum + d.activities.length,
      0
    );
    const heroImage = getRandomPlacePhoto(destination, 'culture');

    return (
      <div className="modal-backdrop">
        <div
          className="modal-content"
          style={{
            maxWidth: '1050px',
            width: '95%',
            maxHeight: '90vh',
            display: 'flex',
            flexDirection: 'column',
            padding: 0,
            overflow: 'hidden'
          }}
        >
          {/* Top Fixed Header Bar (Title & Close only) */}
          <div
            style={{
              padding: '0.9rem 1.5rem',
              borderBottom: '1px solid var(--border-medium)',
              background: 'var(--bg-surface-elevated)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '1rem',
              flexShrink: 0,
              zIndex: 10
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span
                style={{
                  fontSize: '0.85rem',
                  color: 'var(--text-secondary)'
                }}
              >
                Magazine Preview:
              </span>
              <strong
                style={{
                  fontSize: '0.96rem',
                  color: 'var(--accent-sunset-light)',
                  maxWidth: '550px',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis'
                }}
              >
                {previewTemplate.title}
              </strong>
            </div>

            <button
              type="button"
              className="modal-close-btn"
              onClick={onClose}
              title="Close"
            >
              <X size={16} />
            </button>
          </div>

          {/* Scrollable Magazine Body */}
          <div
            style={{
              padding: '1.75rem 2.25rem 2rem',
              overflowY: 'auto',
              flex: 1
            }}
          >
            {/* Hero Cover (Magazine Lookbook Style) */}
            <div
              className="itinerary-hero"
              style={{ height: '320px', marginBottom: '2.5rem', borderRadius: 'var(--radius-xl)' }}
            >
              <img
                src={heroImage}
                alt={destination}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
              <div
                className="itinerary-hero-overlay"
                style={{ padding: '2.25rem' }}
              >
                <div
                  style={{
                    display: 'flex',
                    gap: '0.55rem',
                    marginBottom: '0.75rem',
                    flexWrap: 'wrap'
                  }}
                >
                  <span
                    className="badge badge-afternoon"
                    style={{
                      fontSize: '0.8rem',
                      padding: '0.3rem 0.75rem',
                      borderRadius: 'var(--radius-full)'
                    }}
                  >
                    {previewTemplate.style}
                  </span>
                  <span
                    className="badge"
                    style={{
                      background: 'rgba(255, 255, 255, 0.22)',
                      color: '#ffffff',
                      fontSize: '0.8rem',
                      padding: '0.3rem 0.75rem'
                    }}
                  >
                    <Calendar size={13} style={{ display: 'inline', marginRight: '4px' }} />
                    {previewTemplate.days.length} Days Guide
                  </span>
                  <span
                    className="badge"
                    style={{
                      background: 'rgba(255, 107, 74, 0.22)',
                      border: '1px solid rgba(255, 107, 74, 0.45)',
                      color: 'var(--accent-sunset-light)',
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem'
                    }}
                  >
                    <Wallet size={13} />
                    {formatCurrency(previewTemplate.budget || targetBudget, currency)}
                  </span>
                </div>

                <h1
                  style={{
                    fontSize: 'clamp(1.7rem, 3.5vw, 2.5rem)',
                    color: '#ffffff',
                    marginBottom: '0.35rem',
                    textShadow: '0 2px 14px rgba(0, 0, 0, 0.8)',
                    lineHeight: '1.2'
                  }}
                >
                  {previewTemplate.title}
                </h1>

                <p
                  style={{
                    fontSize: '1rem',
                    color: '#e2e8f0',
                    maxWidth: '750px',
                    textShadow: '0 1px 8px rgba(0,0,0,0.8)',
                    marginBottom: '0.5rem',
                    lineHeight: '1.4'
                  }}
                >
                  {previewTemplate.tagline}
                </p>

                <div
                  style={{
                    fontSize: '1rem',
                    color: '#e2e8f0',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.45rem',
                    fontWeight: 600
                  }}
                >
                  <MapPin size={16} color="#ff8b70" />
                  <span>{destination}</span>
                </div>
              </div>
            </div>

            {/* Quick Stats Grid */}
            <div
              className="itinerary-stats-grid"
              style={{
                padding: '1.25rem',
                marginBottom: '2.75rem',
                borderRadius: 'var(--radius-lg)'
              }}
            >
              <div className="stat-item">
                <span className="stat-value">{previewTemplate.days.length}</span>
                <span className="stat-label">Total Days</span>
              </div>
              <div className="stat-item">
                <span className="stat-value">{totalActivities}</span>
                <span className="stat-label">Handpicked Stops</span>
              </div>
              <div className="stat-item">
                <span
                  className="stat-value"
                  style={{ color: 'var(--accent-sunset-light)' }}
                >
                  {formatCurrency(previewTemplate.budget || targetBudget, currency)}
                </span>
                <span className="stat-label">
                  Budget ({formatDailyBudget(previewTemplate.budget || targetBudget, previewTemplate.days.length, currency)})
                </span>
              </div>
              <div className="stat-item">
                <span
                  className="stat-value"
                  style={{ color: 'var(--accent-emerald)' }}
                >
                  {previewTemplate.days.reduce((sum, d) => sum + d.activities.length, 0)}
                </span>
                <span className="stat-label">Curated Stops</span>
              </div>
            </div>

            {/* Curator's Narrative Summary */}
            {previewTemplate.summary && (
              <div
                style={{
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border-medium)',
                  borderRadius: 'var(--radius-lg)',
                  padding: '1.25rem 1.6rem',
                  marginBottom: '2.5rem',
                  borderLeft: '4px solid var(--accent-sunset)',
                  boxShadow: '0 4px 16px rgba(0, 0, 0, 0.1)'
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.45rem',
                    fontSize: '0.78rem',
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    color: 'var(--accent-sunset-light)',
                    marginBottom: '0.45rem'
                  }}
                >
                  <Sparkles size={14} color="var(--accent-sunset)" />
                  <span>Curator's Narrative Summary</span>
                </div>
                <p
                  style={{
                    fontSize: '0.94rem',
                    color: 'var(--text-primary)',
                    lineHeight: '1.6',
                    margin: 0
                  }}
                >
                  {previewTemplate.summary}
                </p>
              </div>
            )}

            {/* Day by Day Sections */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2.5rem' }}>
              {previewTemplate.days.map((day) => (
                <div
                  key={day.dayNumber}
                  style={{
                    background: 'var(--bg-surface-elevated)',
                    border: '1px solid var(--border-medium)',
                    borderRadius: 'var(--radius-lg)',
                    padding: '1.6rem 1.75rem',
                    boxShadow: '0 4px 18px rgba(0,0,0,0.15)'
                  }}
                >
                  {/* Day Header */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      borderBottom: '1px solid var(--border-subtle)',
                      paddingBottom: '0.85rem',
                      marginBottom: '1.25rem',
                      flexWrap: 'wrap',
                      gap: '0.5rem'
                    }}
                  >
                    <div>
                      <span
                        className="badge badge-afternoon"
                        style={{
                          marginBottom: '0.35rem',
                          fontSize: '0.78rem',
                          fontWeight: 700
                        }}
                      >
                        Day {day.dayNumber}
                      </span>
                      <h3 style={{ fontSize: '1.35rem', color: 'var(--text-primary)', marginTop: '0.2rem' }}>
                        {day.title}
                      </h3>
                      {day.theme && (
                        <p
                          style={{
                            fontSize: '0.88rem',
                            color: 'var(--accent-sunset-light)',
                            marginTop: '0.2rem',
                            fontWeight: 600
                          }}
                        >
                          <Sparkles size={13} style={{ display: 'inline', marginRight: '4px' }} />
                          {day.theme}
                        </p>
                      )}
                    </div>

                    <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 700 }}>
                      {day.activities.length} stops planned
                    </span>
                  </div>

                  {/* Accommodation Highlight if available */}
                  {day.activities.find((a) => a.booking?.type === 'hotel') && (
                    <div
                      style={{
                        background: 'linear-gradient(135deg, rgba(255, 107, 74, 0.1) 0%, rgba(245, 158, 11, 0.08) 100%)',
                        border: '1px solid rgba(255, 107, 74, 0.25)',
                        borderRadius: 'var(--radius-md)',
                        padding: '0.75rem 1rem',
                        marginBottom: '1.25rem',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: '0.5rem'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                        <Hotel size={16} color="var(--accent-sunset)" />
                        <div>
                          <strong style={{ fontSize: '0.88rem', color: 'var(--text-primary)' }}>
                            {day.activities.find((a) => a.booking?.type === 'hotel')?.booking?.providerName}
                          </strong>
                          <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginLeft: '0.5rem' }}>
                            • {day.activities.find((a) => a.booking?.type === 'hotel')?.booking?.notes}
                          </span>
                        </div>
                      </div>
                      <span
                        className="badge badge-emerald"
                        style={{ fontSize: '0.72rem', padding: '0.2rem 0.6rem' }}
                      >
                        Boutique Stay Included
                      </span>
                    </div>
                  )}

                  {/* Activities List */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                    {sortActivitiesByTime(day.activities).map((act, actIdx) => {
                      const timeIcons: Record<string, string> = {
                        morning: '🌅',
                        afternoon: '☀️',
                        evening: '🌆',
                        night: '🌙'
                      };
                      const tKey = (act.timeOfDay || 'morning').toLowerCase();
                      const timeLabel = tKey.charAt(0).toUpperCase() + tKey.slice(1);

                      return (
                        <div
                          key={act.id}
                          style={{
                            background: 'var(--bg-surface)',
                            border: '1px solid var(--border-subtle)',
                            borderRadius: 'var(--radius-md)',
                            padding: '0.95rem 1.15rem',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '1rem',
                            transition: 'all var(--transition-fast)'
                          }}
                        >
                          <img
                            src={act.photoUrl || getRandomPlacePhoto(act.name, act.category)}
                            alt={act.name}
                            style={{
                              width: '84px',
                              height: '84px',
                              borderRadius: 'var(--radius-md)',
                              objectFit: 'cover',
                              flexShrink: 0,
                              boxShadow: '0 2px 8px rgba(0,0,0,0.25)',
                              border: '1px solid rgba(255,255,255,0.08)'
                            }}
                            loading="lazy"
                            onError={(e) => {
                              e.currentTarget.src = getRandomPlacePhoto(act.name, act.category);
                            }}
                          />

                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.3rem', flexWrap: 'wrap' }}>
                              <span
                                style={{
                                  background: 'var(--accent-sunset)',
                                  color: '#ffffff',
                                  width: '20px',
                                  height: '20px',
                                  borderRadius: '50%',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  fontSize: '0.72rem',
                                  fontWeight: 800
                                }}
                              >
                                {actIdx + 1}
                              </span>
                              <strong style={{ fontSize: '0.98rem', color: 'var(--text-primary)' }}>
                                {act.name}
                              </strong>
                              {act.rating && (
                                <span style={{ background: 'rgba(234, 179, 8, 0.15)', color: '#fbbf24', fontSize: '0.74rem', padding: '2px 7px', borderRadius: '4px', display: 'inline-flex', alignItems: 'center', gap: '3px', fontWeight: 700 }}>
                                  <Star size={11} fill="#fbbf24" color="#fbbf24" /> {act.rating}
                                </span>
                              )}
                              {act.placeType && (
                                <span style={{ background: 'rgba(255, 255, 255, 0.06)', color: 'var(--text-secondary)', padding: '2px 7px', borderRadius: '4px', fontSize: '0.74rem', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                                  📍 {act.placeType}
                                </span>
                              )}
                              <span style={{ background: 'rgba(255, 255, 255, 0.06)', color: 'var(--text-secondary)', fontSize: '0.74rem', padding: '2px 7px', borderRadius: '4px', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                                <span>{timeIcons[tKey] || '🕒'}</span> {timeLabel}
                              </span>
                              <span style={{ background: 'rgba(255, 255, 255, 0.06)', color: 'var(--text-secondary)', fontSize: '0.74rem', padding: '2px 7px', borderRadius: '4px', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                                ⏱️ {formatDurationHours(act.durationMinutes)}
                              </span>
                              <a
                                href={act.googleMapsUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(act.name + ', ' + act.locationName)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{
                                  color: '#60a5fa',
                                  fontSize: '0.74rem',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.25rem',
                                  textDecoration: 'none',
                                  fontWeight: 600,
                                  marginLeft: 'auto'
                                }}
                                onClick={(e) => e.stopPropagation()}
                              >
                                <span>Google Maps ↗</span>
                              </a>
                            </div>

                            <div style={{ fontSize: '0.78rem', color: 'var(--accent-sunset-light)', display: 'flex', alignItems: 'center', gap: '0.35rem', marginBottom: '0.25rem' }}>
                              <MapPin size={12} color="var(--accent-sunset)" />
                              <span>{act.locationName}</span>
                            </div>

                            {act.notes && (
                              <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: '1.4', margin: 0 }}>
                                {act.notes}
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Bottom Fixed Footer Bar */}
          <div
            style={{
              padding: '0.9rem 1.75rem',
              borderTop: '1px solid var(--border-medium)',
              background: 'var(--bg-surface-elevated)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexShrink: 0,
              zIndex: 10
            }}
          >
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setPreviewTemplate(null)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontWeight: 700, padding: '0.55rem 1.15rem' }}
            >
              <ArrowLeft size={15} />
              <span>Back to Blueprints</span>
            </button>

            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onSelectTemplate(previewTemplate)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.65rem 1.8rem',
                fontSize: '0.95rem',
                fontWeight: 800
              }}
            >
              <span>Select Blueprint</span>
              <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ----------------------------------------------------
  // Render Blueprint Selection Cards (Supports 1 or 2 Blueprints)
  // ----------------------------------------------------
  const firstTpl = templates[0];
  if (!firstTpl) return null;
  const hasMultiple = templates.length > 1;

  return (
    <div className="modal-backdrop">
      <div className="modal-content" style={{ maxWidth: hasMultiple ? '940px' : '560px', width: '94%' }}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <div className="brand-icon-wrapper" style={{ width: '32px', height: '32px' }}>
              <Sparkles size={18} color="#ffffff" />
            </div>
            <div>
              <h3 style={{ fontSize: '1.25rem' }}>
                {hasMultiple ? `Tailored AI Itineraries for ${destination}` : `Tailored AI Itinerary for ${destination}`}
              </h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                {hasMultiple
                  ? 'Compare curated paces matching your vibes & budget, then customize freely'
                  : 'Personalized starter blueprint matching your vibes & budget'}
              </p>
            </div>
          </div>
          <button className="modal-close-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="modal-body">
          {/* Smart Trip Calibration Notice if extreme days or budget were optimized */}
          {firstTpl.calibrationNote && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.65rem',
                background: 'rgba(59, 130, 246, 0.08)',
                border: '1px solid rgba(59, 130, 246, 0.25)',
                borderRadius: 'var(--radius-md)',
                padding: '0.65rem 1rem',
                marginBottom: '1.25rem',
                fontSize: '0.82rem',
                color: 'var(--text-primary)',
                lineHeight: 1.45
              }}
            >
              <Info size={16} color="#60a5fa" style={{ flexShrink: 0 }} />
              <div>
                <strong style={{ color: '#93c5fd' }}>Smart Trip Calibration:</strong> {firstTpl.calibrationNote}
              </div>
            </div>
          )}

          {/* Centered Target Budget Pill */}
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1.4rem' }}>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.55rem',
              background: 'var(--bg-surface-elevated)',
              border: '1px solid var(--border-medium)',
              borderRadius: 'var(--radius-full)',
              padding: '0.4rem 1.15rem',
              boxShadow: '0 2px 10px rgba(0, 0, 0, 0.18)'
            }}>
              <Wallet size={14} color="var(--accent-sunset)" />
              <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                Target Budget:
              </span>
              <strong style={{ color: 'var(--accent-sunset-light)', fontSize: '0.94rem', fontWeight: 800 }}>
                {formatCurrency(targetBudget, currency)}
              </strong>
            </div>
          </div>

          {/* Blueprint Selection Grid */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: hasMultiple ? 'repeat(auto-fit, minmax(320px, 1fr))' : '1fr',
              gap: '1.25rem',
              marginBottom: '1.65rem'
            }}
          >
            {templates.map((tpl, tplIdx) => (
              <div
                key={tpl.id || tplIdx}
                style={{
                  background: 'var(--bg-surface-elevated)',
                  border: tplIdx === 0 ? '1px solid var(--border-accent)' : '1px solid var(--border-medium)',
                  borderRadius: 'var(--radius-lg)',
                  padding: '1.5rem',
                  display: 'flex',
                  flexDirection: 'column',
                  boxShadow: '0 8px 24px rgba(0, 0, 0, 0.25)',
                  position: 'relative',
                  overflow: 'hidden',
                  boxSizing: 'border-box'
                }}
              >
                {/* Card Badge and Duration */}
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '0.5rem',
                  marginBottom: '0.85rem'
                }}>
                  <span
                    style={{
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      padding: '0.28rem 0.75rem',
                      borderRadius: 'var(--radius-full)',
                      background: tplIdx === 0 ? 'rgba(255, 107, 74, 0.12)' : 'rgba(56, 189, 248, 0.12)',
                      border: tplIdx === 0 ? '1px solid rgba(255, 107, 74, 0.35)' : '1px solid rgba(56, 189, 248, 0.35)',
                      color: tplIdx === 0 ? 'var(--accent-sunset-light)' : '#7dd3fc',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem'
                    }}
                  >
                    {tplIdx === 0 ? '✨ Balanced Trail' : '⚡ Action-Packed Pace'}
                  </span>
                  <span style={{
                    fontSize: '0.75rem',
                    color: 'var(--text-muted)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.3rem',
                    flexShrink: 0
                  }}>
                    <Calendar size={12} color="var(--accent-sunset)" />
                    <span>{tpl.days.length} Days Circuit</span>
                  </span>
                </div>

                {/* Card Title */}
                <h4 style={{
                  fontSize: '1.2rem',
                  fontWeight: 800,
                  lineHeight: '1.35',
                  marginBottom: '0.45rem',
                  color: 'var(--text-primary)'
                }}>
                  {tpl.title}
                </h4>

                {/* Tagline description */}
                <p style={{
                  fontSize: '0.86rem',
                  color: 'var(--text-secondary)',
                  lineHeight: '1.45',
                  marginBottom: '1rem'
                }}>
                  {tpl.tagline}
                </p>

                {/* Estimated Budget Badge */}
                {tpl.budget && (
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 'var(--radius-md)',
                    padding: '0.45rem 0.75rem',
                    marginBottom: '1rem',
                    fontSize: '0.8rem'
                  }}>
                    <span style={{ color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                      <Wallet size={13} color="var(--accent-sunset)" /> Est. Plan Budget:
                    </span>
                    <strong style={{ color: 'var(--text-primary)', fontWeight: 800, fontSize: '0.9rem' }}>
                      {formatCurrency(tpl.budget, currency)}
                    </strong>
                  </div>
                )}

                {/* Places Included Short Form Preview */}
                <div style={{
                  marginBottom: '1.4rem',
                  borderTop: '1px solid var(--border-subtle)',
                  paddingTop: '0.75rem'
                }}>
                  <div style={{
                    fontSize: '0.72rem',
                    fontWeight: 800,
                    color: 'var(--text-muted)',
                    marginBottom: '0.45rem',
                    textTransform: 'uppercase',
                    letterSpacing: '0.04em'
                  }}>
                    Top Places Included
                  </div>
                  <div style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '0.4rem'
                  }}>
                    {getTemplateKeyPlaces(tpl).map((place, idx) => (
                      <span
                        key={idx}
                        style={{
                          fontSize: '0.74rem',
                          color: 'var(--text-secondary)',
                          background: 'var(--bg-surface)',
                          border: '1px solid var(--border-subtle)',
                          borderRadius: 'var(--radius-sm)',
                          padding: '0.22rem 0.55rem',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.28rem'
                        }}
                        title={place}
                      >
                        <MapPin size={11} color="var(--accent-sunset)" style={{ flexShrink: 0 }} />
                        <span>{place}</span>
                      </span>
                    ))}
                  </div>
                </div>

                {/* Action Buttons: Preview and Choose Itinerary */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1.35fr',
                    gap: '0.75rem',
                    marginTop: 'auto'
                  }}
                >
                  <button
                    type="button"
                    className="btn btn-secondary btn-md"
                    onClick={() => setPreviewTemplate(tpl)}
                    style={{
                      padding: '0.65rem 0.75rem',
                      fontSize: '0.88rem',
                      fontWeight: 700,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.4rem'
                    }}
                    title="Preview full Day-by-Day Plan"
                  >
                    <Eye size={15} />
                    <span>Preview Plan</span>
                  </button>

                  <button
                    type="button"
                    className="btn btn-primary btn-md"
                    onClick={() => onSelectTemplate(tpl)}
                    style={{
                      padding: '0.65rem 0.75rem',
                      fontSize: '0.88rem',
                      fontWeight: 700,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.4rem'
                    }}
                  >
                    <span>Choose Itinerary →</span>
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Or Self Plan button */}
          <div style={{
            textAlign: 'center',
            borderTop: '1px solid var(--border-subtle)',
            paddingTop: '1.4rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.85rem',
            flexWrap: 'wrap'
          }}>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>
              Prefer to handpick every spot yourself?
            </span>
            <button className="btn btn-secondary btn-sm" onClick={onSelfPlan}>
              <Compass size={15} />
              <span>Start Blank Self-Plan</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
