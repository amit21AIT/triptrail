import React, { useState, useRef, useEffect } from 'react';
import {
  Camera,
  RotateCcw,
  Trash2,
  MapPin,
  Phone,
  Mail,
  User as UserIcon,
  Sparkles,
  ArrowRight,
  Loader2
} from 'lucide-react';
import type { User, UserProfileUpdates } from '../../types/auth';
import { ALL_WORLD_COUNTRIES, setUserHomeCountry } from '../../services/travelTrackerStorage';
import { getDefaultAvatarUrl, processProfileImageFile } from '../../services/timezoneUtils';
import { useToast } from '../Toast';
import { CustomDropdown } from '../common/CustomDropdown';

interface NewUserProfileModalProps {
  isOpen: boolean;
  user: User;
  onComplete: (updates: UserProfileUpdates) => Promise<void> | void;
}

export const NewUserProfileModal: React.FC<NewUserProfileModalProps> = ({
  isOpen,
  user,
  onComplete
}) => {
  const [name, setName] = useState(user.name || '');
  const [phone, setPhone] = useState(user.phone || '');
  const [homeCountry, setHomeCountry] = useState(user.homeCountry || 'US');
  const [bio, setBio] = useState(user.bio || '');
  const [avatarUrl, setAvatarUrl] = useState<string>(user.avatarUrl || getDefaultAvatarUrl(user.name || 'Traveler'));
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [avatarSeedOffset, setAvatarSeedOffset] = useState(1);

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
      toast.success('Profile photo uploaded!', 'Photo Updated');
    } catch (err: any) {
      toast.error(err?.message || 'Failed to upload photo', 'Upload Error');
    } finally {
      setIsUploading(false);
    }
  };

  const handleRollAvatar = () => {
    const nextOffset = avatarSeedOffset + 1;
    setAvatarSeedOffset(nextOffset);
    setAvatarUrl(getDefaultAvatarUrl(name || 'Traveler', nextOffset));
  };

  const handleRemovePhoto = () => {
    setAvatarUrl(getDefaultAvatarUrl(name || 'Traveler'));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalName = name.trim() || user.name || 'Traveler';
    const finalHomeCountry = homeCountry || user.homeCountry || 'IN';

    setIsSubmitting(true);
    try {
      const profileUpdates: UserProfileUpdates = {
        name: finalName,
        phone: phone.trim() || undefined,
        homeCountry: finalHomeCountry,
        bio: bio.trim(),
        avatarUrl,
        isProfileCompleted: true
      };

      await onComplete(profileUpdates);
      // Synchronize My Atlas only after the server has accepted the profile.
      setUserHomeCountry(finalHomeCountry, user.id);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to save profile');
      setIsSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" style={{ zIndex: 9999 }}>
      <div
        className="modal-content modal-sheet profile-modal-content"
        style={{
          maxWidth: '540px',
          borderRadius: 'var(--radius-2xl, 24px)',
          animation: 'modalSlideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1)'
        }}
      >
        {/* Pinned Banner Header */}
        <div className="modal-sheet-header onboarding-modal-header">
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.25rem 0.75rem',
              background: 'rgba(255, 107, 74, 0.15)',
              color: 'var(--accent-sunset)',
              borderRadius: 'var(--radius-full)',
              fontSize: '0.72rem',
              fontWeight: 800,
              letterSpacing: '0.05em',
              marginBottom: '0.55rem'
            }}
          >
            <Sparkles size={13} />
            WELCOME TO TRIPTRAIL
          </div>

          <h2 style={{ fontSize: '1.4rem', fontWeight: 800, margin: '0 0 0.3rem', color: 'var(--text-primary)' }}>
            Complete Your Traveler Profile
          </h2>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.4 }}>
            Personalize your account, set your home country for My Atlas, and choose your profile photo.
          </p>
        </div>

        {/* Profile Setup Form (Flex Column: Inner Scroll Body + Pinned Footer CTA) */}
        <form onSubmit={handleSubmit} noValidate className="modal-sheet-form">
          <div className="modal-scroll-body onboarding-modal-body">
            {/* Avatar Upload / Generator Controls */}
            <div className="onboarding-avatar-card">
              <div style={{ position: 'relative' }}>
                <img
                  src={avatarUrl}
                  alt={name || 'Profile Avatar'}
                  className="onboarding-avatar-img"
                />
                {isUploading && (
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      borderRadius: '50%',
                      background: 'rgba(0,0,0,0.6)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    <Loader2 size={24} className="spin" color="#ffffff" />
                  </div>
                )}
              </div>

              <input
                type="file"
                ref={fileInputRef}
                accept="image/*"
                style={{ display: 'none' }}
                onChange={handleFileUpload}
              />

              {/* Photo Action Buttons */}
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center' }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ height: '34px', padding: '0 0.8rem', borderRadius: 'var(--radius-full)' }}
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                >
                  <Camera size={14} />
                  <span>Upload Photo</span>
                </button>

                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ height: '34px', padding: '0 0.8rem', borderRadius: 'var(--radius-full)' }}
                  onClick={handleRollAvatar}
                  title="Generate another cute avatar"
                >
                  <RotateCcw size={14} />
                  <span>Roll Avatar</span>
                </button>

                {avatarUrl && (
                  <button
                    type="button"
                    className="btn btn-sm"
                    style={{
                      height: '34px',
                      width: '34px',
                      padding: 0,
                      borderRadius: 'var(--radius-full)',
                      color: '#f43f5e',
                      background: 'rgba(244, 63, 94, 0.1)',
                      border: '1px solid rgba(244, 63, 94, 0.28)'
                    }}
                    onClick={handleRemovePhoto}
                    title="Reset to default avatar"
                    aria-label="Reset to default avatar"
                  >
                    <Trash2 size={14} color="#f43f5e" />
                  </button>
                )}
              </div>
              <span style={{ fontSize: '0.73rem', color: 'var(--text-muted)', textAlign: 'center', lineHeight: 1.35 }}>
                Upload your own photo or use our generated wanderlust avatars.
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {/* Full Name */}
              <div className="form-group">
                <label className="form-label">
                  Full Name
                </label>
                <div className="input-wrapper">
                  <UserIcon size={16} className="input-icon" />
                  <input
                    type="text"
                    className="input-field"
                    placeholder="e.g. Maya Lin"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
              </div>

              {/* Email (Read-only) */}
              <div className="form-group">
                <label className="form-label">Email Address</label>
                <div className="input-wrapper">
                  <Mail size={16} className="input-icon" />
                  <input
                    type="email"
                    disabled
                    className="input-field"
                    style={{ opacity: 0.75, cursor: 'not-allowed' }}
                    value={user.email}
                  />
                </div>
              </div>

              {/* Phone Number (Optional) */}
              <div className="form-group">
                <label className="form-label">
                  Phone Number <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>(Optional)</span>
                </label>
                <div className="input-wrapper">
                  <Phone size={16} className="input-icon" />
                  <input
                    type="tel"
                    className="input-field"
                    placeholder="+1 (555) 019-2834"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
              </div>

              {/* Home Country (Mandatory) */}
              <div className="form-group">
                <label className="form-label">
                  Home Country (My Atlas)
                </label>
                <CustomDropdown<string>
                  options={ALL_WORLD_COUNTRIES.map((c) => ({
                    value: c.code,
                    label: `${c.name} (${c.code})`,
                    icon: <span>{c.flag}</span>
                  }))}
                  value={homeCountry}
                  onChange={(val) => setHomeCountry(val)}
                  minWidth="100%"
                  direction="up"
                  searchable={true}
                  searchPlaceholder="Search country or code..."
                  icon={<MapPin size={16} />}
                />
                <span style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginTop: '0.3rem', display: 'block', lineHeight: 1.35 }}>
                  Your home country automatically populates the "Home Country" state map in My Atlas.
                </span>
              </div>

              {/* Traveler Bio */}
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">
                  Traveler Bio <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>(Optional)</span>
                </label>
                <textarea
                  className="input-field"
                  rows={2}
                  style={{ padding: '0.75rem 0.95rem', resize: 'none', minHeight: '72px', height: '72px' }}
                  placeholder="Passionate photographer, food lover & weekend mountain hiker..."
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Pinned Submit Footer */}
          <div className="modal-sheet-footer">
            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', padding: '0.85rem 1.25rem', justifyContent: 'center' }}
              disabled={isSubmitting || isUploading}
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={16} className="spin" />
                  <span>Saving Profile...</span>
                </>
              ) : (
                <>
                  <span>Save Profile & Start Exploring</span>
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
