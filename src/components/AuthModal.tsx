import React, { useState } from 'react';
import {
  X,
  Lock,
  Mail,
  User as UserIcon,
  Eye,
  EyeOff,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  AlertCircle
} from 'lucide-react';
import {
  registerUser,
  authenticateUser,
  sendRegistrationOtp,
  validatePasswordStrength,
  getOrCreateDemoAccount
} from '../services/auth';
import type { User } from '../types/auth';
import { useToast } from './Toast';
import { EmailOtpVerification } from './auth/EmailOtpVerification';

interface AuthModalProps {
  isOpen: boolean;
  initialMode?: 'signin' | 'signup';
  onSuccess: (user: User) => void;
  onClose: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  initialMode = 'signin',
  onSuccess,
  onClose
}) => {
  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);
  const [signupStep, setSignupStep] = useState<'form' | 'otp'>('form');
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const toast = useToast();

  if (!isOpen) return null;

  const passwordValidation = validatePasswordStrength(password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (mode === 'signup') {
      if (!name.trim()) {
        setFormError('Please enter your full name');
        return;
      }
      if (!email.trim()) {
        setFormError('Please enter your email address');
        return;
      }
      if (!passwordValidation.isValid) {
        setFormError(passwordValidation.errors[0]);
        return;
      }
      if (password !== confirmPassword) {
        setFormError('Passwords do not match');
        return;
      }

      setIsLoading(true);
      try {
        const res = await sendRegistrationOtp(email, name);
        setDevOtpHint(res.devOtp || null);
        setSignupStep('otp');
        toast.info(`Verification code sent to ${email}`, 'Verify Your Email');
      } catch (err: any) {
        setFormError(err.message || 'Failed to send verification code. Please check your email.');
      } finally {
        setIsLoading(false);
      }
    } else {
      setIsLoading(true);
      try {
        const { user } = await authenticateUser({
          email,
          password
        });
        toast.success(`Welcome back, ${user.name}!`, 'Signed In');
        onSuccess(user);
      } catch (err: any) {
        setFormError(err.message || 'Authentication failed. Please check your credentials.');
      } finally {
        setIsLoading(false);
      }
    }
  };

  const handleVerifyAndRegister = async (otpCode: string) => {
    setFormError(null);
    setIsLoading(true);

    try {
      const { user } = await registerUser({
        name,
        email,
        password,
        confirmPassword,
        otp: otpCode,
        homeCountry: 'IN'
      });
      toast.success(`Welcome to TripTrail, ${user.name}! Your account is ready.`, 'Account Created');
      onSuccess(user);
    } catch (err: any) {
      setFormError(err.message || 'Verification failed. Please check the code and try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setFormError(null);
    try {
      const res = await sendRegistrationOtp(email, name);
      setDevOtpHint(res.devOtp || null);
      toast.success(`A fresh 6-digit code was sent to ${email}`, 'Code Resent');
    } catch (err: any) {
      setFormError(err.message || 'Failed to resend code.');
      throw err;
    }
  };

  const handleQuickDemoLogin = async () => {
    setIsLoading(true);
    setFormError(null);
    try {
      const { user } = await getOrCreateDemoAccount();
      toast.success(`Signed in as ${user.name} (Showcase Profile)`, 'Welcome');
      onSuccess(user);
    } catch (err: any) {
      setFormError(err.message || 'Failed to initialize demo account.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-content" style={{ maxWidth: '480px', padding: '0', overflow: 'hidden' }}>
        {/* Header */}
        <div style={{
          padding: '2rem 2rem 1.25rem',
          borderBottom: '1px solid var(--border-subtle)',
          position: 'relative',
          background: 'var(--bg-surface)'
        }}>
          <button
            className="modal-close-btn"
            style={{ position: 'absolute', top: '1.25rem', right: '1.25rem' }}
            onClick={onClose}
          >
            <X size={16} />
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.35rem' }}>
            <div className="brand-icon-wrapper" style={{ width: '34px', height: '34px' }}>
              <ShieldCheck size={18} color="#ffffff" />
            </div>
            <h2 style={{ fontSize: '1.45rem' }}>
              {mode === 'signin' ? 'Sign In to TripTrail' : 'Create Your Free Account'}
            </h2>
          </div>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            {mode === 'signin'
              ? 'Access your saved trips, itinerary lookbooks, and photo scrapbooks.'
              : 'Save trips securely, upload daywise memories, and access from anywhere.'}
          </p>

          {/* Mode Switcher Tabs (Only shown when not in OTP step) */}
          {signupStep !== 'otp' && (
            <div style={{
              display: 'flex',
              gap: '0.35rem',
              background: 'var(--bg-surface-elevated)',
              padding: '0.25rem',
              borderRadius: 'var(--radius-full)',
              marginTop: '1.25rem',
              border: '1px solid var(--border-subtle)'
            }}>
              <button
                type="button"
                className={`btn btn-sm ${mode === 'signin' ? 'btn-primary' : 'btn-secondary'}`}
                style={{ flex: 1, borderRadius: 'var(--radius-full)' }}
                onClick={() => { setMode('signin'); setSignupStep('form'); setFormError(null); }}
              >
                Sign In
              </button>
              <button
                type="button"
                className={`btn btn-sm ${mode === 'signup' ? 'btn-primary' : 'btn-secondary'}`}
                style={{ flex: 1, borderRadius: 'var(--radius-full)' }}
                onClick={() => { setMode('signup'); setSignupStep('form'); setFormError(null); }}
              >
                Create Account
              </button>
            </div>
          )}
        </div>

        {/* Modal Body: OTP Verification */}
        {mode === 'signup' && signupStep === 'otp' ? (
          <div style={{ padding: '1.75rem 2rem' }}>
            <EmailOtpVerification
              email={email}
              name={name}
              devOtp={devOtpHint}
              isLoading={isLoading}
              errorMessage={formError}
              onVerify={handleVerifyAndRegister}
              onResend={handleResendOtp}
              onChangeEmail={() => {
                setSignupStep('form');
                setFormError(null);
              }}
            />
          </div>
        ) : (
          /* Modal Body: Standard Form */
          <form onSubmit={handleSubmit} style={{ padding: '1.75rem 2rem' }}>
            {formError && (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.6rem',
                background: 'rgba(244, 63, 94, 0.12)',
                border: '1px solid rgba(244, 63, 94, 0.35)',
                borderRadius: 'var(--radius-md)',
                padding: '0.75rem 1rem',
                marginBottom: '1.25rem',
                color: '#f43f5e',
                fontSize: '0.85rem'
              }}>
                <AlertCircle size={16} style={{ flexShrink: 0 }} />
                <span>{formError}</span>
              </div>
            )}

            {/* Full Name (Sign Up only) */}
            {mode === 'signup' && (
              <div className="form-group" style={{ marginBottom: '1.2rem' }}>
                <label className="form-label">Full Name</label>
                <div className="input-wrapper">
                  <UserIcon className="input-icon" size={18} />
                  <input
                    type="text"
                    className="input-field"
                    placeholder="e.g. Alex Morgan"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
              </div>
            )}

            {/* Email */}
            <div className="form-group" style={{ marginBottom: '1.2rem' }}>
              <label className="form-label">Email Address</label>
              <div className="input-wrapper">
                <Mail className="input-icon" size={18} />
                <input
                  type="email"
                  className="input-field"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            {/* Password */}
            <div className="form-group" style={{ marginBottom: '1.2rem' }}>
              <label className="form-label">Password</label>
              <div className="input-wrapper" style={{ position: 'relative' }}>
                <Lock className="input-icon" size={18} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="input-field"
                  placeholder={mode === 'signup' ? 'Min 8 chars, 1 uppercase, 1 number' : 'Enter your password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  style={{
                    position: 'absolute',
                    right: '1rem',
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center'
                  }}
                  onClick={() => setShowPassword(!showPassword)}
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              {/* Password Strength Meter (Sign Up only) */}
              {mode === 'signup' && password.length > 0 && (
                <div style={{ marginTop: '0.45rem' }}>
                  <div style={{ display: 'flex', gap: '4px', height: '4px', marginBottom: '0.35rem' }}>
                    {[1, 2, 3, 4].map(step => (
                      <div
                        key={step}
                        style={{
                          flex: 1,
                          borderRadius: '2px',
                          background: passwordValidation.score >= step
                            ? (step <= 1 ? '#f43f5e' : step <= 2 ? '#f59e0b' : step <= 3 ? '#38bdf8' : '#10b981')
                            : 'var(--border-subtle)'
                        }}
                      />
                    ))}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: passwordValidation.isValid ? 'var(--accent-emerald)' : 'var(--text-muted)' }}>
                    {passwordValidation.isValid ? '✓ Strong Password' : passwordValidation.errors[0]}
                  </div>
                </div>
              )}
            </div>

            {/* Confirm Password (Sign Up only) */}
            {mode === 'signup' && (
              <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                <label className="form-label">Confirm Password</label>
                <div className="input-wrapper">
                  <Lock className="input-icon" size={18} />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    className="input-field"
                    placeholder="Repeat password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                  />
                </div>
                {confirmPassword.length > 0 && password !== confirmPassword && (
                  <span style={{ fontSize: '0.75rem', color: '#f43f5e', marginTop: '0.25rem' }}>
                    Passwords do not match
                  </span>
                )}
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              className="btn btn-primary btn-lg"
              style={{ width: '100%', marginBottom: '1.25rem' }}
              disabled={isLoading}
            >
              <span>{isLoading ? 'Processing...' : mode === 'signin' ? 'Sign In' : 'Verify Email & Continue'}</span>
              <ArrowRight size={18} />
            </button>

            {/* Quick 1-Click Demo Login Option */}
            <div style={{ textAlign: 'center', borderTop: '1px solid var(--border-subtle)', paddingTop: '1.25rem' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ width: '100%', fontSize: '0.85rem' }}
                onClick={handleQuickDemoLogin}
                disabled={isLoading}
              >
                <Sparkles size={14} color="#ff8b70" />
                <span>1-Click Explore with Demo Profile</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
