import React, { useState, useEffect, useRef } from 'react';
import {
  Star,
  MessageSquarePlus,
  Sparkles,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Globe2,
  Camera,
  PieChart,
  Quote
} from 'lucide-react';
import { getSavedReviews } from '../../services/feedbackService';
import type { UserReview } from '../../services/feedbackService';
import { ReviewModal } from './ReviewModal';

// Clean, premium enterprise feature banners with visual artwork
const APPLICATION_FEATURES = [
  {
    image: '/assets/features/ai_engine.jpg',
    icon: <Sparkles size={16} color="#ffffff" />,
    title: 'AI Smart Engine',
    desc: 'Instant day-by-day routing with commute times & budgets'
  },
  {
    image: '/assets/features/world_atlas.jpg',
    icon: <Globe2 size={16} color="#ffffff" />,
    title: 'Interactive Atlas',
    desc: 'Color-coded world & state visited place tracking'
  },
  {
    image: '/assets/features/polaroid_scrapbook.jpg',
    icon: <Camera size={16} color="#ffffff" />,
    title: 'Polaroid Scrapbook',
    desc: 'Curated visual photo albums & personal memories'
  },
  {
    image: '/assets/features/smart_splitter.jpg',
    icon: <PieChart size={16} color="#ffffff" />,
    title: 'Smart Splitter',
    desc: 'Multi-currency expenses & real-time budget alarms'
  }
];

export const ReviewsSection: React.FC = () => {
  const [reviews, setReviews] = useState<UserReview[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    setReviews(getSavedReviews());

    const checkMobile = () => {
      setIsMobile(window.innerWidth < 1024);
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const itemsPerView = isMobile ? 1 : 2;
  const maxIndex = Math.max(0, reviews.length - itemsPerView);

  // Auto-advance carousel smoothly every 5.5s
  useEffect(() => {
    if (isPaused || maxIndex <= 0) return;

    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev >= maxIndex ? 0 : prev + 1));
    }, 5500);

    return () => clearInterval(timer);
  }, [isPaused, maxIndex]);

  const handleReviewSubmitted = () => {
    // Reviews carousel displays curated verified traveler testimonials
  };

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev <= 0 ? maxIndex : prev - 1));
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev >= maxIndex ? 0 : prev + 1));
  };

  // Touch swipe support for mobile
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const touchEndX = e.changedTouches[0].clientX;
    const diff = touchStartX.current - touchEndX;

    if (Math.abs(diff) > 40) {
      if (diff > 0) {
        handleNext();
      } else {
        handlePrev();
      }
    }
    touchStartX.current = null;
  };

  // Total pages for dot pagination
  const totalDots = maxIndex + 1;

  return (
    <section className="reviews-showcase-section">
      <div className="reviews-showcase-card">
        {/* Clean Header: Title & Write Review Button */}
        <div className="reviews-showcase-header">
          <div>
            <h2 className="reviews-section-title">
              What Travelers Are Saying ✈️
            </h2>
            <p className="reviews-section-subtitle">
              TripTrail is built for explorers who love smart, effortless travel planning.
            </p>
          </div>

          <div className="reviews-header-actions" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <a
              href="https://buymeacoffee.com/singhamit18"
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-sm"
              title="Support TripTrail on Buy Me a Coffee ☕"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                padding: '0.55rem 1.1rem',
                borderRadius: 'var(--radius-md)',
                background: 'rgba(251, 191, 36, 0.06)',
                color: '#fbbf24',
                fontWeight: 700,
                fontSize: '0.85rem',
                textDecoration: 'none',
                border: '1.5px solid rgba(251, 191, 36, 0.65)',
                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
                cursor: 'pointer',
                transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-1px)';
                e.currentTarget.style.background = 'rgba(251, 191, 36, 0.14)';
                e.currentTarget.style.borderColor = '#fbbf24';
                e.currentTarget.style.boxShadow = '0 0 16px rgba(251, 191, 36, 0.35)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'none';
                e.currentTarget.style.background = 'rgba(251, 191, 36, 0.06)';
                e.currentTarget.style.borderColor = 'rgba(251, 191, 36, 0.65)';
                e.currentTarget.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.1)';
              }}
            >
              <span style={{ fontSize: '1rem', lineHeight: 1 }}>☕</span>
              <span>Buy Me a Coffee</span>
            </a>

            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setIsModalOpen(true)}
            >
              <MessageSquarePlus size={16} />
              <span>Write a Review</span>
            </button>
          </div>
        </div>

        {/* Artistic Visual Feature Banners */}
        <div className="reviews-features-grid">
          {APPLICATION_FEATURES.map((feat, idx) => (
            <div key={idx} className="reviews-feature-art-card">
              <div className="reviews-feature-art-img-wrap">
                <img
                  src={feat.image}
                  alt={feat.title}
                  className="reviews-feature-art-img"
                  loading="lazy"
                />
                <div className="reviews-feature-art-gradient" />
                <div className="reviews-feature-art-icon-badge">
                  {feat.icon}
                </div>
              </div>
              <div className="reviews-feature-art-body">
                <h4 className="reviews-feature-art-title">{feat.title}</h4>
                <p className="reviews-feature-art-desc">{feat.desc}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Smooth Animated Review Carousel */}
        <div
          className="reviews-carousel-outer"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {/* Carousel Viewport with Sliding Track */}
          <div className="reviews-carousel-viewport">
            <div
              className="reviews-carousel-track"
              style={{
                transform: `translateX(-${currentIndex * (100 / itemsPerView)}%)`,
                transition: 'transform 0.45s cubic-bezier(0.16, 1, 0.3, 1)'
              }}
            >
              {reviews.map((review) => (
                <div
                  key={review.id}
                  className="reviews-carousel-slide"
                  style={{
                    flex: `0 0 ${100 / itemsPerView}%`,
                    maxWidth: `${100 / itemsPerView}%`
                  }}
                >
                  <div className="review-testimonial-card">
                    <div className="review-card-header">
                      <div className="review-user-meta">
                        <div className="review-avatar">
                          {review.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="review-author-name">{review.name}</div>
                          <div className="review-traveler-type">{review.travelerType}</div>
                        </div>
                      </div>
                      <div className="review-stars-static">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            size={14}
                            fill={i < review.rating ? 'var(--accent-gold)' : 'transparent'}
                            color={i < review.rating ? 'var(--accent-gold)' : 'var(--text-muted)'}
                          />
                        ))}
                      </div>
                    </div>

                    <p className="review-comment-text">
                      <Quote size={14} className="review-inline-quote" />
                      "{review.comment}"
                    </p>

                    <div className="review-card-footer">
                      <span className="review-date">{review.date}</span>
                      {review.badge && (
                        <span className="review-verified-badge">
                          <CheckCircle2 size={11} />
                          <span>{review.badge}</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Carousel Navigation Controls (Arrows & Active Dots) */}
          <div className="reviews-carousel-controls">
            <button
              type="button"
              className="reviews-arrow-btn"
              onClick={handlePrev}
              title="Previous Review"
              aria-label="Previous Review"
            >
              <ChevronLeft size={18} />
            </button>

            <div className="reviews-carousel-dots">
              {Array.from({ length: totalDots }).map((_, i) => (
                <button
                  key={i}
                  type="button"
                  className={`reviews-dot ${currentIndex === i ? 'active' : ''}`}
                  onClick={() => setCurrentIndex(i)}
                  aria-label={`Go to slide ${i + 1}`}
                />
              ))}
            </div>

            <button
              type="button"
              className="reviews-arrow-btn"
              onClick={handleNext}
              title="Next Review"
              aria-label="Next Review"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>

      {/* Review Popup Modal */}
      {isModalOpen && (
        <ReviewModal
          isOpen={isModalOpen}
          initialRating={5}
          onClose={() => setIsModalOpen(false)}
          onReviewSubmitted={handleReviewSubmitted}
        />
      )}
    </section>
  );
};
