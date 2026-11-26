import React, { useEffect, useState } from 'react';
import { Compass } from 'lucide-react';

interface AuthLoadingOverlayProps {
  isOpen: boolean;
  title: string;
  subtitle?: string;
}

export const AuthLoadingOverlay: React.FC<AuthLoadingOverlayProps> = ({
  isOpen,
  title,
  subtitle
}) => {
  const [showSlowHint, setShowSlowHint] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setShowSlowHint(false);
      return;
    }

    const timer = window.setTimeout(() => {
      setShowSlowHint(true);
    }, 4500);

    return () => window.clearTimeout(timer);
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="auth-loading-overlay"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="auth-loading-card">
        <div className="auth-loading-orbit" aria-hidden="true">
          <div className="auth-loading-ring" />
          <div className="auth-loading-core">
            <Compass size={26} color="#ffffff" />
          </div>
        </div>

        <h3 className="auth-loading-title">{title}</h3>
        {subtitle && <p className="auth-loading-subtitle">{subtitle}</p>}

        <div className="auth-loading-progress-track" aria-hidden="true">
          <div className="auth-loading-progress-bar" />
        </div>

        {showSlowHint && (
          <p className="auth-loading-hint">
            Hang tight — the server may be waking up. This usually takes just a few more seconds.
          </p>
        )}
      </div>
    </div>
  );
};
