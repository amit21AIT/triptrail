import React, { useState } from 'react';
import {
  X,
  Copy,
  Check,
  QrCode,
  ExternalLink,
  MessageCircle,
  Send,
  Mail,
  Share2,
  Sparkles
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  getAtlasShareUrl,
  generateUsername
} from '../services/atlasShareService';
import { api } from '../services/apiClient';
import { syncTrackedCountriesToBackend } from '../services/travelTrackerStorage';
import { generateQRCodeSvg } from '../services/qrCodeUtils';
import { useToast } from './Toast';

interface ShareAtlasModalProps {
  isOpen: boolean;
  onClose: () => void;
  userId?: string;
}

export const ShareAtlasModal: React.FC<ShareAtlasModalProps> = ({
  isOpen,
  onClose,
  userId
}) => {
  const { currentUser } = useAuth();
  const toast = useToast();

  const effectiveUserId = userId || currentUser?.id || 'guest';
  const atlasHash = currentUser?.atlasShareHash || (currentUser?.id ? `at_${currentUser.id.replace(/[^a-z0-9]/gi, '').slice(-8)}` : 'at_elena_voyage');
  const username = currentUser?.username || generateUsername(currentUser);
  const accountId = currentUser?.id;
  const [shareHash, setShareHash] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [showQRCode, setShowQRCode] = useState(false);
  const currentShareUrl = shareHash ? getAtlasShareUrl(shareHash) : '';

  React.useEffect(() => {
    if (!isOpen || !accountId) return;
    let cancelled = false;
    setShareHash(null);
    setShowQRCode(false);
    void api.getAtlasSharing().then(result => {
      if (!cancelled && result.data?.isAtlasPublic) setShareHash(result.data.atlasShareHash);
    });
    return () => { cancelled = true; };
  }, [isOpen, accountId]);

  if (!isOpen) return null;

  async function changeSharing(enable: boolean) {
    setBusy(true);
    try {
      if (enable) await syncTrackedCountriesToBackend(effectiveUserId);
      const result = await api.setAtlasSharing(enable);
      if (!result.success || !result.data) throw new Error(result.error || 'Could not update Atlas sharing.');
      setShareHash(result.data.atlasShareHash);
      setShowQRCode(false);
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const handleCopyLink = async () => {
    await navigator.clipboard.writeText(currentShareUrl);
    setCopiedLink(true);
    toast.success('Atlas link copied', 'Link Copied');
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const shareText = `Explore my travel scrapbook, filled World Atlas, and country bucket list on TripTrail! 🌍✈️`;

  const handleShareWhatsApp = () => {
    const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(`${shareText}\n${currentShareUrl}`)}`;
    window.open(url, '_blank');
  };

  const handleShareTwitter = () => {
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(currentShareUrl)}`;
    window.open(url, '_blank');
  };

  const handleShareTelegram = () => {
    const url = `https://t.me/share/url?url=${encodeURIComponent(currentShareUrl)}&text=${encodeURIComponent(shareText)}`;
    window.open(url, '_blank');
  };

  const handleShareEmail = () => {
    const subject = encodeURIComponent(`${currentUser?.name || 'My'} Travel Scrapbook & World Atlas`);
    const body = encodeURIComponent(`Hey!\n\nCheck out my travel map snapshot, countries visited, and dream bucket list on TripTrail:\n${currentShareUrl}`);
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-content modal-sheet"
        style={{
          maxWidth: '500px',
          width: '92%'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Standard Modal Header */}
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: 'var(--radius-md)',
                background: 'rgba(255, 107, 74, 0.12)',
                color: 'var(--accent-sunset)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <Share2 size={18} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>
                Share Travel Atlas
              </h3>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', margin: '2px 0 0' }}>
                {atlasHash} • @{username}
              </p>
            </div>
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
          <button type="button" className="btn btn-secondary" disabled={busy || !accountId}
            onClick={() => void changeSharing(!shareHash)}>
            {shareHash ? 'Disable public link' : 'Enable public link'}
          </button>
          {!shareHash && <p>Your Atlas is private until you enable a public link.</p>}
          {shareHash && <>
          {/* Sharable Link Box */}
          <div className="clean-link-section">
            <div className="clean-link-header-row">
              <label className="form-label" style={{ fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                Sharable Scrapbook Link
              </label>
            </div>

            <div className="clean-input-row" style={{ marginTop: '0.6rem' }}>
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

            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: '0.5rem 0 0', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Sparkles size={12} color="var(--accent-sunset)" />
              Anyone with this link can view your filled Atlas snapshot & scrapbook.
            </p>
          </div>

          {/* Quick Share Encapsulated Section */}
          <div className="clean-quick-share-section">
            <label className="form-label" style={{ fontWeight: 800, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
              Quick Share
            </label>

            <div className="clean-privacy-row clean-quick-share-row">
              <div className="clean-row-left">
                <div className="clean-row-icon" style={{ background: 'rgba(255, 107, 74, 0.12)', color: 'var(--accent-sunset)' }}>
                  <Share2 size={16} />
                </div>
                <div>
                  <div className="clean-row-title">Social & QR Code</div>
                  <div className="clean-row-desc">Share to chat, socials or mobile camera</div>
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
                  onClick={() => window.open(currentShareUrl, '_blank')}
                  title="Open Live Preview in New Tab"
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
                  Opens your Atlas scrapbook directly on mobile
                </div>
              </div>
            </div>
          )}
          </>}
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
          <button
            type="button"
            className="btn btn-sm btn-secondary"
            onClick={() => window.open(currentShareUrl, '_blank')}
            title="Open Live Public Preview"
          >
            <ExternalLink size={14} />
            <span>Open Public Scrapbook</span>
          </button>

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
  );
};
