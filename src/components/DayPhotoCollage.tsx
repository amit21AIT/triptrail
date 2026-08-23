import React from 'react';
import { Sparkles, MapPin, Clock, Compass, Receipt } from 'lucide-react';
import type { Activity } from '../types/trip';
import { formatCurrency } from '../types/trip';
import { useAuth } from '../context/AuthContext';

interface DayPhotoCollageProps {
  dayNumber: number;
  dayTitle: string;
  dayTheme?: string;
  activities: Activity[];
  destination?: string;
  tripCoverImage?: string;
  daySpend?: { total: number; perPerson: number; count: number };
}

export const DayPhotoCollage: React.FC<DayPhotoCollageProps> = ({
  dayNumber,
  dayTitle,
  dayTheme,
  activities,
  destination,
  tripCoverImage,
  daySpend
}) => {
  const { currentUser } = useAuth();
  const currency = currentUser?.preferredCurrency || 'INR';
  const totalMinutes = activities.reduce((acc, a) => acc + (a.durationMinutes || 0), 0);
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  const timeStr = hours > 0 ? (mins > 0 ? `${hours}h ${mins}m` : `${hours} hours`) : `${mins} mins`;

  // Category counts
  const categoryCounts: Record<string, number> = {};
  activities.forEach(a => {
    categoryCounts[a.category] = (categoryCounts[a.category] || 0) + 1;
  });

  return (
    <div className="day-banner-card" style={{ position: 'relative', overflow: 'hidden' }}>
      {/* Ambient background glow & subtle gradient backdrop */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: tripCoverImage
            ? `linear-gradient(to right, rgba(15, 23, 42, 0.94) 0%, rgba(15, 23, 42, 0.85) 50%, rgba(15, 23, 42, 0.72) 100%), url(${tripCoverImage}) center/cover no-repeat`
            : 'linear-gradient(135deg, rgba(30, 41, 59, 0.95) 0%, rgba(15, 23, 42, 0.98) 100%)',
          zIndex: 0
        }}
      />

      {/* Decorative subtle ambient travel glow */}
      <div
        style={{
          position: 'absolute',
          top: '-30%',
          right: '-10%',
          width: '350px',
          height: '350px',
          background: 'radial-gradient(circle, rgba(255, 107, 74, 0.15) 0%, transparent 70%)',
          pointerEvents: 'none',
          zIndex: 1
        }}
      />

      <div className="day-banner-content" style={{ position: 'relative', zIndex: 2, padding: '1.75rem 2rem' }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          {/* Top meta tags */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap', marginBottom: '0.45rem' }}>
            <span className="badge badge-sunset" style={{ fontSize: '0.78rem', fontWeight: 800 }}>
              Day {dayNumber} Plan
            </span>

            {destination && (
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.3rem',
                fontSize: '0.78rem',
                fontWeight: 700,
                color: 'var(--text-secondary)',
                background: 'rgba(255, 255, 255, 0.08)',
                padding: '3px 10px',
                borderRadius: '6px',
                backdropFilter: 'blur(8px)'
              }}>
                <MapPin size={12} color="var(--accent-sunset)" />
                {destination}
              </span>
            )}

            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.3rem',
              fontSize: '0.78rem',
              fontWeight: 700,
              color: 'var(--text-secondary)',
              background: 'rgba(255, 255, 255, 0.08)',
              padding: '3px 10px',
              borderRadius: '6px',
              backdropFilter: 'blur(8px)'
            }}>
              <Compass size={12} color="#38bdf8" />
              {activities.length} {activities.length === 1 ? 'place' : 'places'}
            </span>

            {totalMinutes > 0 && (
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.3rem',
                fontSize: '0.78rem',
                fontWeight: 700,
                color: 'var(--text-secondary)',
                background: 'rgba(255, 255, 255, 0.08)',
                padding: '3px 10px',
                borderRadius: '6px',
                backdropFilter: 'blur(8px)'
              }}>
                <Clock size={12} color="#f59e0b" />
                {timeStr}
              </span>
            )}

            {/* Day Spend Badge (Per Person) */}
            {daySpend && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  fontSize: '0.78rem',
                  fontWeight: 800,
                  color: '#ffffff',
                  background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.28) 0%, rgba(5, 150, 105, 0.35) 100%)',
                  border: '1px solid rgba(16, 185, 129, 0.5)',
                  padding: '3px 10px',
                  borderRadius: '6px',
                  backdropFilter: 'blur(8px)',
                  boxShadow: '0 2px 8px rgba(16, 185, 129, 0.15)'
                }}
              >
                <Receipt size={12} color="#34d399" />
                <span>Day Spend: {formatCurrency(daySpend.perPerson, currency)}/p</span>
              </span>
            )}
          </div>

          {/* Title & Theme */}
          <h2 style={{ fontSize: '1.75rem', fontWeight: 800, margin: '0.2rem 0 0.35rem', color: '#ffffff', letterSpacing: '-0.02em' }}>
            {dayTitle}
          </h2>

          {dayTheme && (
            <p style={{ fontSize: '0.92rem', color: 'var(--accent-sunset-light)', display: 'flex', alignItems: 'center', gap: '0.35rem', fontWeight: 600, margin: 0 }}>
              <Sparkles size={14} />
              <span>{dayTheme}</span>
            </p>
          )}

          {/* Activity Category badges breakdown if any */}
          {Object.keys(categoryCounts).length > 0 && (
            <div style={{ display: 'flex', gap: '0.45rem', marginTop: '0.85rem', flexWrap: 'wrap' }}>
              {Object.entries(categoryCounts).map(([cat, count]) => (
                <span
                  key={cat}
                  style={{
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    textTransform: 'capitalize',
                    padding: '2px 8px',
                    borderRadius: '4px',
                    background: 'rgba(255, 107, 74, 0.14)',
                    color: '#ff8b70',
                    border: '1px solid rgba(255, 107, 74, 0.25)'
                  }}
                >
                  {cat}: {count}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
