import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowRight, Calendar, Compass, DollarSign, MapPin, Sparkles } from 'lucide-react';
import seoData from '../data/seoContent.json';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useTrip } from '../context/TripContext';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/common/Footer';
import { UserProfileModal } from '../components/UserProfileModal';
import '../styles/seo-hub.css';

const SITE_URL = seoData.siteUrl;

const SeoShell: React.FC<{
  breadcrumbs: { name: string; to: string }[];
  jsonLd?: Record<string, unknown>[];
  children: React.ReactNode;
}> = ({ breadcrumbs, jsonLd = [], children }) => {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const { currentUser, updateProfile, signOut } = useAuth();
  const { userTrips } = useTrip();
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [breadcrumbs[breadcrumbs.length - 1]?.to]);

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: breadcrumbs.map((b, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: b.name,
      item: `${SITE_URL}${b.to === '/' ? '/' : b.to}`,
    })),
  };

  return (
    <div className="app-layout">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      {jsonLd.map((schema, idx) => (
        <script
          key={idx}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
      ))}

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

      <main className="seo-hub-main">
        <nav className="seo-breadcrumbs" aria-label="Breadcrumb">
          {breadcrumbs.map((b, idx) => (
            <React.Fragment key={b.to}>
              {idx > 0 && <span aria-hidden="true">/</span>}
              {idx < breadcrumbs.length - 1 ? (
                <Link to={b.to}>{b.name}</Link>
              ) : (
                <span aria-current="page">{b.name}</span>
              )}
            </React.Fragment>
          ))}
        </nav>

        {children}
      </main>

      <Footer />

      {currentUser && (
        <UserProfileModal
          isOpen={isProfileModalOpen}
          onClose={() => setIsProfileModalOpen(false)}
          user={currentUser}
          trips={userTrips}
          onUpdateUser={updateProfile}
          onSignOut={signOut}
        />
      )}
    </div>
  );
};

export const FeaturesHubPage: React.FC = () => {
  useDocumentMeta({
    title: 'TripTrail Features — Free AI Trip Planner, Expense Splitter, My Atlas & Scrapbook',
    description:
      'Explore every free, ad-free travel tool inside TripTrail: AI day-by-day itinerary studio, printable magazine itineraries, group expense splitter, My Atlas visited country map, Polaroid scrapbooks, and 1-click trip cloning.',
    canonicalPath: '/features',
  });

  return (
    <SeoShell breadcrumbs={[{ name: 'Home', to: '/' }, { name: 'Features', to: '/features' }]}>
      <section className="seo-section">
        <div className="seo-eyebrow">
          <Sparkles size={13} /> 100% FREE &amp; AD-FREE TRAVEL STUDIO
        </div>
        <h1 className="seo-hero-title">Everything you need to plan, split, map &amp; remember your trips</h1>
        <p className="seo-hero-lead">
          TripTrail replaces messy spreadsheets, ad-filled planners, daily-limited expense apps, and separate country trackers in one joyful, open-export studio.
        </p>
        <div className="seo-cta-row">
          <Link to="/auth" className="seo-btn-primary">
            Start Planning Free <ArrowRight size={15} />
          </Link>
          <Link to="/compare" className="seo-btn-secondary">
            Compare vs Wanderlog &amp; Splitwise
          </Link>
        </div>
      </section>

      <section className="seo-section">
        <div className="seo-grid-2">
          {seoData.features.map((feat) => (
            <Link key={feat.slug} to={`/features/${feat.slug}`} className="seo-card seo-card-link">
              <div className="seo-image-frame" style={{ marginBottom: '0.5rem' }}>
                <img src={feat.image} alt={feat.title} loading="lazy" />
              </div>
              <span style={{ fontSize: '0.73rem', fontWeight: 700, color: 'var(--accent-sunset)' }}>{feat.eyebrow}</span>
              <h3>{feat.title}</h3>
              <p>{feat.description}</p>
              <span className="seo-card-cta">
                Explore {feat.shortTitle} <ArrowRight size={14} />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </SeoShell>
  );
};

export const FeatureDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const feature = seoData.features.find((f) => f.slug === slug) ?? seoData.features[0];

  useDocumentMeta({
    title: `${feature.title} • TripTrail`,
    description: feature.description,
    canonicalPath: `/features/${feature.slug}`,
    image: feature.image,
  });

  const howToSchema = {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: `How to use TripTrail ${feature.shortTitle}`,
    description: feature.description,
    step: feature.steps.map((s, idx) => ({
      '@type': 'HowToStep',
      position: idx + 1,
      name: s.name,
      text: s.text,
    })),
  };

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: feature.faqs.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  };

  const otherFeatures = seoData.features.filter((f) => f.slug !== feature.slug);

  return (
    <SeoShell
      breadcrumbs={[
        { name: 'Home', to: '/' },
        { name: 'Features', to: '/features' },
        { name: feature.shortTitle, to: `/features/${feature.slug}` },
      ]}
      jsonLd={[howToSchema, faqSchema]}
    >
      <section className="seo-hero-grid">
        <div>
          <div className="seo-eyebrow">{feature.eyebrow}</div>
          <h1 className="seo-hero-title">{feature.headline}</h1>
          <p className="seo-hero-lead">{feature.description}</p>
          <div className="seo-cta-row">
            <Link to="/auth" className="seo-btn-primary">
              Try {feature.shortTitle} Free <ArrowRight size={15} />
            </Link>
            <Link to="/guides" className="seo-btn-secondary">
              Browse Free Itineraries
            </Link>
          </div>
        </div>
        <div className="seo-image-frame">
          <img src={feature.image} alt={feature.title} />
        </div>
      </section>

      <section className="seo-section">
        <h2>Why travelers love {feature.shortTitle}</h2>
        <div className="seo-grid-2" style={{ marginTop: '1rem' }}>
          {feature.highlights.map((h) => (
            <div key={h.title} className="seo-card">
              <h3>{h.title}</h3>
              <p>{h.detail}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="seo-section">
        <h2>How it works</h2>
        <div className="seo-grid-2" style={{ marginTop: '1rem' }}>
          {feature.steps.map((step, idx) => (
            <div key={step.name} className="seo-card">
              <span className="seo-day-badge">Step {idx + 1}</span>
              <h3>{step.name}</h3>
              <p>{step.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="seo-section">
        <h2>Frequently Asked Questions</h2>
        <div className="seo-faq-list" style={{ marginTop: '1rem' }}>
          {feature.faqs.map((item, idx) => (
            <details key={item.q} className="seo-faq-item" open={idx === 0}>
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="seo-section">
        <h2>Explore more TripTrail tools</h2>
        <div className="seo-grid-3" style={{ marginTop: '1rem' }}>
          {otherFeatures.map((item) => (
            <Link key={item.slug} to={`/features/${item.slug}`} className="seo-card seo-card-link">
              <h3>{item.shortTitle}</h3>
              <p>{item.headline}</p>
              <span className="seo-card-cta">
                Learn more <ArrowRight size={14} />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </SeoShell>
  );
};

export const ComparePage: React.FC = () => {
  useDocumentMeta({
    title: 'TripTrail vs Wanderlog, TripIt, Splitwise & Polarsteps — Free Travel App Comparison',
    description:
      'Compare TripTrail against Wanderlog, TripIt, Splitwise, and Polarsteps across AI itinerary building, route maps, unlimited group expense splitting, My Atlas country maps, Polaroid scrapbooks, and pricing.',
    canonicalPath: '/compare',
  });

  const faqs = [
    {
      q: 'What is the best 100% free alternative to Wanderlog Pro?',
      a: 'TripTrail offers AI day-by-day itineraries, interactive Leaflet route maps, Bookings Vault, printable Magazine PDFs, .ics calendar export, unlimited group expense splitting, Polaroid memory books, and My Atlas visited country tracking for $0 and zero ads.',
    },
    {
      q: 'Can TripTrail replace Splitwise on group trips?',
      a: 'Yes. Unlike Splitwise which limits free users to 3 expenses per day, TripTrail supports unlimited multi-currency trip expenses, equal or custom splits, and automatic minimum-settlement debt math integrated right inside your trip.',
    },
  ];

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  };

  return (
    <SeoShell
      breadcrumbs={[{ name: 'Home', to: '/' }, { name: 'Compare Travel Planners', to: '/compare' }]}
      jsonLd={[faqSchema]}
    >
      <section className="seo-section">
        <div className="seo-eyebrow">HONEST COMPARISON · $0 FOREVER</div>
        <h1 className="seo-hero-title">TripTrail vs Wanderlog, TripIt, Splitwise &amp; Polarsteps</h1>
        <p className="seo-hero-lead">
          Why pay $40–$50/year each for a route planner, a bill splitter, and a travel journal when one ad-free studio unites all of them?
        </p>
        <div className="seo-cta-row">
          <Link to="/auth" className="seo-btn-primary">
            Start Planning Free in TripTrail <ArrowRight size={15} />
          </Link>
          <Link to="/guides" className="seo-btn-secondary">
            Explore Free Destination Guides
          </Link>
        </div>
      </section>

      <section className="seo-section">
        <div className="seo-table-wrap">
          <table className="seo-table">
            <thead>
              <tr>
                <th>Feature</th>
                <th>TripTrail</th>
                <th>Wanderlog</th>
                <th>TripIt</th>
                <th>Splitwise</th>
                <th>Polarsteps</th>
              </tr>
            </thead>
            <tbody>
              {seoData.comparison.map((row) => (
                <tr key={row.feature}>
                  <td><strong>{row.feature}</strong></td>
                  <td className="seo-table-highlight">{row.triptrail}</td>
                  <td>{row.wanderlog}</td>
                  <td>{row.tripit}</td>
                  <td>{row.splitwise}</td>
                  <td>{row.polarsteps}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="seo-section">
        <h2>Comparison FAQs</h2>
        <div className="seo-faq-list" style={{ marginTop: '1rem' }}>
          {faqs.map((item, idx) => (
            <details key={item.q} className="seo-faq-item" open={idx === 0}>
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </section>
    </SeoShell>
  );
};

export const GuidesHubPage: React.FC = () => {
  useDocumentMeta({
    title: 'Free Day-by-Day Travel Itinerary Guides (Japan, Bali, Italy, Switzerland, Goa & More) • TripTrail',
    description:
      'Browse curated, transit-optimized travel itineraries with daily pacing, realistic budgets, and insider tips for Japan, Bali, Italy, Paris, Switzerland, Thailand, Goa, Leh Ladakh, Vietnam, and Greece.',
    canonicalPath: '/guides',
  });

  return (
    <SeoShell breadcrumbs={[{ name: 'Home', to: '/' }, { name: 'Itinerary Guides', to: '/guides' }]}>
      <section className="seo-section">
        <div className="seo-eyebrow">
          <Compass size={13} /> CURATED TRAVEL BLUEPRINTS
        </div>
        <h1 className="seo-hero-title">Free Day-by-Day Destination Itinerary Guides</h1>
        <p className="seo-hero-lead">
          Realistic, geography-smart itineraries crafted for solo travelers, couples, families, and friend groups. Open any guide below or customize it instantly inside TripTrail.
        </p>
      </section>

      <section className="seo-section">
        <div className="seo-grid-2">
          {seoData.guides.map((g) => (
            <Link key={g.slug} to={`/guides/${g.slug}`} className="seo-card seo-card-link">
              <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--accent-sunset)' }}>
                {g.duration.toUpperCase()} · {g.region}
              </span>
              <h3>{g.title}</h3>
              <p>{g.description}</p>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                Best season: {g.bestSeason} · Est. budget: {g.budget}
              </span>
              <span className="seo-card-cta">
                Read full {g.duration} plan <ArrowRight size={14} />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </SeoShell>
  );
};

export const GuideDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const guide = seoData.guides.find((g) => g.slug === slug) ?? seoData.guides[0];

  useDocumentMeta({
    title: `${guide.title} • TripTrail`,
    description: guide.description,
    canonicalPath: `/guides/${guide.slug}`,
  });

  const tripSchema = {
    '@context': 'https://schema.org',
    '@type': 'TouristTrip',
    name: guide.title,
    description: guide.description,
    touristType: ['Solo travelers', 'Couples', 'Families', 'Friends'],
    itinerary: {
      '@type': 'ItemList',
      numberOfItems: guide.days.length,
      itemListElement: guide.days.map((d, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: `${d.day}: ${d.title}`,
        description: d.stops,
      })),
    },
  };

  const otherGuides = seoData.guides.filter((g) => g.slug !== guide.slug).slice(0, 6);

  return (
    <SeoShell
      breadcrumbs={[
        { name: 'Home', to: '/' },
        { name: 'Itinerary Guides', to: '/guides' },
        { name: `${guide.destination} (${guide.duration})`, to: `/guides/${guide.slug}` },
      ]}
      jsonLd={[tripSchema]}
    >
      <section className="seo-section">
        <div className="seo-eyebrow">
          <MapPin size={13} /> {guide.region}
        </div>
        <h1 className="seo-hero-title">{guide.title}</h1>
        <p className="seo-hero-lead">{guide.description}</p>

        <div className="seo-meta-pills">
          <span className="seo-meta-pill"><Calendar size={14} style={{ display: 'inline', verticalAlign: '-2px' }} /> {guide.duration}</span>
          <span className="seo-meta-pill">Best Season: {guide.bestSeason}</span>
          <span className="seo-meta-pill"><DollarSign size={14} style={{ display: 'inline', verticalAlign: '-2px' }} /> {guide.budget}</span>
        </div>

        <div className="seo-cta-row">
          <Link to="/auth" className="seo-btn-primary">
            Customize This {guide.destination} Trip Free <ArrowRight size={15} />
          </Link>
          <Link to="/features/group-expense-splitter" className="seo-btn-secondary">
            Split {guide.destination} Group Costs Free
          </Link>
        </div>
      </section>

      <section className="seo-section">
        <h2>Day-by-Day {guide.destination} Route</h2>
        <div className="seo-day-list" style={{ marginTop: '1rem' }}>
          {guide.days.map((d) => (
            <article key={d.day} className="seo-day-card">
              <span className="seo-day-badge">{d.day}</span>
              <h3>{d.title}</h3>
              <p>{d.stops}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="seo-section">
        <h2>Practical {guide.destination} Planning Tips</h2>
        <div className="seo-card" style={{ marginTop: '1rem' }}>
          <ul style={{ margin: 0, paddingLeft: '1.2rem', lineHeight: 1.7 }}>
            {guide.tips.map((tip) => (
              <li key={tip} style={{ marginBottom: '0.45rem' }}>{tip}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="seo-banner" style={{ marginBottom: '3rem' }}>
        <div>
          <h2>Turn this {guide.destination} blueprint into your live map &amp; magazine</h2>
          <p>
            Use TripTrail&apos;s free AI studio to adjust dates, drag stops on the map, track {guide.destination} group expenses, and build a Polaroid photo book.
          </p>
        </div>
        <Link to="/auth" className="seo-btn-primary">
          Open Free Trip Studio <ArrowRight size={15} />
        </Link>
      </section>

      <section className="seo-section">
        <h2>More Free Destination Itineraries</h2>
        <div className="seo-grid-3" style={{ marginTop: '1rem' }}>
          {otherGuides.map((item) => (
            <Link key={item.slug} to={`/guides/${item.slug}`} className="seo-card seo-card-link">
              <span style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--accent-sunset)' }}>{item.duration}</span>
              <h3>{item.destination}: {item.region}</h3>
              <span className="seo-card-cta">
                View itinerary <ArrowRight size={14} />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </SeoShell>
  );
};
