import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import confetti from 'canvas-confetti';
import {
  Mail,
  Send,
  Heart,
  CheckCircle2,
  Clock,
  Loader2,
  ArrowLeft
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useTrip } from '../context/TripContext';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/common/Footer';
import { UserProfileModal } from '../components/UserProfileModal';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import {
  submitContactMessage,
  CONTACT_CATEGORIES,
  type ContactCategory,
  getCreatorContactEmail
} from '../services/contactService';
import { useToast } from '../components/Toast';

export const ContactPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { theme, toggleTheme } = useTheme();
  const { currentUser, updateProfile, signOut } = useAuth();
  const { userTrips } = useTrip();
  const toast = useToast();

  const initialCat = (searchParams.get('category') as ContactCategory) || 'feedback';
  const [category, setCategory] = useState<ContactCategory>(initialCat);
  const [name, setName] = useState(currentUser?.name || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  useDocumentMeta({
    title: 'Contact & Support • TripTrail | Connect with the Creator',
    description: 'Reach out to TripTrail support with feedback, feature suggestions, bug reports, or travel collaboration ideas.',
    canonicalPath: '/contact',
  });

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Please provide your name');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      toast.error('Please provide a valid email address');
      return;
    }
    if (!message.trim() || message.trim().length < 5) {
      toast.error('Please write a message with at least 5 characters');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await submitContactMessage({
        name: name.trim(),
        email: email.trim(),
        category,
        subject: subject.trim() || undefined,
        message: message.trim()
      });

      setIsSubmitting(false);
      setIsSubmitted(true);
      toast.success(res.message, 'Message Received! 🚀');

      try {
        confetti({
          particleCount: 50,
          spread: 60,
          origin: { y: 0.6 }
        });
      } catch {
        // Confetti fallback
      }
    } catch (err: any) {
      setIsSubmitting(false);
      toast.error('Could not send message. Please try emailing directly.');
    }
  };

  const handleResetForm = () => {
    setIsSubmitted(false);
    setMessage('');
    setSubject('');
  };

  return (
    <div className="app-layout">
      <Navbar
        currentTrip={null}
        currentUser={currentUser}
        viewMode="landing"
        theme={theme}
        onToggleTheme={toggleTheme}
        onNavigateLanding={() => navigate('/')}
        onNavigateRoamMap={() => navigate('/myatlas')}
        onSwitchViewMode={() => navigate('/')}
        onOpenAuth={() => navigate('/auth')}
        onOpenProfile={() => setIsProfileModalOpen(true)}
      />

      <main className="contact-page-main">
        {/* Back Navigation Button */}
        <div className="page-back-nav-bar">
          <button
            type="button"
            className="page-back-btn"
            onClick={() => navigate(-1)}
            title="Go back to previous page"
            aria-label="Go back"
          >
            <ArrowLeft size={16} />
            <span>Back to Studio</span>
          </button>
        </div>

        <div className="contact-container">
          {/* Header */}
          <div className="contact-header">
            <div className="hero-badge" style={{ margin: '0 auto 1rem' }}>
              <Mail size={14} />
              <span>Contact & Feedback</span>
            </div>
            <h1 className="contact-title">
              We'd love to hear from <span className="text-gradient-sunset">you</span> 💌
            </h1>
            <p className="contact-subtitle">
              Have an idea for TripTrail, noticed a glitch, or just want to talk travel? We'd love to hear your thoughts.
            </p>
          </div>

          <div className="contact-grid-layout">
            {/* Form Column */}
            <div className="contact-form-card">
              {isSubmitted ? (
                <div className="contact-success-state">
                  <div className="contact-success-icon-wrap">
                    <CheckCircle2 size={42} color="var(--accent-emerald)" />
                  </div>
                  <h3 style={{ fontSize: '1.4rem', fontWeight: 800, margin: '1rem 0 0.5rem' }}>
                    Message Dispatched! 🎉
                  </h3>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.5, maxWidth: '420px', margin: '0 auto 1.5rem' }}>
                    Thank you for reaching out! Amit will review your note and respond to <strong style={{ color: 'var(--text-primary)' }}>{email}</strong> soon.
                  </p>
                  <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={handleResetForm}
                    >
                      <span>Send Another Message</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => navigate('/')}
                    >
                      <span>Back to Trip Studio</span>
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="contact-form">
                  {/* Category Selector */}
                  <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                    <label className="form-label">What's on your mind?</label>
                    <div className="contact-category-pills">
                      {CONTACT_CATEGORIES.map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          className={`contact-cat-pill ${category === cat.id ? 'active' : ''}`}
                          onClick={() => setCategory(cat.id)}
                        >
                          <span>{cat.icon}</span>
                          <span>{cat.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Name & Email Row */}
                  <div className="contact-input-row">
                    <div className="form-group">
                      <label className="form-label" htmlFor="contact-name">Your Name *</label>
                      <input
                        id="contact-name"
                        type="text"
                        className="input-field"
                        placeholder="Elena Rostova"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label" htmlFor="contact-email">Email Address *</label>
                      <input
                        id="contact-email"
                        type="email"
                        className="input-field"
                        placeholder="elena@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  {/* Subject */}
                  <div className="form-group" style={{ marginBottom: '1.1rem' }}>
                    <label className="form-label" htmlFor="contact-subject">Subject (Optional)</label>
                    <input
                      id="contact-subject"
                      type="text"
                      className="input-field"
                      placeholder="e.g. Idea for Polaroid filters, Question about My Atlas..."
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                    />
                  </div>

                  {/* Message Body */}
                  <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                    <label className="form-label" htmlFor="contact-message">Your Message *</label>
                    <textarea
                      id="contact-message"
                      rows={5}
                      className="input-field"
                      style={{ resize: 'vertical', minHeight: '120px' }}
                      placeholder="Share your thoughts, suggestions, bug details, or say hi..."
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      required
                    />
                  </div>

                  {/* Submit Button */}
                  <button
                    type="submit"
                    className="btn btn-primary btn-lg"
                    style={{ width: '100%', justifyContent: 'center' }}
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 size={18} className="spin-animation" />
                        <span>Sending message to creator...</span>
                      </>
                    ) : (
                      <>
                        <Send size={16} />
                        <span>Send Message</span>
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>

            {/* Sidebar Info Column */}
            <aside className="contact-sidebar">
              {/* Creator Support Card */}
              <div className="contact-info-card creator-coffee-highlight">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.5rem' }}>
                  <span style={{ fontSize: '1.5rem' }}>☕</span>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>
                    Support on Buy Me a Coffee
                  </h3>
                </div>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.45, margin: '0 0 1rem' }}>
                  Support TripTrail development to help cover AI and server infrastructure costs to fuel new features!
                </p>
                <a
                  href="https://buymeacoffee.com/singhamit18"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-sm"
                  style={{
                    background: 'linear-gradient(135deg, #ffdd00 0%, #fbb034 100%)',
                    color: '#0f172a',
                    fontWeight: 800,
                    width: '100%',
                    justifyContent: 'center'
                  }}
                >
                  <span>Buy a Coffee ☕</span>
                </a>
              </div>

              {/* Direct Reach Card */}
              <div className="contact-info-card">
                <h3 style={{ fontSize: '1.05rem', fontWeight: 800, marginBottom: '0.85rem' }}>
                  Direct Connect 📬
                </h3>

                <ul className="contact-direct-list">
                  <li>
                    <Mail size={16} color="var(--accent-sunset)" />
                    <div>
                      <span className="contact-direct-label">Email Support</span>
                      <a href={`mailto:${getCreatorContactEmail()}`} className="contact-direct-value">
                        {getCreatorContactEmail()}
                      </a>
                    </div>
                  </li>
                  <li>
                    <Clock size={16} color="var(--accent-emerald)" />
                    <div>
                      <span className="contact-direct-label">Response Time</span>
                      <span className="contact-direct-value" style={{ color: 'var(--text-secondary)' }}>
                        Usually within 24-48 hours
                      </span>
                    </div>
                  </li>
                </ul>
              </div>

              {/* Human Support Badge */}
              <div className="contact-info-card" style={{ background: 'rgba(56, 189, 248, 0.05)', borderColor: 'rgba(56, 189, 248, 0.2)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                  <Heart size={16} color="#f43f5e" />
                  <strong style={{ fontSize: '0.85rem', color: 'var(--text-primary)' }}>
                    Human-to-Human Support
                  </strong>
                </div>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.4 }}>
                  No automated chatbots or outsourced tickets. We personally read every note and respond to you directly.
                </p>
              </div>
            </aside>
          </div>
        </div>
      </main>

      <Footer />

      {isProfileModalOpen && currentUser && (
        <UserProfileModal
          isOpen={isProfileModalOpen}
          user={currentUser}
          trips={userTrips}
          onClose={() => setIsProfileModalOpen(false)}
          onUpdateUser={updateProfile}
          onSignOut={() => {
            signOut();
            setIsProfileModalOpen(false);
          }}
        />
      )}
    </div>
  );
};
