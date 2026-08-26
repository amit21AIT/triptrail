import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Compass,
  Heart,
  Sparkles,
  ShieldCheck
} from 'lucide-react';

interface FooterProps {
  onOpenReviews?: () => void;
}

const VISUAL_SUPERPOWERS = [
  {
    title: 'AI Smart Engine',
    desc: 'Curated day routing, commute times & budgets',
    image: '/assets/features/ai_engine.jpg',
    path: '/',
    badge: 'Core'
  },
  {
    title: 'Interactive My Atlas',
    desc: 'Color-coded country & state wanderlust map',
    image: '/assets/features/world_atlas.jpg',
    path: '/myatlas',
    badge: 'New'
  },
  {
    title: 'Polaroid Scrapbook',
    desc: 'Vintage memory books with notes & dates',
    image: '/assets/features/polaroid_scrapbook.jpg',
    path: '/memories',
    badge: 'Aesthetic'
  },
  {
    title: 'Smart Splitter',
    desc: 'Multi-currency expenses & group settlements',
    image: '/assets/features/smart_splitter.jpg',
    path: '/expenses',
    badge: 'Built-in'
  }
];

export const Footer: React.FC<FooterProps> = ({ onOpenReviews }) => {
  const navigate = useNavigate();

  return (
    <footer className="app-universal-footer no-print" role="contentinfo">
      <div className="footer-glow-backdrop" aria-hidden="true" />

      <div className="footer-content-wrapper">
        {/* Top Row: Brand Summary + Visual Feature Gallery */}
        <div className="footer-top-row">
          <div className="footer-brand-col">
            <div
              className="footer-brand-header"
              onClick={() => {
                window.scrollTo({ top: 0, behavior: 'smooth' });
                navigate('/');
              }}
              style={{ cursor: 'pointer' }}
            >
              <div className="brand-icon-wrapper" style={{ width: '38px', height: '38px' }}>
                <Compass size={20} color="#ffffff" />
              </div>
              <div>
                <span className="brand-title" style={{ fontSize: '1.25rem' }}>TripTrail</span>
                <span className="brand-subtitle" style={{ display: 'block', fontSize: '0.68rem' }}>
                  The Joyful DIY Trip Studio
                </span>
              </div>
            </div>

            <p className="footer-brand-desc">
              A friction-free visual trip planner and social memory book built for solo explorers, couples, families, and friends. 100% free and completely ad-free.
            </p>

            <div className="footer-trust-badges">
              <span className="footer-pill-badge">
                <ShieldCheck size={12} color="var(--accent-emerald)" />
                <span>100% Ad-Free</span>
              </span>
              <span className="footer-pill-badge">
                <Heart size={12} color="#f43f5e" />
                <span>Built for Explorers</span>
              </span>
              <span className="footer-pill-badge">
                <Sparkles size={12} color="var(--accent-sunset)" />
                <span>AI Blueprint</span>
              </span>
            </div>
          </div>

          {/* Visual Superpowers Showcase Cards */}
          <div className="footer-visual-features-wrap">
            <div className="footer-spotlight-header">
              <Sparkles size={14} color="var(--accent-sunset-light)" />
              <span className="footer-spotlight-title">Featured Superpowers & Tools</span>
            </div>

            <div className="footer-visual-features-grid">
              {VISUAL_SUPERPOWERS.map((feat, idx) => (
                <Link key={idx} to={feat.path} className="footer-visual-card">
                  <div className="footer-visual-card-img-wrap">
                    <img src={feat.image} alt={feat.title} className="footer-visual-card-img" loading="lazy" />
                    {feat.badge && <span className="footer-visual-badge">{feat.badge}</span>}
                  </div>
                  <div className="footer-visual-card-body">
                    <strong className="footer-visual-card-title">{feat.title}</strong>
                    <span className="footer-visual-card-desc">{feat.desc}</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Links Grid */}
        <div className="footer-links-grid">
          <div className="footer-nav-col">
            <h5 className="footer-col-heading">Studio Features</h5>
            <ul className="footer-links-list">
              <li>
                <Link to="/">Trip Studio Canvas</Link>
              </li>
              <li>
                <Link to="/myatlas">Interactive My Atlas</Link>
              </li>
              <li>
                <Link to="/itinerary">Magazine Itinerary View</Link>
              </li>
              <li>
                <Link to="/expenses">Split Expenses Manager</Link>
              </li>
              <li>
                <Link to="/memories">Polaroid Memory Scrapbook</Link>
              </li>
            </ul>
          </div>

          <div className="footer-nav-col">
            <h5 className="footer-col-heading">Company & Story</h5>
            <ul className="footer-links-list">
              <li>
                <Link to="/about" className="footer-highlight-link">
                  <span>About Us & Vision</span>
                  <span className="footer-new-tag">Story</span>
                </Link>
              </li>
              <li>
                <Link to="/contact">Contact & Support</Link>
              </li>
              <li>
                <Link to="/contact?category=feature">Suggest a Feature</Link>
              </li>
              <li>
                <Link to="/contact?category=bug">Report an Issue</Link>
              </li>
              {onOpenReviews && (
                <li>
                  <button type="button" className="footer-text-btn" onClick={onOpenReviews}>
                    Traveler Reviews
                  </button>
                </li>
              )}
            </ul>
          </div>

          <div className="footer-nav-col footer-col-philosophy">
            <h5 className="footer-col-heading">Our Promise</h5>
            <p className="footer-promise-text">
              "We believe trip planning should ignite joy, not stress. TripTrail is handcrafted without corporate clutter, paywalls, or ads—just pure passion for travel and design."
            </p>
            <div className="footer-creator-sign">
              <span>— TripTrail Team</span>
            </div>
          </div>
        </div>

        {/* Bottom Bar: Copyright & Quick Links */}
        <div className="footer-bottom-bar">
          <div className="footer-copyright-text">
            © {new Date().getFullYear()} <strong>TripTrail</strong>. Crafted with ❤️ for global nomads, couples & friends.
          </div>

          <div className="footer-bottom-links">
            <Link to="/about">About Us</Link>
            <span className="footer-dot-sep">•</span>
            <Link to="/contact">Contact & Support</Link>
            <span className="footer-dot-sep">•</span>
            <Link to="/myatlas">My Atlas</Link>
            <span className="footer-dot-sep">•</span>
            <span style={{ color: 'var(--text-muted)' }}>100% Free & Ad-Free</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
