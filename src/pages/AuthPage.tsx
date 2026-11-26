import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useGoogleLogin } from '@react-oauth/google';
import { ALL_WORLD_COUNTRIES } from '../services/countriesList';
import { validatePasswordStrength } from '../services/auth';
import { getActiveGoogleClientId } from '../services/googleAuth';
import { detectCountryFromTimezone } from '../services/timezoneUtils';
import { NewUserProfileModal } from '../components/auth/NewUserProfileModal';
import { EmailOtpVerification } from '../components/auth/EmailOtpVerification';
import { AuthLoadingOverlay } from '../components/auth/AuthLoadingOverlay';
import type { User } from '../types/auth';
import { useToast } from '../components/Toast';
import { TravelGraffitiBackground } from '../components/common/TravelGraffitiBackground';
import { CustomDropdown } from '../components/common/CustomDropdown';
import confetti from 'canvas-confetti';
import {
  Compass,
  Lock,
  Mail,
  User as UserIcon,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Sparkles,
  ArrowRight,
  Sun,
  Moon,
  Globe2,
  BookOpen,
  MapPin,
  Phone,
  Loader2
} from 'lucide-react';

export const AuthPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, currentUser, signIn, signUp, sendOtp, signInWithGoogle, signInWithDemo, updateProfile } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const toast = useToast();

  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [signupStep, setSignupStep] = useState<'form' | 'otp'>('form');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loadingState, setLoadingState] = useState<{ title: string; subtitle: string } | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Form Fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [homeCountry, setHomeCountry] = useState(() => detectCountryFromTimezone());

  // Pending Onboarding Modal for New Users
  const [pendingNewUser, setPendingNewUser] = useState<User | null>(null);

  const googleClientId = getActiveGoogleClientId();

  // Destination from location state if user was redirected
  const fromState = (location.state as any)?.from;
  const fromLocation = fromState ? `${fromState.pathname || '/'}${fromState.search || ''}` : '/';
  const isFromShare = fromLocation.includes('/share/');

  // If already authenticated and profile completed, redirect to target destination
  useEffect(() => {
    if (isAuthenticated && currentUser && currentUser.isProfileCompleted !== false && !pendingNewUser) {
      navigate(fromLocation, { replace: true });
    }
  }, [isAuthenticated, currentUser, pendingNewUser, fromLocation, navigate]);

  const passValidation = validatePasswordStrength(password);

  const handleSuccessRedirect = (userName: string, isDemo = false) => {
    try {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 }
      });
    } catch {
      // Safe fallback
    }

    if (isDemo) {
      toast.success(`Welcome back, ${userName}! Demo workspace loaded with 6 trips & My Atlas.`, 'Demo Traveler');
    } else {
      toast.success(`Welcome to TripTrail, ${userName}!`, 'Signed In');
    }

    navigate(fromLocation, { replace: true });
  };

  const handleGoogleAuthSuccess = async (accessToken: string) => {
    setIsSubmitting(true);
    setErrorMessage(null);
    setLoadingState({
      title: 'Signing in with Google...',
      subtitle: 'Verifying your Google account and preparing your workspace.'
    });
    try {
      const detectedCountry = detectCountryFromTimezone();
      const user = await signInWithGoogle(accessToken, detectedCountry);

      // If new user or profile not completed, show the profile details screen
      if (user.isProfileCompleted === false) {
        setPendingNewUser(user);
        setLoadingState(null);
        setIsSubmitting(false);
      } else {
        setLoadingState({
          title: `Welcome back, ${user.name}!`,
          subtitle: 'Opening your travel canvas...'
        });
        handleSuccessRedirect(user.name);
      }
    } catch (err: any) {
      console.error('Google sign-in failed:', err);
      const msg = err?.message || 'We couldn’t sign you in with Google. Please try again.';
      setErrorMessage(msg);
      toast.error(msg, 'Sign-in unsuccessful');
      setLoadingState(null);
      setIsSubmitting(false);
    }
  };

  // Real Google OAuth 2.0 popup trigger
  const triggerGoogleLogin = useGoogleLogin({
    onSuccess: async (tokenResponse) => {
      setIsSubmitting(true);
      setErrorMessage(null);
      try {
        await handleGoogleAuthSuccess(tokenResponse.access_token);
      } catch (err: any) {
        console.error('Google sign-in callback failed:', err);
        setErrorMessage(null);
        toast.error('We couldn’t sign you in with Google. Please try again.', 'Sign-in unsuccessful');
        setLoadingState(null);
        setIsSubmitting(false);
      }
    },
    onError: (errorResponse) => {
      console.error('Google OAuth Error:', errorResponse);
      setErrorMessage(null);
      toast.error('Google sign-in was cancelled or could not be completed. Please try again.', 'Sign-in unsuccessful');
      setLoadingState(null);
      setIsSubmitting(false);
    }
  });

  const handleGoogleSignIn = () => {
    if (!googleClientId) {
      console.error('Google sign-in is unavailable because the OAuth client ID is missing.');
      toast.error('Google sign-in is temporarily unavailable. Please try again later.', 'Sign-in unavailable');
      return;
    }
    setErrorMessage(null);
    try {
      triggerGoogleLogin();
    } catch (err: any) {
      console.error('Could not launch Google sign-in:', err);
      setErrorMessage(null);
      toast.error('Google sign-in could not be opened. Please try again.', 'Sign-in unsuccessful');
    }
  };

  const handleSignInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);
    setLoadingState({
      title: 'Signing you in...',
      subtitle: 'Verifying your credentials and loading your travel canvas.'
    });
    try {
      const user = await signIn({ email, password });
      if (user.isProfileCompleted === false) {
        setPendingNewUser(user);
        setLoadingState(null);
        setIsSubmitting(false);
      } else {
        setLoadingState({
          title: `Welcome back, ${user.name}!`,
          subtitle: 'Opening your travel canvas...'
        });
        handleSuccessRedirect(user.name);
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Failed to sign in. Please check your credentials.');
      setLoadingState(null);
      setIsSubmitting(false);
    }
  };

  const handleSignUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!name.trim()) {
      setErrorMessage('Please enter your full name');
      return;
    }

    if (!email.trim()) {
      setErrorMessage('Please enter your email address');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match');
      return;
    }

    if (!passValidation.isValid) {
      setErrorMessage(passValidation.errors[0]);
      return;
    }

    if (!homeCountry) {
      setErrorMessage('Please select your home country for My Atlas');
      return;
    }

    setIsSubmitting(true);
    setLoadingState({
      title: 'Sending verification code...',
      subtitle: `Sending a 6-digit code to ${email.trim()}.`
    });

    try {
      // Step 1: Send OTP to verify email (checks duplicates on backend and local storage)
      await sendOtp(email, name);
      setSignupStep('otp');
      toast.info(`Verification code sent to ${email}`, 'Verify Your Email');
    } catch (err: any) {
      setErrorMessage(err?.message || 'Failed to send verification code. Please check your email.');
    } finally {
      setLoadingState(null);
      setIsSubmitting(false);
    }
  };

  const handleVerifyAndRegister = async (otpCode: string) => {
    setErrorMessage(null);
    setIsSubmitting(true);
    setLoadingState({
      title: 'Creating your account...',
      subtitle: 'Verifying your code and setting up your TripTrail profile.'
    });

    try {
      const user = await signUp({
        name,
        email,
        phone,
        password,
        confirmPassword,
        homeCountry,
        otp: otpCode
      });

      // Prompt new user to confirm profile and upload photo
      if (user.isProfileCompleted === false) {
        setPendingNewUser(user);
        setLoadingState(null);
        setIsSubmitting(false);
      } else {
        setLoadingState({
          title: `Welcome to TripTrail, ${user.name}!`,
          subtitle: 'Opening your travel canvas...'
        });
        handleSuccessRedirect(user.name);
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Verification failed. Please check the code and try again.');
      setLoadingState(null);
      setIsSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    setErrorMessage(null);
    try {
      await sendOtp(email, name);
      toast.success(`A fresh 6-digit code was sent to ${email}`, 'Code Resent');
    } catch (err: any) {
      setErrorMessage(err?.message || 'Failed to resend code.');
      throw err;
    }
  };

  const handleDemoSignIn = async () => {
    setErrorMessage(null);
    setIsSubmitting(true);
    setLoadingState({
      title: 'Launching Demo Workspace...',
      subtitle: 'Loading 6 curated showcase trips and My Atlas.'
    });

    try {
      const user = await signInWithDemo();
      setLoadingState({
        title: `Welcome, ${user.name}!`,
        subtitle: 'Opening your demo travel canvas...'
      });
      handleSuccessRedirect(user.name, true);
    } catch (err: any) {
      setErrorMessage(err?.message || 'Failed to load demo account.');
      setLoadingState(null);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="auth-page-container">
      {/* Background Animated Aurora Glows & Travel Graffiti Vector Motifs */}
      <div className="auth-ambient-glow glow-top-left" />
      <div className="auth-ambient-glow glow-bottom-right" />
      <TravelGraffitiBackground />

      {/* Top Floating Navbar for Auth Page */}
      <header className="auth-page-header">
        <div className="nav-brand">
          <div className="brand-icon-wrapper">
            <Compass size={24} color="#ffffff" />
          </div>
          <div>
            <div className="brand-title">TripTrail</div>
            <div className="brand-subtitle">The Joyful DIY Trip Studio</div>
          </div>
        </div>

        <button
          type="button"
          className="theme-toggle-btn"
          onClick={toggleTheme}
          title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
        >
          {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
        </button>
      </header>

      {/* Main Split-Screen Content */}
      <div className="auth-split-layout">
        {/* Left Hero Visual Column */}
        <div className="auth-hero-column">
          <div className="auth-hero-badge">
            <Sparkles size={14} color="var(--accent-sunset)" />
            <span>Your travel plans, together</span>
          </div>

          <h1 className="auth-hero-title">
            Plan Dreams.<br />
            <span className="gradient-text">Create Stories.</span><br />
            Color the World.
          </h1>

          <p className="auth-hero-subtitle">
            Build a day-by-day itinerary, keep reservations in one place, track shared expenses, and bring home a book of memories.
          </p>

          {/* Floating Destination Cards Showcase */}
          <div className="auth-cards-showcase">
            <div className="auth-preview-card card-1">
              <img
                src="https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=600&q=80"
                alt="Kyoto Torii Walk"
                className="preview-card-img"
              />
              <div className="preview-card-overlay">
                <div className="preview-card-tag">🇯🇵 Japan • 5 Days</div>
                <div className="preview-card-title">Kyoto Autumn Torii Walk</div>
                <div className="preview-card-sub">Fushimi Inari & Golden Pavilion</div>
              </div>
            </div>

            <div className="auth-preview-card card-2">
              <img
                src="https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=600&q=80"
                alt="Santorini Sunset"
                className="preview-card-img"
              />
              <div className="preview-card-overlay">
                <div className="preview-card-tag">🇬🇷 Greece • 4 Days</div>
                <div className="preview-card-title">Santorini Cliffside Sunsets</div>
                <div className="preview-card-sub">Oia White Domes & Caldera Cruise</div>
              </div>
            </div>

            <div className="auth-preview-card card-3">
              <img
                src="https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=600&q=80"
                alt="Swiss Alps Vista"
                className="preview-card-img"
              />
              <div className="preview-card-overlay">
                <div className="preview-card-tag">🇨🇭 Switzerland • 6 Days</div>
                <div className="preview-card-title">Swiss Glacier Express</div>
                <div className="preview-card-sub">Zermatt & Matterhorn Sunrise</div>
              </div>
            </div>
          </div>

          {/* Genuine Feature Badges & Product Capabilities (3 Balanced Badges matching 3 cards) */}
          <div className="auth-social-proof">
            <div className="proof-pill">
              <Sparkles size={14} color="var(--accent-sunset)" />
              <span><strong>AI & DIY</strong> Multi-Day Plans</span>
            </div>
            <div className="proof-pill">
              <Globe2 size={14} color="#38bdf8" />
              <span><strong>195+</strong> Countries in My Atlas</span>
            </div>
            <div className="proof-pill">
              <BookOpen size={14} color="#10b981" />
              <span><strong>Magazine</strong> PDF Export</span>
            </div>
          </div>
        </div>

        {/* Right Auth Box Column */}
        <div className="auth-card-column">
          <div className="auth-form-card">
            {/* Shared Trip Contextual Banner */}
            {isFromShare && (
              <div
                style={{
                  background: 'linear-gradient(135deg, rgba(255, 107, 74, 0.15) 0%, rgba(245, 158, 11, 0.12) 100%)',
                  border: '1px solid rgba(255, 107, 74, 0.35)',
                  borderRadius: 'var(--radius-md)',
                  padding: '0.75rem 1rem',
                  marginBottom: '1.25rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.65rem'
                }}
              >
                <Sparkles size={18} color="var(--accent-sunset)" style={{ flexShrink: 0 }} />
                <div style={{ fontSize: '0.82rem', color: 'var(--text-primary)', lineHeight: 1.35 }}>
                  <strong>Shared Trip Invitation:</strong> Sign in or create a quick account below to unlock and explore this custom travel itinerary & memories!
                </div>
              </div>
            )}

            {/* Mode Switcher Tabs (Only visible when not in OTP step) */}
            {signupStep !== 'otp' && (
              <div className="auth-tabs">
                <button
                  type="button"
                  className={`auth-tab-btn ${authMode === 'signin' ? 'active' : ''}`}
                  onClick={() => {
                    setAuthMode('signin');
                    setSignupStep('form');
                    setErrorMessage(null);
                  }}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  className={`auth-tab-btn ${authMode === 'signup' ? 'active' : ''}`}
                  onClick={() => {
                    setAuthMode('signup');
                    setSignupStep('form');
                    setErrorMessage(null);
                  }}
                >
                  Create Account
                </button>
              </div>
            )}

            {/* Header when not in OTP step */}
            {signupStep !== 'otp' && (
              <div className="auth-form-header">
                <h2 className="auth-form-title">
                  {authMode === 'signin' ? 'Welcome Back!' : 'Start Your Adventure'}
                </h2>
                <p className="auth-form-desc">
                  {authMode === 'signin'
                    ? 'Access your trips, personalized itineraries & scratch map.'
                    : 'Join TripTrail and craft unforgettable DIY travel experiences.'}
                </p>
              </div>
            )}

            {/* Error Alert (when not in OTP view) */}
            {errorMessage && signupStep !== 'otp' && (
              <div className="auth-error-banner" style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', alignItems: 'flex-start' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <AlertCircle size={16} style={{ flexShrink: 0 }} />
                  <span>{errorMessage}</span>
                </div>
                {errorMessage.toLowerCase().includes('already exists') && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ marginTop: '0.35rem', alignSelf: 'flex-start', fontSize: '0.8rem', padding: '0.35rem 0.75rem' }}
                    onClick={() => {
                      setAuthMode('signin');
                      setSignupStep('form');
                      setErrorMessage(null);
                    }}
                  >
                    Sign In to Existing Account →
                  </button>
                )}
              </div>
            )}

            {/* SSO and Demo buttons only in 'form' view */}
            {signupStep === 'form' && (
              <>
                {/* Google One-Click Button */}
                <button
                  type="button"
                  className="google-sso-btn"
                  onClick={handleGoogleSignIn}
                  disabled={isSubmitting}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    />
                  </svg>
                  <span>Continue with Google</span>
                </button>

                {/* 1-Click Demo Access Button */}
                <button
                  type="button"
                  className="demo-sso-btn"
                  onClick={handleDemoSignIn}
                  disabled={isSubmitting}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                    <img
                      src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80"
                      alt="Elena Rostova"
                      className="demo-btn-avatar"
                    />
                    <div style={{ textAlign: 'left' }}>
                      <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                        ✨ Explore Demo as Elena Rostova
                      </div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                        Instant access with 6 curated showcase trips & My Atlas
                      </div>
                    </div>
                  </div>
                  <ArrowRight size={15} color="var(--accent-sunset)" />
                </button>

                <div className="auth-divider">
                  <span>or continue with email</span>
                </div>
              </>
            )}

            {/* Sign In Form */}
            {authMode === 'signin' && signupStep === 'form' && (
              <form onSubmit={handleSignInSubmit} className="auth-form-fields">
                <div className="form-group">
                  <label className="form-label">Email Address</label>
                  <div className="input-wrapper">
                    <Mail size={18} className="input-icon" />
                    <input
                      type="email"
                      required
                      className="input-field"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Password</label>
                  <div className="input-wrapper">
                    <Lock size={18} className="input-icon" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      className="input-field"
                      style={{ paddingRight: '2.75rem' }}
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      className="password-toggle-btn"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn-primary auth-submit-btn"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 size={16} className="spin" />
                      <span>Signing In...</span>
                    </>
                  ) : (
                    <>
                      <span>Sign In to TripTrail</span>
                      <ArrowRight size={16} />
                    </>
                  )}
                </button>
              </form>
            )}

            {/* Sign Up Form - Step 1 (Registration Details) */}
            {authMode === 'signup' && signupStep === 'form' && (
              <form onSubmit={handleSignUpSubmit} className="auth-form-fields">
                <div className="form-group">
                  <label className="form-label">Full Name</label>
                  <div className="input-wrapper">
                    <UserIcon size={18} className="input-icon" />
                    <input
                      type="text"
                      required
                      className="input-field"
                      placeholder="e.g. Maya Lin"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Email Address</label>
                  <div className="input-wrapper">
                    <Mail size={18} className="input-icon" />
                    <input
                      type="email"
                      required
                      className="input-field"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                </div>

                {/* Home Country Selection (Mandatory) */}
                <div className="form-group">
                  <label className="form-label">Home Country (My Atlas) *</label>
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
                    icon={<MapPin size={18} />}
                  />
                </div>

                {/* Phone Number (Optional) */}
                <div className="form-group">
                  <label className="form-label">
                    Phone Number <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>(Optional)</span>
                  </label>
                  <div className="input-wrapper">
                    <Phone size={18} className="input-icon" />
                    <input
                      type="tel"
                      className="input-field"
                      placeholder="+1 (555) 019-2834"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Password</label>
                  <div className="input-wrapper">
                    <Lock size={18} className="input-icon" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      className="input-field"
                      style={{ paddingRight: '2.75rem' }}
                      placeholder="Min 8 chars, 1 uppercase, 1 number"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      className="password-toggle-btn"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>

                  {/* Password Strength Meter */}
                  {password && (
                    <div className="password-strength-box">
                      <div className="strength-meter-bar">
                        <div
                          className="strength-meter-fill"
                          style={{
                            width: `${(passValidation.score / 4) * 100}%`,
                            backgroundColor:
                              passValidation.score <= 1
                                ? '#ef4444'
                                : passValidation.score <= 2
                                ? '#f59e0b'
                                : passValidation.score <= 3
                                ? '#38bdf8'
                                : '#10b981'
                          }}
                        />
                      </div>
                      <div className="strength-meter-labels">
                        <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                          Strength:{' '}
                          <strong style={{
                            color: passValidation.score <= 1 ? '#ef4444' : passValidation.score <= 2 ? '#f59e0b' : '#10b981'
                          }}>
                            {passValidation.score <= 1 ? 'Weak' : passValidation.score <= 2 ? 'Fair' : passValidation.score <= 3 ? 'Good' : 'Strong'}
                          </strong>
                        </span>
                        {passValidation.isValid && (
                          <span style={{ fontSize: '0.72rem', color: '#10b981', display: 'flex', alignItems: 'center', gap: '3px' }}>
                            <CheckCircle2 size={12} /> Ready
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <div className="form-group">
                  <label className="form-label">Confirm Password</label>
                  <div className="input-wrapper">
                    <Lock size={18} className="input-icon" />
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      required
                      className="input-field"
                      style={{ paddingRight: '2.75rem' }}
                      placeholder="Repeat your password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      className="password-toggle-btn"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    >
                      {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn-primary auth-submit-btn"
                  disabled={isSubmitting}
                >
                  <span>{isSubmitting ? 'Sending Verification Code...' : 'Verify Email & Continue'}</span>
                  <ArrowRight size={16} />
                </button>
              </form>
            )}

            {/* Sign Up Form - Step 2 (6-Digit Email OTP Verification) */}
            {authMode === 'signup' && signupStep === 'otp' && (
              <EmailOtpVerification
                email={email}
                isLoading={isSubmitting}
                errorMessage={errorMessage}
                onVerify={handleVerifyAndRegister}
                onResend={handleResendOtp}
                onChangeEmail={() => {
                  setSignupStep('form');
                  setErrorMessage(null);
                }}
              />
            )}

            <div className="auth-footer-notice">
              Explore the demo first. Create an account when you are ready to plan your own trip.
            </div>
          </div>
        </div>
      </div>

      {/* New User Profile Details Onboarding Modal */}
      {pendingNewUser && (
        <NewUserProfileModal
          isOpen={!!pendingNewUser}
          user={pendingNewUser}
          onComplete={async (profileUpdates) => {
            const savedUser = await updateProfile(profileUpdates);
            setLoadingState({
              title: `Welcome to TripTrail, ${savedUser.name}!`,
              subtitle: 'Opening your personalized travel canvas...'
            });
            setPendingNewUser(null);
            handleSuccessRedirect(savedUser.name);
          }}
        />
      )}

      {/* Full-Screen Loading Overlay during Sign In / Create Account / Redirect */}
      <AuthLoadingOverlay
        isOpen={!!loadingState}
        title={loadingState?.title || ''}
        subtitle={loadingState?.subtitle}
      />
    </div>
  );
};
