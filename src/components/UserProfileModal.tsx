import React, { useState, useRef } from 'react';
import {
  X,
  User as UserIcon,
  Download,
  LogOut,
  Save,
  Globe,
  Camera,
  RotateCcw,
  Trash2,
  Phone,
  Coins,
  Loader2
} from 'lucide-react';
import type { User, UserStats } from '../types/auth';
import { type Trip, SUPPORTED_CURRENCIES } from '../types/trip';
import { updateUserProfile, computeUserStats } from '../services/auth';
import { ALL_WORLD_COUNTRIES, setUserHomeCountry } from '../services/travelTrackerStorage';
import { getDefaultAvatarUrl, processProfileImageFile } from '../services/timezoneUtils';
import { useToast } from './Toast';
import { CustomDropdown } from './common/CustomDropdown';

interface UserProfileModalProps {
  isOpen: boolean;
  user: User;
  stats?: UserStats;
  trips?: Trip[];
  onUpdateUser: (updatedUser: User) => void;
  onSignOut: () => void;
  onClose: () => void;
}

export const UserProfileModal: React.FC<UserProfileModalProps> = ({
  isOpen,
  user,
  stats,
  trips = [],
  onUpdateUser,
  onSignOut,
  onClose
}) => {
  const userStats = stats || computeUserStats(trips);
  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone || '');
  const [bio, setBio] = useState(user.bio || '');
  const [homeCountry, setHomeCountry] = useState(user.homeCountry || 'US');
  const [preferredCurrency, setPreferredCurrency] = useState(user.preferredCurrency ? user.preferredCurrency.slice(0, 3).toUpperCase() : 'INR');
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl || getDefaultAvatarUrl(user.name));
  const [avatarOffset, setAvatarOffset] = useState(1);
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const toast = useToast();

  if (!isOpen) return null;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const dataUrl = await processProfileImageFile(file);
      setAvatarUrl(dataUrl);
      toast.success('Photo uploaded! Click "Save Changes" to apply.', 'Photo Updated');
    } catch (err: any) {
      toast.error(err?.message || 'Failed to process image');
    } finally {
      setIsUploading(false);
    }
  };

  const handleRollAvatar = () => {
    const nextOffset = avatarOffset + 1;
    setAvatarOffset(nextOffset);
    setAvatarUrl(getDefaultAvatarUrl(name || 'Traveler', nextOffset));
  };

  const handleRemovePhoto = () => {
    setAvatarUrl(getDefaultAvatarUrl(name || 'Traveler'));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Please enter a valid name');
      return;
    }

    if (!homeCountry) {
      toast.error('Please select your home country for My Atlas');
      return;
    }

    setIsSaving(true);
    try {
      const updated = updateUserProfile(user.id, {
        name: name.trim(),
        phone: phone.trim() || undefined,
        bio: bio.trim(),
        homeCountry,
        preferredCurrency,
        avatarUrl
      });

      // Synchronize My Atlas Home Country with User Profile Home Country
      setUserHomeCountry(homeCountry, user.id);

      onUpdateUser(updated);
      toast.success('Profile preferences updated!');
      onClose();
    } catch (err: any) {
      toast.error(err.message || 'Failed to update profile');
    } finally {
      setIsSaving(false);
    }
  };

  const handleExportData = () => {
    const exportPayload = {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        createdAt: user.createdAt
      },
      stats: userStats,
      trips,
      exportedAt: new Date().toISOString()
    };

    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(exportPayload, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `triptrail_data_${user.name.toLowerCase().replace(/\s+/g, '_')}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();

    toast.info('All your trip plans, photos, and statistics have been downloaded.', 'Data Exported');
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-content" style={{ maxWidth: '640px', padding: '0', overflow: 'hidden' }}>
        {/* Header with Avatar Banner */}
        <div style={{
          padding: '2rem',
          background: 'linear-gradient(135deg, rgba(255,107,74,0.15) 0%, rgba(56,189,248,0.1) 100%)',
          borderBottom: '1px solid var(--border-subtle)',
          position: 'relative'
        }}>
          <button
            className="modal-close-btn"
            style={{ position: 'absolute', top: '1.25rem', right: '1.25rem' }}
            onClick={onClose}
          >
            <X size={16} />
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
            <div style={{ position: 'relative' }}>
              <div style={{
                width: '74px',
                height: '74px',
                borderRadius: '50%',
                background: 'var(--bg-surface-elevated)',
                border: '2.5px solid var(--accent-sunset)',
                overflow: 'hidden',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: 'var(--shadow-md)'
              }}>
                {avatarUrl ? (
                  <img src={avatarUrl} alt={user.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  <UserIcon size={32} color="var(--accent-sunset-light)" />
                )}
                {isUploading && (
                  <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%' }}>
                    <Loader2 size={20} className="spin" color="#ffffff" />
                  </div>
                )}
              </div>
            </div>

            <div>
              <h2 style={{ fontSize: '1.4rem', marginBottom: '0.2rem', color: 'var(--text-primary)' }}>{user.name}</h2>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: 0 }}>{user.email}</p>
              
              {/* Photo Upload & Change Buttons */}
              <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.5rem' }}>
                <input
                  type="file"
                  ref={fileInputRef}
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={handleFileUpload}
                />
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ fontSize: '0.72rem', padding: '0.25rem 0.55rem' }}
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                >
                  <Camera size={12} />
                  <span>Upload Photo</span>
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ fontSize: '0.72rem', padding: '0.25rem 0.55rem' }}
                  onClick={handleRollAvatar}
                  title="Generate cute avatar"
                >
                  <RotateCcw size={12} />
                  <span>Roll Avatar</span>
                </button>
                {avatarUrl && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ fontSize: '0.72rem', padding: '0.25rem 0.45rem' }}
                    onClick={handleRemovePhoto}
                    title="Reset to default avatar"
                  >
                    <Trash2 size={12} color="var(--text-muted)" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Travel Stats Shelf */}
        <div className="modal-user-stats-grid">
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '1.3rem', fontWeight: 900, color: 'var(--accent-sunset-light)', fontFamily: 'var(--font-heading)' }}>
              {userStats.totalTrips}
            </div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Trips</div>
          </div>

          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '1.3rem', fontWeight: 900, color: 'var(--accent-emerald)', fontFamily: 'var(--font-heading)' }}>
              {userStats.completedTrips}
            </div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Completed</div>
          </div>

          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '1.3rem', fontWeight: 900, color: 'var(--accent-azure)', fontFamily: 'var(--font-heading)' }}>
              {userStats.totalPlacesVisited}
            </div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Stops</div>
          </div>

          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '1.3rem', fontWeight: 900, color: 'var(--accent-gold)', fontFamily: 'var(--font-heading)' }}>
              {userStats.totalPhotosCaptured}
            </div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Photos</div>
          </div>
        </div>

        {/* Edit Form */}
        <form onSubmit={handleSave} noValidate style={{ padding: '1.75rem 2rem' }}>
          <div className="modal-form-grid-2">
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input
                type="text"
                className="input-field"
                value={name}
                onChange={(e) => setName(e.target.value)}
                style={{ paddingLeft: '1rem' }}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Phone Number (Optional)</label>
              <div className="input-wrapper">
                <Phone className="input-icon" size={16} />
                <input
                  type="tel"
                  className="input-field"
                  placeholder="+1 (555) 019-2834"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="modal-form-grid-2">
            <div className="form-group">
              <label className="form-label">Home Country (My Atlas)</label>
              <CustomDropdown<string>
                options={ALL_WORLD_COUNTRIES.map((c) => ({
                  value: c.code,
                  label: `${c.name} (${c.code})`,
                  icon: <span>{c.flag}</span>
                }))}
                value={homeCountry}
                onChange={(val) => setHomeCountry(val)}
                minWidth="100%"
                icon={<Globe size={16} />}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Currency (App & Expenses)</label>
              <CustomDropdown<string>
                options={Object.values(SUPPORTED_CURRENCIES).map((curr) => ({
                  value: curr.code,
                  label: `${curr.code} - ${curr.name}`,
                  icon: <span>{curr.symbol}</span>
                }))}
                value={preferredCurrency}
                onChange={(val) => setPreferredCurrency(val)}
                minWidth="100%"
                icon={<Coins size={16} />}
              />
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: '1.25rem' }}>
            <label className="form-label">Bio / Traveler Style</label>
            <textarea
              className="input-field"
              rows={2}
              style={{ padding: '0.75rem 1rem', resize: 'none', height: '65px' }}
              placeholder="Seeking hidden alleys, road trips, and mountain sunrises..."
              value={bio}
              onChange={(e) => setBio(e.target.value)}
            />
          </div>

          {/* Support the Creator Card */}
          <div
            style={{
              background: 'linear-gradient(135deg, rgba(255, 221, 0, 0.08) 0%, rgba(251, 176, 52, 0.15) 100%)',
              border: '1px solid rgba(251, 176, 52, 0.35)',
              borderRadius: 'var(--radius-lg)',
              padding: '0.85rem 1rem',
              marginTop: '1.25rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.75rem'
            }}
          >
            <div>
              <div style={{ fontSize: '0.82rem', fontWeight: 800, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <span>☕</span>
                <span>Enjoying TripTrail?</span>
              </div>
              <p style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', margin: '2px 0 0', lineHeight: 1.35 }}>
                TripTrail is built & maintained by a solo creator. Help keep it 100% ad-free, fuel new enhancements, and grow our traveler community with a coffee!
              </p>
            </div>
            <a
              href="https://buymeacoffee.com/singhamit18"
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-sm"
              style={{
                background: 'linear-gradient(135deg, #ffdd00 0%, #fbb034 100%)',
                color: '#111827',
                fontWeight: 800,
                fontSize: '0.75rem',
                padding: '0.35rem 0.75rem',
                borderRadius: '9999px',
                textDecoration: 'none',
                flexShrink: 0,
                boxShadow: '0 2px 6px rgba(251, 176, 52, 0.35)'
              }}
            >
              Buy a Coffee ☕
            </a>
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.5rem', borderTop: '1px solid var(--border-subtle)', paddingTop: '1.25rem' }}>
            <div style={{ display: 'flex', gap: '0.6rem' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleExportData}
                title="Export all trips, photos and data as JSON"
              >
                <Download size={14} />
                <span>Export My Data</span>
              </button>

              <button
                type="button"
                className="btn btn-sm"
                style={{ color: '#f43f5e', background: 'rgba(244, 63, 94, 0.1)', border: '1px solid rgba(244, 63, 94, 0.25)' }}
                onClick={() => {
                  onSignOut();
                  onClose();
                }}
              >
                <LogOut size={14} />
                <span>Sign Out</span>
              </button>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={isSaving}
            >
              <Save size={15} />
              <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
