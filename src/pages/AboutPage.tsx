import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Heart,
  ShieldCheck,
  Globe2,
  Camera,
  PieChart,
  Coffee,
  CheckCircle2,
  XCircle,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Mail,
  Layers
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useTrip } from '../context/TripContext';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/common/Footer';
import { UserProfileModal } from '../components/UserProfileModal';
import { useDocumentMeta } from '../hooks/useDocumentMeta';

export const AboutPage: React.FC = () => {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const { currentUser, updateProfile, signOut } = useAuth();
  const { userTrips } = useTrip();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  useDocumentMeta({
    title: 'About Us • TripTrail | 100% Free Ad-Free AI Trip Studio & Memory Book',
    description: 'Discover how TripTrail empowers travelers with a 100% free, ad-free AI itinerary studio, 1-click trip cloning, multi-currency group expense splitter, Polaroid scrapbook, and interactive world atlas.',
    canonicalPath: '/about',
    image: '/assets/features/creator_story.jpg',
  });

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const FAQ_ITEMS = [
    {
      q: '🚀 How do I create a new trip with the AI Smart Engine?',
      a: 'Type your destination in the search bar on the home canvas, select your travel dates, choose your group style (Solo, Couple, Family, or Friends), set your budget range, and select your aesthetic vibes (e.g. Food & Culinary, Beach & Coastal, History & Culture). Click "Start Planning Journey" to generate an instant, realistic day-by-day blueprint complete with commute times, curated stops, and local food hotspots.'
    },
    {
      q: '📍 How do I plan my trip, add places, and view interactive map paths?',
      a: 'Inside the Trip Planner studio, you can add custom attractions, dining spots, or scenic viewpoints to any day using our 50,000+ experience search. Every stop is automatically plotted on the synchronized interactive map with numbered route polylines and live commute calculations. You can freely drag and reorder stops (time of day auto-syncs), edit durations, add custom notes, and attach booking confirmation passes.'
    },
    {
      q: '🌍 How does Interactive My Atlas work for tracking visited countries & states?',
      a: 'My Atlas is your personal vector world map. Click on any country to mark it as visited, assign custom color codes (emerald, azure, violet, sunset), set your home country, and view your calculated lifetime world exploration percentage. You can also explore regional states for supported countries and generate a shareable map pass.'
    },
    {
      q: '💸 How do I track group expenses and split bills with travel companions?',
      a: 'Navigate to the Expenses tab in your trip. You can log spends with multi-currency support, categorize expenses (Stay, Dining, Transit, Activities), and choose equal or custom participant splits. TripTrail automatically calculates the minimum debt transactions (Splitwise math) so everyone knows who owes whom with zero hassle.'
    },
    {
      q: '📸 How do I make and customize a Polaroid Photo Scrapbook?',
      a: 'Open the Memories section of any trip to upload photos from your phone or camera. TripTrail transforms them into vintage Polaroid snapshot cards complete with custom handwritten captions, dates, stickers, and location tags. You can arrange them in a printable digital album to preserve your travel stories forever.'
    },
    {
      q: '📖 What is Magazine Itinerary View and can I print or export it as PDF?',
      a: 'Magazine View turns your draft plans into a sleek, editorial-style travel lookbook with daily route maps, photo highlights, place notes, and transit details. You can export a crisp 1-click printable PDF for offline travel or export your entire workspace as clean JSON data anytime.'
    },
    {
      q: '👥 Can I share my live trip canvas or invite friends to view my plans?',
      a: 'Yes! Click the Share button on any trip or atlas to generate a secure public link. Friends and family can view your interactive timeline, synchronized route maps, expenses, and photo scrapbooks on mobile or desktop with zero login required.'
    },
    {
      q: '👯 Can friends clone or duplicate my shared trip to plan their own vacation?',
      a: 'Absolutely! When anyone opens your shared public link, they can click "Clone Trip" to instantly duplicate the entire itinerary—including day-by-day stops, route commute timings, destination insights, and custom notes—directly into their own workspace and start tailoring it to their needs.'
    }
  ];

  // Schema.org structured data for Search Engines & AI LLM Crawlers (Agentic SEO)
  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'AboutPage',
        '@id': 'https://triptrail.site/about',
        'url': 'https://triptrail.site/about',
        'name': 'About TripTrail • The Joyful DIY Trip Studio',
        'description': 'Discover how TripTrail empowers travelers with a 100% free, ad-free collaborative visual AI itinerary studio, 1-click trip cloning, group expense manager, Polaroid scrapbook, and interactive world atlas.',
        'breadcrumb': {
          '@type': 'BreadcrumbList',
          'itemListElement': [
            {
              '@type': 'ListItem',
              'position': 1,
              'name': 'Home',
              'item': 'https://triptrail.site/'
            },
            {
              '@type': 'ListItem',
              'position': 2,
              'name': 'About Us',
              'item': 'https://triptrail.site/about'
            }
          ]
        }
      },
      {
        '@type': 'Organization',
        '@id': 'https://triptrail.site/#organization',
        'name': 'TripTrail',
        'url': 'https://triptrail.site/',
        'logo': 'https://triptrail.site/favicon.svg',
        'founder': {
          '@type': 'Person',
          'name': 'Amit Singh',
          'jobTitle': 'Founder & Software Engineer'
        },
        'description': 'A 100% free, ad-free community-driven AI trip planning platform and social memory book creator.'
      },
      {
        '@type': 'FAQPage',
        'mainEntity': FAQ_ITEMS.map((item) => ({
          '@type': 'Question',
          'name': item.q,
          'acceptedAnswer': {
            '@type': 'Answer',
            'text': item.a
          }
        }))
      }
    ]
  };

  return (
    <div className="app-layout">
      {/* Inject Structured Data for SEO / LLM Crawlers */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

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

      <main className="about-page-main">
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

        {/* Hero Section */}
        <section className="about-hero-section">
          <div className="hero-top-pills-row">
            <div className="hero-badge">
              <Sparkles size={14} />
              <span>Our Mission & Story</span>
            </div>
          </div>

          <h1 className="about-hero-title">
            Crafting the most <span className="text-gradient-sunset">joyful, friction-free</span> travel studio on the web.
          </h1>

          <p className="about-hero-subtitle" style={{ marginBottom: 0 }}>
            TripTrail was born out of a simple belief: planning an adventure should spark delight, not feel like wrestling a rigid, ad-bloated corporate spreadsheet.
          </p>
        </section>

        {/* The 5 Core Superpowers of TripTrail */}
        <section className="about-features-section">
          <div className="about-section-header">
            <h2 className="about-section-title">Everything you need in one fluid canvas 🎒</h2>
            <p className="about-section-desc">
              From intelligent day routing to nostalgic Polaroid scrapbooks, here is how TripTrail reimagines your journeys.
            </p>
          </div>

          <div className="about-features-grid">
            <article className="about-feature-card">
              <div className="about-feature-img-wrap">
                <img
                  src="/assets/features/ai_engine.jpg"
                  alt="AI Smart Trip Engine"
                  className="about-feature-img"
                  loading="lazy"
                />
                <div className="about-feature-icon-wrap" style={{ background: 'linear-gradient(135deg, #ff6b4a 0%, #f43f5e 100%)' }}>
                  <Sparkles size={18} color="#ffffff" />
                </div>
              </div>
              <div className="about-feature-body">
                <h3 className="about-feature-card-title">AI Smart Trip Engine</h3>
                <p className="about-feature-card-desc">
                  Generate curated day-by-day itineraries tailored to your dates, season, budget, party type, and aesthetic vibes. Edit, rearrange, and reorder stops effortlessly.
                </p>
              </div>
            </article>

            <article className="about-feature-card">
              <div className="about-feature-img-wrap">
                <img
                  src="/assets/features/world_atlas.jpg"
                  alt="Interactive My Atlas"
                  className="about-feature-img"
                  loading="lazy"
                />
                <div className="about-feature-icon-wrap" style={{ background: 'linear-gradient(135deg, #38bdf8 0%, #0284c7 100%)' }}>
                  <Globe2 size={18} color="#ffffff" />
                </div>
              </div>
              <div className="about-feature-body">
                <h3 className="about-feature-card-title">Interactive My Atlas</h3>
                <p className="about-feature-card-desc">
                  Track your lifetime wanderlust on a vector world map. Color-code visited countries, explore regional states, calculate your world percentage, and share your personal atlas.
                </p>
              </div>
            </article>

            <article className="about-feature-card">
              <div className="about-feature-img-wrap">
                <img
                  src="/assets/features/polaroid_scrapbook.jpg"
                  alt="Polaroid Memory Scrapbook"
                  className="about-feature-img"
                  loading="lazy"
                />
                <div className="about-feature-icon-wrap" style={{ background: 'linear-gradient(135deg, #ec4899 0%, #a855f7 100%)' }}>
                  <Camera size={18} color="#ffffff" />
                </div>
              </div>
              <div className="about-feature-body">
                <h3 className="about-feature-card-title">Polaroid Memory Scrapbook</h3>
                <p className="about-feature-card-desc">
                  Turn photos into nostalgic Polaroid snapshots complete with handwritten captions, location badges, and timestamps. Relive moments in a printable memory book.
                </p>
              </div>
            </article>

            <article className="about-feature-card">
              <div className="about-feature-img-wrap">
                <img
                  src="/assets/features/smart_splitter.jpg"
                  alt="Split Expenses & Budgeting"
                  className="about-feature-img"
                  loading="lazy"
                />
                <div className="about-feature-icon-wrap" style={{ background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)' }}>
                  <PieChart size={18} color="#ffffff" />
                </div>
              </div>
              <div className="about-feature-body">
                <h3 className="about-feature-card-title">Split Expenses & Budgeting</h3>
                <p className="about-feature-card-desc">
                  Log spends with multi-currency support, categorize expenses (stay, dining, transport, activities), and split bills equally or custom among companions with zero hassle.
                </p>
              </div>
            </article>

            <article className="about-feature-card">
              <div className="about-feature-img-wrap">
                <img
                  src="/assets/features/magazine_itinerary.jpg"
                  alt="Magazine Itinerary View"
                  className="about-feature-img"
                  loading="lazy"
                />
                <div className="about-feature-icon-wrap" style={{ background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)' }}>
                  <Layers size={18} color="#ffffff" />
                </div>
              </div>
              <div className="about-feature-body">
                <h3 className="about-feature-card-title">Magazine Itinerary View</h3>
                <p className="about-feature-card-desc">
                  Transform your draft plans into a sleek, editorial-style travel magazine complete with commute estimations, route maps, place notes, and 1-click PDF printing.
                </p>
              </div>
            </article>

            <article className="about-feature-card">
              <div className="about-feature-img-wrap">
                <img
                  src="/assets/features/open_data.jpg"
                  alt="Zero Ads & Open Data"
                  className="about-feature-img"
                  loading="lazy"
                />
                <div className="about-feature-icon-wrap" style={{ background: 'linear-gradient(135deg, #6366f1 0%, #4338ca 100%)' }}>
                  <ShieldCheck size={18} color="#ffffff" />
                </div>
              </div>
              <div className="about-feature-body">
                <h3 className="about-feature-card-title">Zero Ads & Open Data</h3>
                <p className="about-feature-card-desc">
                  No banner spam, no paid tier lockouts, and no paywalls. Your travel data is completely yours—export all trips, photos, and expenses as clean JSON anytime.
                </p>
              </div>
            </article>
          </div>
        </section>

        {/* Why TripTrail: Comparison Table */}
        <section className="about-comparison-section">
          <div className="about-section-header">
            <h2 className="about-section-title">Why travelers choose TripTrail 🌟</h2>
            <p className="about-section-desc">
              How TripTrail compares to messy spreadsheets and bloated corporate booking apps.
            </p>
          </div>

          <div className="about-table-container">
            <table className="about-comparison-table">
              <thead>
                <tr>
                  <th>Feature</th>
                  <th className="highlight-col">✨ TripTrail</th>
                  <th>Messy Spreadsheets</th>
                  <th>Corporate Travel Portals</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><strong>User Experience & Aesthetics</strong></td>
                  <td className="highlight-col"><CheckCircle2 size={16} color="#10b981" /> Luxury Slate & Sunset Glass Canvas</td>
                  <td><XCircle size={16} color="#f43f5e" /> Cluttered rows & formulas</td>
                  <td><XCircle size={16} color="#f43f5e" /> Ad-heavy & bloated booking forms</td>
                </tr>
                <tr>
                  <td><strong>AI Itinerary Generation</strong></td>
                  <td className="highlight-col"><CheckCircle2 size={16} color="#10b981" /> Fast, seasonal & custom vibe aware</td>
                  <td><XCircle size={16} color="#f43f5e" /> None (100% manual typing)</td>
                  <td><XCircle size={16} color="#f43f5e" /> Sponsored hotel upsells</td>
                </tr>
                <tr>
                  <td><strong>Interactive Commute & Maps</strong></td>
                  <td className="highlight-col"><CheckCircle2 size={16} color="#10b981" /> Real-time routing & transit timings</td>
                  <td><XCircle size={16} color="#f43f5e" /> None</td>
                  <td><XCircle size={16} color="#f43f5e" /> Basic static map</td>
                </tr>
                <tr>
                  <td><strong>Group Expense Splitting</strong></td>
                  <td className="highlight-col"><CheckCircle2 size={16} color="#10b981" /> Built-in multi-currency Splitwise math</td>
                  <td><XCircle size={16} color="#f43f5e" /> Manual calculation</td>
                  <td><XCircle size={16} color="#f43f5e" /> Not supported</td>
                </tr>
                <tr>
                  <td><strong>Polaroid Photo Scrapbook</strong></td>
                  <td className="highlight-col"><CheckCircle2 size={16} color="#10b981" /> Retro memory books & printable albums</td>
                  <td><XCircle size={16} color="#f43f5e" /> None</td>
                  <td><XCircle size={16} color="#f43f5e" /> None</td>
                </tr>
                <tr>
                  <td><strong>Instant Sharing & Trip Cloning</strong></td>
                  <td className="highlight-col"><CheckCircle2 size={16} color="#10b981" /> 1-Click public web link & instant trip cloning</td>
                  <td><XCircle size={16} color="#f43f5e" /> Clunky spreadsheet sharing & permission errors</td>
                  <td><XCircle size={16} color="#f43f5e" /> Requires mandatory app downloads & logins</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Creator Story & Studio Origin Section */}
        <section className="about-creator-section">
          <div className="about-creator-card">
            {/* Left Visual Studio Artwork Card */}
            <div className="about-creator-art-col">
              <div className="about-creator-art-frame">
                <img
                  src="/assets/features/creator_story.jpg"
                  alt="TripTrail Creator Studio Desk"
                  className="about-creator-art-img"
                  loading="lazy"
                />
                <div className="about-creator-art-overlay" />
                <div className="about-creator-art-badge">
                  <Sparkles size={13} />
                  <span>The Maker's Desk</span>
                </div>

                <div className="about-creator-art-pills">
                  <span className="creator-stat-pill">📍 Bangalore, India</span>
                  <span className="creator-stat-pill">🗺️ 18 Countries</span>
                  <span className="creator-stat-pill">☕ 400+ Coffees</span>
                  <span className="creator-stat-pill">✨ 100% Free</span>
                </div>
              </div>
            </div>

            {/* Right Story Content & Timeline Cards */}
            <div className="about-creator-content">
              <div className="hero-badge" style={{ marginBottom: '0.75rem', alignSelf: 'flex-start' }}>
                <Heart size={14} color="#f43f5e" />
                <span>Crafted by Amit Singh</span>
              </div>

              <h2 className="about-creator-title">
                A unified travel studio built for <span className="text-gradient-sunset">fellow explorers</span>
              </h2>

              <div className="about-story-cards-grid">
                <div className="about-story-mini-card">
                  <div className="story-card-icon">🎒</div>
                  <div>
                    <h4 className="story-card-title">Tired of the 5-App Chaos</h4>
                    <p className="story-card-desc">
                      Planning a trip used to mean juggling notes in Notion, budgets in Splitwise, routes in Google Maps, and photos in Drive—all while dodging annoying popups and corporate ads.
                    </p>
                  </div>
                </div>

                <div className="about-story-mini-card">
                  <div className="story-card-icon">⚡</div>
                  <div>
                    <h4 className="story-card-title">All-in-One Fluid Blueprint</h4>
                    <p className="story-card-desc">
                      TripTrail unites AI seasonal itinerary generation, Splitwise-style expense settlements, vintage Polaroid memory scrapbooks, and interactive world visited maps into one joyful studio.
                    </p>
                  </div>
                </div>

                <div className="about-story-mini-card">
                  <div className="story-card-icon">❤️</div>
                  <div>
                    <h4 className="story-card-title">100% Free & Community Fueled</h4>
                    <p className="story-card-desc">
                      Zero ads, zero subscriptions, and zero paywalls forever. Supported by voluntary coffees from travelers around the world to keep server hosting and AI APIs running.
                    </p>
                  </div>
                </div>
              </div>

              <div className="about-creator-footer-row">
                <div className="about-creator-actions">
                  <a
                    href="https://buymeacoffee.com/singhamit18"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-primary"
                    style={{ background: 'linear-gradient(135deg, #ffdd00 0%, #fbb034 100%)', color: '#0f172a', fontWeight: 800 }}
                  >
                    <Coffee size={16} />
                    <span>Support with a Coffee ☕</span>
                  </a>

                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => navigate('/contact')}
                  >
                    <Mail size={16} />
                    <span>Send Us a Message</span>
                  </button>
                </div>

                <div className="about-creator-signature">
                  <span className="signature-name">Amit Singh</span>
                  <span className="signature-role">Founder & Developer, TripTrail</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Frequently Asked Questions (FAQ) Section for Search & Agentic SEO */}
        <section className="about-faq-section" id="faq">
          <div className="about-section-header">
            <h2 className="about-section-title">Frequently Asked Questions 💡</h2>
            <p className="about-section-desc">
              Everything you need to know about TripTrail, AI planning, and privacy.
            </p>
          </div>

          <div className="about-faq-list">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={idx}
                  className={`about-faq-card ${isOpen ? 'open' : ''}`}
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                >
                  <div className="about-faq-question-row">
                    <h3 className="about-faq-question">{item.q}</h3>
                    <span className="about-faq-toggle-icon">
                      {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                    </span>
                  </div>
                  {isOpen && (
                    <div className="about-faq-answer">
                      <p>{item.a}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Ready to Start Planning CTA */}
        <section className="about-bottom-cta">
          <div className="about-bottom-cta-inner">
            <h2 className="about-bottom-cta-title">Ready to plan your next dream adventure?</h2>
            <p className="about-bottom-cta-sub">
              Zero ads, zero credit cards required. Start planning in seconds.
            </p>
            <div className="about-bottom-cta-buttons">
              <button
                type="button"
                className="btn btn-primary btn-lg"
                onClick={() => navigate('/')}
              >
                <Sparkles size={18} />
                <span>Start Planning Now — It's Free</span>
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-lg"
                onClick={() => navigate('/myatlas')}
              >
                <Globe2 size={18} />
                <span>Explore My Atlas</span>
              </button>
            </div>
          </div>
        </section>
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
