import React, { useState, useRef } from 'react';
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
import type { User } from '../../types/auth';
import { ALL_WORLD_COUNTRIES, setUserHomeCountry } from '../../services/travelTrackerStorage';
import { getDefaultAvatarUrl, processProfileImageFile } from '../../services/timezoneUtils';
import { useToast } from '../Toast';
import { CustomDropdown } from '../common/CustomDropdown';

interface NewUserProfileModalProps {
  isOpen: boolean;
  user: User;
  onComplete: (updatedUser: User) => Promise<void> | void;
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
    const finalHomeCountry = homeCountry || 'US';

    setIsSubmitting(true);
    try {
      const updatedUserData: User = {
        ...user,
        name: finalName,
        phone: phone.trim() || undefined,
        homeCountry: finalHomeCountry,
        bio: bio.trim(),
        avatarUrl,
        isProfileCompleted: true,
        updatedAt: new Date().toISOString()
      };

      await onComplete(updatedUserData);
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
        className="modal-content"
        style={{
          maxWidth: '560px',
          padding: '0',
          overflow: 'hidden',
          borderRadius: 'var(--radius-2xl)',
          animation: 'modalSlideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1)'
        }}
      >
        {/* Banner Header */}
        <div
          style={{
            padding: '2rem 2rem 1.5rem',
            background: 'linear-gradient(135deg, rgba(255, 107, 74, 0.16) 0%, rgba(56, 189, 248, 0.12) 100%)',
            borderBottom: '1px solid var(--border-subtle)',
            textAlign: 'center'
          }}
        >
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.25rem 0.75rem',
              background: 'rgba(255, 107, 74, 0.15)',
              color: 'var(--accent-sunset)',
              borderRadius: 'var(--radius-full)',
              fontSize: '0.75rem',
              fontWeight: 800,
              letterSpacing: '0.05em',
              marginBottom: '0.75rem'
            }}
          >
            <Sparkles size={13} />
            WELCOME TO TRIPTRAIL
          </div>

          <h2 style={{ fontSize: '1.45rem', fontWeight: 800, margin: '0 0 0.4rem', color: 'var(--text-primary)' }}>
            Complete Your Traveler Profile
          </h2>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.4 }}>
            Personalize your account, set your home country for My Atlas, and choose your profile photo.
          </p>
        </div>

        {/* Profile Setup Form */}
        <form onSubmit={handleSubmit} noValidate style={{ padding: '1.75rem 2rem 2rem' }}>
          {/* Avatar Upload / Generator Controls */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '0.75rem',
              marginBottom: '1.75rem',
              padding: '1.25rem',
              background: 'var(--bg-surface)',
              borderRadius: 'var(--radius-xl)',
              border: '1px solid var(--border-subtle)'
            }}
          >
            <div style={{ position: 'relative' }}>
              <img
                src={avatarUrl}
                alt={name || 'Profile Avatar'}
                style={{
                  width: '92px',
                  height: '92px',
                  borderRadius: '50%',
                  objectFit: 'cover',
                  border: '3px solid var(--accent-sunset)',
                  boxShadow: '0 8px 24px rgba(255, 107, 74, 0.25)',
                  background: 'var(--bg-card)'
                }}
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
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'center' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
              >
                <Camera size={14} />
                <span>Upload Photo</span>
              </button>

              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleRollAvatar}
                title="Generate another cute avatar"
              >
                <RotateCcw size={14} />
                <span>Roll Avatar</span>
              </button>

              {avatarUrl && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={handleRemovePhoto}
                  title="Reset to default avatar"
                >
                  <Trash2 size={13} color="var(--text-muted)" />
                </button>
              )}
            </div>
            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
              Upload your own photo or use our generated wanderlust avatars.
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
            {/* Full Name */}
            <div className="form-group">
              <label className="form-label">
                Full Name
              </label>
              <div className="input-wrapper">
                <UserIcon size={17} className="input-icon" />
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
                <Mail size={17} className="input-icon" />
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
                <Phone size={17} className="input-icon" />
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
                searchable={true}
                searchPlaceholder="Search country or code..."
                icon={<MapPin size={17} />}
              />
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.3rem', display: 'block' }}>
                Your home country automatically populates the "Home Country" state map in My Atlas.
              </span>
            </div>

            {/* Traveler Bio */}
            <div className="form-group">
              <label className="form-label">
                Traveler Bio <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>(Optional)</span>
              </label>
              <textarea
                className="input-field"
                rows={2}
                style={{ padding: '0.75rem 1rem', resize: 'none', height: '70px' }}
                placeholder="Passionate photographer, food lover & weekend mountain hiker..."
                value={bio}
                onChange={(e) => setBio(e.target.value)}
              />
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', marginTop: '1.5rem', padding: '0.9rem', justifyContent: 'center' }}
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
        </form>
      </div>
    </div>
  );
};
