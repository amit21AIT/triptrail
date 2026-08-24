import React, { useState, useEffect, useRef } from 'react';
import { Mail, RefreshCw, ArrowLeft, CheckCircle2, AlertCircle } from 'lucide-react';

interface EmailOtpVerificationProps {
  email: string;
  name?: string;
  devOtp?: string | null;
  isLoading: boolean;
  onVerify: (otp: string) => Promise<void>;
  onResend: () => Promise<void>;
  onChangeEmail: () => void;
  errorMessage?: string | null;
}

export const EmailOtpVerification: React.FC<EmailOtpVerificationProps> = ({
  email,
  devOtp,
  isLoading,
  onVerify,
  onResend,
  onChangeEmail,
  errorMessage
}) => {
  const [digits, setDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [cooldown, setCooldown] = useState<number>(60);
  const [isResending, setIsResending] = useState<boolean>(false);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Auto-focus first input on mount
  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  // Cooldown countdown timer
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleDigitChange = (index: number, value: string) => {
    // Take only the last character entered
    const cleanChar = value.replace(/[^0-9]/g, '').slice(-1);
    const newDigits = [...digits];
    newDigits[index] = cleanChar;
    setDigits(newDigits);

    // Auto-advance to next input if digit entered
    if (cleanChar && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    // Auto-submit if all 6 digits filled
    if (cleanChar && index === 5) {
      const fullCode = newDigits.join('');
      if (fullCode.length === 6) {
        onVerify(fullCode);
      }
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      if (!digits[index] && index > 0) {
        // Move to previous and clear it
        inputRefs.current[index - 1]?.focus();
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').replace(/[^0-9]/g, '').slice(0, 6);
    if (!pastedData) return;

    const newDigits = [...digits];
    for (let i = 0; i < pastedData.length; i++) {
      newDigits[i] = pastedData[i];
    }
    setDigits(newDigits);

    const nextFocus = Math.min(pastedData.length, 5);
    inputRefs.current[nextFocus]?.focus();

    if (pastedData.length === 6) {
      onVerify(pastedData);
    }
  };

  const handleResendClick = async () => {
    if (cooldown > 0 || isResending) return;
    setIsResending(true);
    try {
      await onResend();
      setCooldown(60);
      setDigits(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
    } finally {
      setIsResending(false);
    }
  };

  const handleAutofillDevOtp = () => {
    if (!devOtp || devOtp.length !== 6) return;
    const devDigits = devOtp.split('');
    setDigits(devDigits);
    inputRefs.current[5]?.focus();
    onVerify(devOtp);
  };

  const isComplete = digits.every((d) => d !== '');
  const enteredOtp = digits.join('');

  return (
    <div className="otp-verification-wrapper">
      {/* Animated Glowing Icon */}
      <div className="otp-icon-badge">
        <Mail size={30} />
      </div>

      <h2 style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 0.4rem' }}>
        Verify Your Email
      </h2>

      <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', margin: '0 0 0.85rem', lineHeight: 1.5 }}>
        We sent a 6-digit verification code to
      </p>

      {/* Target Email Chip */}
      <div className="otp-email-target">
        <span>{email}</span>
        <button
          type="button"
          className="otp-change-email-btn"
          onClick={onChangeEmail}
          title="Change email address"
        >
          Change
        </button>
      </div>

      {/* Development Mode Helper Banner */}
      {devOtp && (
        <div
          className="otp-dev-hint-banner"
          onClick={handleAutofillDevOtp}
          style={{ cursor: 'pointer' }}
          title="Click to autofill OTP"
        >
          🛠️ <strong>Development Mode:</strong> Your code is <strong style={{ letterSpacing: '2px' }}>{devOtp}</strong> (Click to autofill)
        </div>
      )}

      {/* Error Alert */}
      {errorMessage && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          padding: '0.65rem 0.85rem',
          borderRadius: '8px',
          background: 'rgba(239, 68, 68, 0.12)',
          border: '1px solid rgba(239, 68, 68, 0.3)',
          color: '#f87171',
          fontSize: '0.86rem',
          marginBottom: '1.25rem',
          width: '100%',
          boxSizing: 'border-box'
        }}>
          <AlertCircle size={16} style={{ flexShrink: 0 }} />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* 6 Digit Input Row */}
      <div className="otp-digits-row" onPaste={handlePaste}>
        {digits.map((digit, index) => (
          <input
            key={index}
            ref={(el) => { inputRefs.current[index] = el; }}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={1}
            value={digit}
            onChange={(e) => handleDigitChange(index, e.target.value)}
            onKeyDown={(e) => handleKeyDown(index, e)}
            className={`otp-digit-box ${digit ? 'filled' : ''}`}
            aria-label={`Digit ${index + 1}`}
            autoComplete="one-time-code"
          />
        ))}
      </div>

      {/* Resend Cooldown Section */}
      <div className="otp-resend-row">
        {cooldown > 0 ? (
          <span>
            Resend code in <strong>0:{cooldown < 10 ? `0${cooldown}` : cooldown}</strong>
          </span>
        ) : (
          <button
            type="button"
            className="otp-resend-btn"
            onClick={handleResendClick}
            disabled={isResending}
          >
            <RefreshCw size={14} className={isResending ? 'spin' : ''} />
            <span>{isResending ? 'Sending...' : 'Resend Verification Code'}</span>
          </button>
        )}
      </div>

      {/* Action Buttons */}
      <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => onVerify(enteredOtp)}
          disabled={!isComplete || isLoading}
          style={{
            width: '100%',
            padding: '0.85rem',
            fontSize: '0.98rem',
            fontWeight: 800,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem'
          }}
        >
          {isLoading ? (
            <span>Verifying Code...</span>
          ) : (
            <>
              <CheckCircle2 size={17} />
              <span>Verify & Complete Registration</span>
            </>
          )}
        </button>

        <button
          type="button"
          className="btn btn-secondary"
          onClick={onChangeEmail}
          disabled={isLoading}
          style={{
            width: '100%',
            padding: '0.65rem',
            fontSize: '0.88rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.45rem'
          }}
        >
          <ArrowLeft size={15} />
          <span>Back to Registration Info</span>
        </button>
      </div>
    </div>
  );
};
