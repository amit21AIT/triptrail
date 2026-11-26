import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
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
  Loader2,
  BookOpen,
  MessageSquare,
  Sparkles
} from 'lucide-react';
import type { User, UserProfileUpdates, UserStats } from '../types/auth';
import { type Trip, SUPPORTED_CURRENCIES } from '../types/trip';
import { computeUserStats } from '../services/auth';
import { ALL_WORLD_COUNTRIES, setUserHomeCountry } from '../services/travelTrackerStorage';
import { getDefaultAvatarUrl, processProfileImageFile } from '../services/timezoneUtils';
import { useToast } from './Toast';
import { CustomDropdown } from './common/CustomDropdown';

interface UserProfileModalProps {
  isOpen: boolean;
  user: User;
  stats?: UserStats;
  trips?: Trip[];
  onUpdateUser: (updates: UserProfileUpdates) => Promise<User>;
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
  const navigate = useNavigate();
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

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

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

  const handleSave = async (e: React.FormEvent) => {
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
      await onUpdateUser({
        name: name.trim(),
        phone: phone.trim() || undefined,
        bio: bio.trim(),
        homeCountry,
        preferredCurrency,
        avatarUrl
      });

      setUserHomeCountry(homeCountry, user.id);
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
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-content modal-sheet profile-modal-content"
        style={{
          maxWidth: '620px',
          borderRadius: 'var(--radius-2xl, 24px)',
          border: '1px solid var(--border-subtle)',
          boxShadow: '0 25px 60px -12px rgba(0, 0, 0, 0.6), 0 0 40px rgba(255, 107, 74, 0.08)',
          background: 'var(--bg-surface)'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* =========================================================================
            HEADER: Sunset Gradient Glow & Identity Card (Pinned)
           ========================================================================= */}
        <div
          className="modal-sheet-header profile-modal-header"
          style={{
            padding: '1.5rem 1.75rem 1.25rem',
            background: 'linear-gradient(135deg, rgba(255, 107, 74, 0.16) 0%, rgba(244, 63, 94, 0.08) 50%, rgba(56, 189, 248, 0.06) 100%)',
            borderBottom: '1px solid var(--border-subtle)',
            position: 'relative'
          }}
        >
          <button
            type="button"
            className="modal-close-btn"
            style={{
              position: 'absolute',
              top: '1rem',
              right: '1rem',
              background: 'rgba(255, 255, 255, 0.08)',
              border: '1px solid var(--border-subtle)'
            }}
            onClick={onClose}
            aria-label="Close profile modal"
          >
            <X size={16} />
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            {/* Avatar with Sunset Ring */}
            <div style={{ position: 'relative', flexShrink: 0 }}>
              <div
                className="profile-modal-avatar"
                style={{
                  width: '72px',
                  height: '72px',
                  borderRadius: '50%',
                  background: 'var(--bg-surface)',
                  border: '2.5px solid var(--accent-sunset)',
                  overflow: 'hidden',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 8px 24px rgba(255, 107, 74, 0.25)'
                }}
              >
                {avatarUrl ? (
                  <img src={avatarUrl} alt={user.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  <UserIcon size={34} color="var(--accent-sunset-light)" />
                )}
                {isUploading && (
                  <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%' }}>
                    <Loader2 size={20} className="spin" color="#ffffff" />
                  </div>
                )}
              </div>
            </div>

            {/* Name, Email & Micro Photo Controls */}
            <div style={{ flex: 1, minWidth: 0, paddingRight: '2.25rem' }}>
              <h2
                style={{
                  fontSize: '1.35rem',
                  fontWeight: 800,
                  margin: '0 0 0.15rem',
                  color: 'var(--text-primary)',
                  letterSpacing: '-0.02em',
                  fontFamily: 'var(--font-heading)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap'
                }}
              >
                {user.name}
              </h2>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {user.email}
              </p>

              {/* Photo Action Pills */}
              <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '0.45rem', marginTop: '0.6rem' }}>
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
                  style={{
                    height: '32px',
                    fontSize: '0.74rem',
                    padding: '0 0.75rem',
                    borderRadius: 'var(--radius-full)',
                    background: 'rgba(255, 255, 255, 0.06)',
                    border: '1px solid var(--border-subtle)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem'
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                >
                  <Camera size={13} />
                  <span>Upload Photo</span>
                </button>

                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{
                    height: '32px',
                    fontSize: '0.74rem',
                    padding: '0 0.75rem',
                    borderRadius: 'var(--radius-full)',
                    background: 'rgba(255, 255, 255, 0.06)',
                    border: '1px solid var(--border-subtle)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem'
                  }}
                  onClick={handleRollAvatar}
                  title="Generate alternative avatar style"
                >
                  <RotateCcw size={13} />
                  <span>Roll Avatar</span>
                </button>

                {avatarUrl && (
                  <button
                    type="button"
                    className="btn btn-sm"
                    style={{
                      height: '32px',
                      width: '32px',
                      padding: 0,
                      borderRadius: 'var(--radius-full)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#f43f5e',
                      background: 'rgba(244, 63, 94, 0.08)',
                      border: '1px solid rgba(244, 63, 94, 0.25)',
                      boxSizing: 'border-box'
                    }}
                    onClick={handleRemovePhoto}
                    title="Reset to default avatar"
                  >
                    <Trash2 size={13} color="#f43f5e" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* =========================================================================
            FORM SHELL: Inner Scroll Body (Stats + Fields + Community) + Pinned Footer
           ========================================================================= */}
        <form onSubmit={handleSave} noValidate className="modal-sheet-form">
          <div className="modal-scroll-body">
            {/* TRAVEL STATS SHELF: Clean 4-Column Stat Tiles */}
            <div
              className="profile-modal-stats"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                padding: '0.9rem 1.5rem',
                background: 'var(--bg-surface-elevated)',
                borderBottom: '1px solid var(--border-subtle)',
                gap: '0.75rem'
              }}
            >
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '1.35rem', fontWeight: 900, color: 'var(--accent-sunset-light)', fontFamily: 'var(--font-heading)', lineHeight: 1.2 }}>
                  {userStats.totalTrips}
                </div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.05em', marginTop: '2px' }}>
                  Trips
                </div>
              </div>

              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '1.35rem', fontWeight: 900, color: 'var(--accent-emerald)', fontFamily: 'var(--font-heading)', lineHeight: 1.2 }}>
                  {userStats.completedTrips}
                </div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.05em', marginTop: '2px' }}>
                  Completed
                </div>
              </div>

              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '1.35rem', fontWeight: 900, color: 'var(--accent-azure)', fontFamily: 'var(--font-heading)', lineHeight: 1.2 }}>
                  {userStats.totalPlacesVisited}
                </div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.05em', marginTop: '2px' }}>
                  Stops
                </div>
              </div>

              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '1.35rem', fontWeight: 900, color: 'var(--accent-sunset)', fontFamily: 'var(--font-heading)', lineHeight: 1.2 }}>
                  {userStats.totalPhotosCaptured}
                </div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.05em', marginTop: '2px' }}>
                  Photos
                </div>
              </div>
            </div>

            <div className="profile-modal-body-pad">
              <div className="modal-form-grid-2" style={{ gap: '1rem', marginBottom: '1rem' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" style={{ fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                    Full Name
                  </label>
                  <input
                    type="text"
                    className="input-field"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    style={{ height: '44px', minHeight: '44px', padding: '0 0.9rem', boxSizing: 'border-box' }}
                  />
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" style={{ fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                    Phone Number (Optional)
                  </label>
                  <div className="input-wrapper" style={{ height: '44px' }}>
                    <Phone className="input-icon" size={15} />
                    <input
                      type="tel"
                      className="input-field"
                      placeholder="+1 (555) 019-2834"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      style={{ height: '44px', minHeight: '44px', padding: '0 0.9rem 0 2.75rem', boxSizing: 'border-box' }}
                    />
                  </div>
                </div>
              </div>

          <div className="modal-form-grid-2" style={{ gap: '1rem', marginBottom: '1rem' }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" style={{ fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                Home Country (My Atlas)
              </label>
              <CustomDropdown<string>
                className="profile-modal-dropdown"
                options={ALL_WORLD_COUNTRIES.map((c) => ({
                  value: c.code,
                  label: `${c.name} (${c.code})`,
                  icon: <span>{c.flag}</span>
                }))}
                value={homeCountry}
                onChange={(val) => setHomeCountry(val)}
                minWidth="100%"
                searchable={true}
                searchPlaceholder="Search country or code..."
                icon={<Globe size={15} />}
              />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" style={{ fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                Currency (App & Expenses)
              </label>
              <CustomDropdown<string>
                className="profile-modal-dropdown"
                options={Object.values(SUPPORTED_CURRENCIES).map((curr) => ({
                  value: curr.code,
                  label: `${curr.code} - ${curr.name}`,
                  icon: <span>{curr.symbol}</span>
                }))}
                value={preferredCurrency}
                onChange={(val) => setPreferredCurrency(val)}
                minWidth="100%"
                searchable={true}
                searchPlaceholder="Search currency..."
                icon={<Coins size={15} />}
              />
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: '1.25rem' }}>
            <label className="form-label" style={{ fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem' }}>
              Bio / Traveler Style
            </label>
            <textarea
              className="input-field"
              rows={2}
              style={{ padding: '0.65rem 0.9rem', resize: 'none', height: '64px', fontSize: '0.86rem', lineHeight: 1.45, boxSizing: 'border-box' }}
              placeholder="Seeking hidden alleys, road trips, and mountain sunrises..."
              value={bio}
              onChange={(e) => setBio(e.target.value)}
            />
          </div>

          {/* =========================================================================
              CLEAN COMMUNITY & QUICK DISCOVERY STRIP (Sleek & Eye-Pleasing)
             ========================================================================= */}
          <div className="profile-community-strip" style={{ marginBottom: 0 }}>
            {/* Left: Creator Project Tag */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0 }}>
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  background: 'rgba(255, 107, 74, 0.12)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}
              >
                <Sparkles size={15} color="var(--accent-sunset)" />
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1.2 }}>
                  TripTrail Community
                </div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <span>Visual Travel Planning Studio</span>
                </div>
              </div>
            </div>

            {/* Right: Sleek Action Pills (About, Contact, Coffee) */}
            <div className="profile-community-actions">
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  onClose();
                  navigate('/about');
                }}
                style={{
                  height: '32px',
                  fontSize: '0.76rem',
                  padding: '0 0.75rem',
                  borderRadius: 'var(--radius-full)',
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-primary)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  fontWeight: 600
                }}
                title="Read TripTrail Story & Mission"
              >
                <BookOpen size={13} color="var(--accent-sunset)" />
                <span>About</span>
              </button>

              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  onClose();
                  navigate('/contact');
                }}
                style={{
                  height: '32px',
                  fontSize: '0.76rem',
                  padding: '0 0.75rem',
                  borderRadius: 'var(--radius-full)',
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-primary)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  fontWeight: 600
                }}
                title="Send Feedback or Ask a Question"
              >
                <MessageSquare size={13} color="var(--accent-sunset)" />
                <span>Contact</span>
              </button>

              <a
                href="https://buymeacoffee.com/singhamit18"
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-sm"
                style={{
                  height: '32px',
                  fontSize: '0.76rem',
                  padding: '0 0.85rem',
                  borderRadius: 'var(--radius-full)',
                  background: 'linear-gradient(135deg, #ffdd00 0%, #fbb034 100%)',
                  color: '#0f172a',
                  fontWeight: 800,
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.3rem',
                  boxShadow: '0 2px 8px rgba(0, 0, 0, 0.25)',
                  border: 'none',
                  justifyContent: 'center'
                }}
                title="Support TripTrail on Buy Me a Coffee"
              >
                <span>☕ Coffee</span>
              </a>
            </div>
          </div>
          </div>
          </div>

          {/* =========================================================================
              FOOTER ACTIONS: Export Data, Sign Out, Save Changes (Pinned)
             ========================================================================= */}
          <div className="modal-sheet-footer profile-modal-footer">
            {/* Left Secondary Utilities */}
            <div className="profile-modal-footer-secondary">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleExportData}
                style={{
                  height: '42px',
                  fontSize: '0.82rem',
                  padding: '0 0.95rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  borderRadius: 'var(--radius-md)',
                  boxSizing: 'border-box'
                }}
                title="Export all trips, photos, and settings as JSON"
              >
                <Download size={14} />
                <span>Export Data</span>
              </button>

              <button
                type="button"
                className="btn btn-sm"
                style={{
                  height: '42px',
                  fontSize: '0.82rem',
                  padding: '0 0.95rem',
                  color: '#f43f5e',
                  background: 'rgba(244, 63, 94, 0.08)',
                  border: '1px solid rgba(244, 63, 94, 0.2)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  borderRadius: 'var(--radius-md)',
                  fontWeight: 600,
                  boxSizing: 'border-box'
                }}
                onClick={() => {
                  onSignOut();
                  onClose();
                }}
              >
                <LogOut size={14} />
                <span>Sign Out</span>
              </button>
            </div>

            {/* Right Primary Save Button */}
            <button
              type="submit"
              className="btn btn-primary profile-modal-footer-save"
              disabled={isSaving}
              style={{
                height: '42px',
                fontSize: '0.88rem',
                fontWeight: 800,
                padding: '0 1.35rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                borderRadius: 'var(--radius-md)',
                boxShadow: 'var(--shadow-glow)',
                boxSizing: 'border-box'
              }}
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
