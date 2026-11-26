import React, { useState, useMemo, useEffect } from 'react';
import {
  X,
  Lock,
  Globe,
  Copy,
  Check,
  QrCode,
  ExternalLink,
  BookOpen,
  Camera,
  MessageCircle,
  Send,
  Mail,
  Printer,
  Share2,
  ClipboardList
} from 'lucide-react';
import type { Trip } from '../types/trip';
import { useAuth } from '../context/AuthContext';
import { syncTripToPublicRegistry, generateTripShareHash } from '../services/shareService';
import { generateQRCodeSvg } from '../services/qrCodeUtils';
import { useToast } from './Toast';
import confetti from 'canvas-confetti';

interface ShareModalProps {
  isOpen: boolean;
  trip: Trip;
  shareType?: 'itinerary' | 'memories';
  initialTab?: 'itinerary' | 'memories';
  onClose: () => void;
  onUpdateTrip: (updatedTrip: Trip) => void;
  onExportPDF?: (type: 'itinerary' | 'memories') => void;
}

export const ShareModal: React.FC<ShareModalProps> = ({
  isOpen,
  trip,
  shareType,
  initialTab = 'itinerary',
  onClose,
  onUpdateTrip,
  onExportPDF
}) => {
  const { currentUser } = useAuth();
  const toast = useToast();

  // Interactive share mode switcher (defaults to requested shareType / initialTab)
  const [activeMode, setActiveMode] = useState<'itinerary' | 'memories'>(shareType || initialTab || 'itinerary');
  useEffect(() => {
    if (isOpen) {
      setActiveMode(shareType || initialTab || 'itinerary');
    }
  }, [isOpen, shareType, initialTab]);

  const currentMode = activeMode;
  const isItineraryMode = currentMode === 'itinerary';

  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [showQRCode, setShowQRCode] = useState(false);

  // Stable fallback slugs per trip.id so slugs never change across re-renders
  const fallbackShareSlug = useMemo(() => generateTripShareHash('tr'), [trip.id]);
  const fallbackMemoriesSlug = useMemo(() => generateTripShareHash('mem'), [trip.id]);
  const effectiveShareSlug = trip.shareSlug || fallbackShareSlug;
  const effectiveMemoriesShareSlug = trip.memoriesShareSlug || fallbackMemoriesSlug;
  const activeSlug = isItineraryMode ? effectiveShareSlug : effectiveMemoriesShareSlug;
  const currentShareUrl = `${window.location.origin}/share/${currentMode}/${encodeURIComponent(activeSlug)}`;

  // Ensure the trip has unique share hashes and is synced to public registry when modal opens
  useEffect(() => {
    if (!isOpen) return;

    const syncedTrip: Trip = {
      ...trip,
      shareSlug: effectiveShareSlug,
      memoriesShareSlug: effectiveMemoriesShareSlug,
      creatorName: trip.creatorName || currentUser?.name || 'Traveler',
      creatorAvatar: trip.creatorAvatar || currentUser?.avatarUrl || '',
      creatorBio: trip.creatorBio || currentUser?.bio || '',
      creatorHomeCountry: trip.creatorHomeCountry || currentUser?.homeCountry || '',
      updatedAt: new Date().toISOString()
    };

    if (trip.shareSlug !== effectiveShareSlug || trip.memoriesShareSlug !== effectiveMemoriesShareSlug) {
      onUpdateTrip(syncedTrip);
    }
    if (syncedTrip.isItineraryPublic || syncedTrip.isMemoriesPublic || syncedTrip.publishToCommunity) {
      void syncTripToPublicRegistry(syncedTrip, currentUser);
    }
  }, [isOpen, trip.id]);

  if (!isOpen) return null;

  const isPublic = isItineraryMode
    ? Boolean(trip.isItineraryPublic)
    : Boolean(trip.isMemoriesPublic);

  const handleTogglePrivacy = async (newPublicState: boolean) => {
    const updated: Trip = {
      ...trip,
      shareSlug: effectiveShareSlug,
      memoriesShareSlug: effectiveMemoriesShareSlug,
      [isItineraryMode ? 'isItineraryPublic' : 'isMemoriesPublic']: newPublicState,
      creatorName: trip.creatorName || currentUser?.name || 'Traveler',
      creatorAvatar: trip.creatorAvatar || currentUser?.avatarUrl || '',
      creatorBio: trip.creatorBio || currentUser?.bio || '',
      creatorHomeCountry: trip.creatorHomeCountry || currentUser?.homeCountry || '',
      updatedAt: new Date().toISOString()
    };

    onUpdateTrip(updated);
    await syncTripToPublicRegistry(updated, currentUser);

    if (newPublicState) {
      try {
        confetti({
          particleCount: 40,
          spread: 55,
          origin: { y: 0.6 }
        });
      } catch {
        // Safe fallback
      }
      toast.success(
        `${isItineraryMode ? 'Itinerary Magazine' : 'Trip Memories'} is now public! Anyone with the link can view.`,
        '🌐 Public Link Enabled'
      );
    } else {
      toast.info(
        `${isItineraryMode ? 'Itinerary Magazine' : 'Trip Memories'} is now private.`,
        '🔒 Private Mode'
      );
    }
  };

  const ensurePublicForSharing = async () => {
    if (isPublic) return;
    const updated: Trip = {
      ...trip,
      shareSlug: effectiveShareSlug,
      memoriesShareSlug: effectiveMemoriesShareSlug,
      [isItineraryMode ? 'isItineraryPublic' : 'isMemoriesPublic']: true,
      creatorName: trip.creatorName || currentUser?.name || 'Traveler',
      creatorAvatar: trip.creatorAvatar || currentUser?.avatarUrl || '',
      creatorBio: trip.creatorBio || currentUser?.bio || '',
      creatorHomeCountry: trip.creatorHomeCountry || currentUser?.homeCountry || '',
      updatedAt: new Date().toISOString()
    };
    onUpdateTrip(updated);
    await syncTripToPublicRegistry(updated, currentUser);
  };

  const handleCopyLink = async () => {
    await ensurePublicForSharing();
    await navigator.clipboard.writeText(currentShareUrl);
    setCopiedLink(true);
    toast.success('Public link enabled & copied to clipboard!', 'Link Copied');
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleCopyFormattedSummary = async () => {
    await ensurePublicForSharing();
    const lines: string[] = [
      `✈️ ${trip.title} — ${trip.destination} (${trip.daysCount} ${trip.daysCount === 1 ? 'Day' : 'Days'})`,
      ''
    ];
    for (const day of trip.days) {
      lines.push(`📅 Day ${day.dayNumber}: ${day.title}`);
      if (day.activities.length === 0) {
        lines.push('  • Leisure / Free exploration');
      } else {
        day.activities.forEach((act, idx) => {
          lines.push(`  ${idx + 1}. ${act.name} (${act.timeOfDay})`);
        });
      }
      lines.push('');
    }
    lines.push(`🔗 Full interactive ${isItineraryMode ? 'itinerary' : 'scrapbook'}: ${currentShareUrl}`);
    await navigator.clipboard.writeText(lines.join('\n'));
    setCopiedSummary(true);
    toast.success('Copied formatted day-by-day summary & link!', 'Summary Copied');
    setTimeout(() => setCopiedSummary(false), 2000);
  };

  const shareText = isItineraryMode
    ? `Check out my ${trip.destination} (${trip.daysCount} Days) itinerary on TripTrail! 🌍✈️`
    : `Explore my ${trip.destination} Polaroid scrapbook & travel memories on TripTrail! 📸✨`;

  const handleShareWhatsApp = async () => {
    await ensurePublicForSharing();
    const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(`${shareText}\n${currentShareUrl}`)}`;
    window.open(url, '_blank');
  };

  const handleShareTwitter = async () => {
    await ensurePublicForSharing();
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(currentShareUrl)}`;
    window.open(url, '_blank');
  };

  const handleShareTelegram = async () => {
    await ensurePublicForSharing();
    const url = `https://t.me/share/url?url=${encodeURIComponent(currentShareUrl)}&text=${encodeURIComponent(shareText)}`;
    window.open(url, '_blank');
  };

  const handleShareEmail = async () => {
    await ensurePublicForSharing();
    const subject = encodeURIComponent(`My ${trip.destination} Trip ${isItineraryMode ? 'Itinerary' : 'Memories'}`);
    const body = encodeURIComponent(`Hey!\n\nCheck out my trip:\n${shareText}\n\n${currentShareUrl}`);
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-content modal-sheet"
        style={{
          maxWidth: '520px',
          width: '92%'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Standard Modal Header */}
        <div className="modal-header">
          <div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>
              {isItineraryMode ? 'Share Itinerary Magazine' : 'Share Trip Memories'}
            </h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: '4px 0 0' }}>
              {trip.destination} • {trip.daysCount} {trip.daysCount === 1 ? 'Day' : 'Days'} {isItineraryMode ? 'Guide' : 'Scrapbook'}
            </p>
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

        {/* Modal Body */}
        <div className="modal-body modal-scroll-body" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Mode Switcher: Itinerary vs Trip Memories */}
          <div
            style={{
              display: 'flex',
              gap: '0.35rem',
              padding: '0.28rem',
              borderRadius: 'var(--radius-full)',
              background: 'var(--bg-surface-elevated)',
              border: '1px solid var(--border-subtle)'
            }}
          >
            <button
              type="button"
              className={`btn btn-sm ${isItineraryMode ? 'btn-primary' : 'btn-secondary'}`}
              style={{ flex: 1, borderRadius: 'var(--radius-full)', border: 'none', background: isItineraryMode ? undefined : 'transparent' }}
              onClick={() => { setActiveMode('itinerary'); setCopiedLink(false); }}
            >
              <BookOpen size={14} />
              <span>Itinerary</span>
            </button>
            <button
              type="button"
              className={`btn btn-sm ${!isItineraryMode ? 'btn-primary' : 'btn-secondary'}`}
              style={{ flex: 1, borderRadius: 'var(--radius-full)', border: 'none', background: !isItineraryMode ? undefined : 'transparent' }}
              onClick={() => { setActiveMode('memories'); setCopiedLink(false); }}
            >
              <Camera size={14} />
              <span>Memories</span>
            </button>
          </div>

          {/* Privacy & Access Controls (Focused on this specific feature) */}
          <div className="clean-privacy-section">
            <label className="form-label" style={{ fontWeight: 800, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
              Privacy & Access
            </label>

            <div className="clean-privacy-row">
              <div className="clean-row-left">
                <div className={`clean-row-icon ${isItineraryMode ? 'itinerary-icon' : 'memories-icon'}`}>
                  {isItineraryMode ? <BookOpen size={16} /> : <Camera size={16} />}
                </div>
                <div>
                  <div className="clean-row-title">
                    {isItineraryMode ? 'Itinerary Lookbook Privacy' : 'Trip Memories & Photos Privacy'}
                  </div>
                  <div className="clean-row-desc">
                    {isItineraryMode
                      ? 'Day-by-day plan, stops & commute map'
                      : 'Polaroid photos, captions & travel stories'}
                  </div>
                </div>
              </div>

              <div className="clean-row-right">
                <span className={`clean-status-pill ${isPublic ? 'public' : 'private'}`}>
                  {isPublic ? <Globe size={11} /> : <Lock size={11} />}
                  <span>{isPublic ? 'Public' : 'Private'}</span>
                </span>
                <label className="clean-switch">
                  <input
                    type="checkbox"
                    checked={isPublic}
                    onChange={(e) => handleTogglePrivacy(e.target.checked)}
                  />
                  <span className="clean-slider" />
                </label>
              </div>
            </div>
          </div>

          {/* Sharable Link Box */}
          <div className="clean-link-section">
            <div className="clean-link-header-row">
              <label className="form-label" style={{ fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                {isItineraryMode ? 'Itinerary Sharable Link' : 'Memories Sharable Link'}
              </label>
            </div>

            <div className="clean-input-row">
              <input
                type="text"
                readOnly
                className="clean-link-input"
                value={currentShareUrl}
                onClick={(e) => (e.target as HTMLInputElement).select()}
              />
              <button
                type="button"
                className={`clean-copy-btn ${copiedLink ? 'copied' : ''}`}
                onClick={handleCopyLink}
              >
                {copiedLink ? <Check size={14} color="#10b981" /> : <Copy size={14} />}
                <span>{copiedLink ? 'Copied' : 'Copy Link'}</span>
              </button>
            </div>

            {!isPublic && (
              <p className="clean-muted-hint">
                <Lock size={12} style={{ display: 'inline', marginRight: '4px' }} />
                This {isItineraryMode ? 'itinerary' : 'memory scrapbook'} is private. Toggle to Public above so friends can view it.
              </p>
            )}
          </div>

          {/* Quick Share Encapsulated Section */}
          <div className="clean-quick-share-section">
            <label className="form-label" style={{ fontWeight: 800, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
              Quick Share
            </label>

            <div className="clean-privacy-row clean-quick-share-row">
              <div className="clean-row-left">
                <div className="clean-row-icon" style={{ background: 'rgba(56, 189, 248, 0.12)', color: '#38bdf8' }}>
                  <Share2 size={16} />
                </div>
                <div>
                  <div className="clean-row-title">Direct Share & QR</div>
                  <div className="clean-row-desc">Share to chat, socials or mobile</div>
                </div>
              </div>

              <div className="clean-social-icons">
                <button
                  type="button"
                  className="clean-social-icon-btn whatsapp"
                  onClick={handleShareWhatsApp}
                  title="Share on WhatsApp"
                >
                  <MessageCircle size={15} />
                </button>

                <button
                  type="button"
                  className="clean-social-icon-btn twitter"
                  onClick={handleShareTwitter}
                  title="Share on X / Twitter"
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                  </svg>
                </button>

                <button
                  type="button"
                  className="clean-social-icon-btn telegram"
                  onClick={handleShareTelegram}
                  title="Share on Telegram"
                >
                  <Send size={14} />
                </button>

                <button
                  type="button"
                  className="clean-social-icon-btn email"
                  onClick={handleShareEmail}
                  title="Share via Email"
                >
                  <Mail size={14} />
                </button>

                <button
                  type="button"
                  className={`clean-social-icon-btn qr ${showQRCode ? 'active' : ''}`}
                  onClick={() => setShowQRCode(!showQRCode)}
                  title="Show QR Code"
                >
                  <QrCode size={14} />
                </button>

                <button
                  type="button"
                  className="clean-social-icon-btn preview"
                  onClick={async () => {
                    await ensurePublicForSharing();
                    window.open(currentShareUrl, '_blank');
                  }}
                  title="Open Public Preview in New Tab"
                >
                  <ExternalLink size={13} />
                </button>
              </div>
            </div>
          </div>

          {/* QR Code Drawer */}
          {showQRCode && (
            <div className="clean-qr-drawer">
              <img
                src={generateQRCodeSvg(currentShareUrl, 140)}
                alt="QR Code"
                className="clean-qr-img"
              />
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                  Scan with Phone Camera
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                  Opens {isItineraryMode ? 'itinerary' : 'memories'} directly on mobile device
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Standard Modal Footer */}
        <div
          style={{
            padding: '1rem 1.75rem',
            borderTop: '1px solid var(--border-subtle)',
            background: 'rgba(0, 0, 0, 0.08)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-sm btn-secondary"
              onClick={() => {
                if (onExportPDF) {
                  onExportPDF(currentMode);
                } else {
                  window.print();
                }
              }}
              title={`Export ${isItineraryMode ? 'Lookbook' : 'Scrapbook'} as PDF`}
            >
              <Printer size={14} />
              <span>Export PDF</span>
            </button>

            <button
              type="button"
              className="btn btn-sm btn-secondary"
              onClick={handleCopyFormattedSummary}
              title="Copy formatted day-by-day summary with link for chat or email"
            >
              {copiedSummary ? <Check size={14} color="#10b981" /> : <ClipboardList size={14} />}
              <span>{copiedSummary ? 'Copied Summary' : 'Copy Text Summary'}</span>
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <span style={{ fontSize: '0.75rem', color: isPublic ? 'var(--accent-emerald)' : 'var(--text-muted)', fontWeight: 600 }}>
              {isPublic ? '🌐 Publicly accessible' : '🔒 Currently private'}
            </span>
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={onClose}
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
