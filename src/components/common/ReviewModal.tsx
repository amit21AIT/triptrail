import React, { useState } from 'react';
import { Star, X, Sparkles, Send, CheckCircle2 } from 'lucide-react';
import { saveUserReview, submitReviewToEmail } from '../../services/feedbackService';
import type { UserReview } from '../../services/feedbackService';
import { useToast } from '../Toast';

interface ReviewModalProps {
  isOpen: boolean;
  initialRating?: number;
  onClose: () => void;
  onReviewSubmitted?: (review: UserReview) => void;
}

export const ReviewModal: React.FC<ReviewModalProps> = ({
  isOpen,
  initialRating = 5,
  onClose,
  onReviewSubmitted
}) => {
  const toast = useToast();
  const [rating, setRating] = useState<number>(initialRating || 5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [travelerType, setTravelerType] = useState('Couple Getaway');
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  if (!isOpen) return null;

  const currentScore = hoverRating !== null ? hoverRating : rating;

  const ratingPhrases: Record<number, { text: string; emoji: string }> = {
    1: { text: 'Needs Work', emoji: '😕' },
    2: { text: 'Could Be Better', emoji: '🛠️' },
    3: { text: 'Good Start', emoji: '💡' },
    4: { text: 'Great Experience!', emoji: '👍' },
    5: { text: 'Loved It! Amazing!', emoji: '🌟' }
  };

  const travelerTypes = [
    { id: 'Couple Getaway', label: '💑 Couple' },
    { id: 'Solo Explorer', label: '🎒 Solo' },
    { id: 'Family with Kids', label: '👨‍👩‍👧‍👦 Family' },
    { id: 'Friends Group', label: '👯‍♂️ Friends' }
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) {
      toast.warning('Please share a short thought or feedback before submitting!', 'Feedback Required');
      return;
    }

    setIsSubmitting(true);
    try {
      // 1. Save review locally
      const saved = saveUserReview({
        name: name.trim() || 'TripTrail Explorer',
        travelerType,
        rating,
        comment: comment.trim()
      });

      // 2. Dispatch silently to creator's inbox
      await submitReviewToEmail({
        rating,
        comment: comment.trim(),
        name: name.trim() || 'TripTrail Explorer',
        travelerType
      });

      setIsSuccess(true);
      if (onReviewSubmitted) {
        onReviewSubmitted(saved);
      }
      toast.success('Your review has been submitted to the creator. Thank you for shaping TripTrail!', 'Review Received ✨');

      setTimeout(() => {
        setIsSuccess(false);
        onClose();
      }, 1800);
    } catch (err) {
      console.warn('Error submitting review:', err);
      toast.success('Thank you! Your feedback has been saved.', 'Review Recorded');
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop review-modal-backdrop animate-fadeIn" onClick={onClose}>
      <div
        className="modal-content review-modal-card animate-scaleUp"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Absolute Top-Right Close Button */}
        <button
          type="button"
          className="review-modal-close"
          onClick={onClose}
          aria-label="Close modal"
        >
          <X size={18} />
        </button>

        {isSuccess ? (
          <div className="review-success-view">
            <div className="review-success-icon">
              <CheckCircle2 size={36} />
            </div>
            <h3 className="review-success-title">
              Thank You So Much! 🎉
            </h3>
            <p className="review-success-desc">
              Your feedback is directly emailed to the creator and helps make TripTrail even better for travelers worldwide.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="review-form">
            {/* Header */}
            <div className="review-modal-header">
              <div className="reviews-badge" style={{ marginBottom: '0.5rem' }}>
                <Sparkles size={13} />
                <span>Rate Your Experience</span>
              </div>
              <h3 className="review-modal-title">
                How do you like TripTrail?
              </h3>
              <p className="review-modal-subtitle">
                Share quick feedback with the creator to help improve your travel planner.
              </p>
            </div>

            {/* Interactive Star Rating Selector */}
            <div className="review-stars-wrapper">
              <div className="review-stars-row">
                {[1, 2, 3, 4, 5].map((starVal) => {
                  const isFilled = starVal <= currentScore;
                  return (
                    <button
                      key={starVal}
                      type="button"
                      className={`star-rating-btn ${isFilled ? 'active' : ''}`}
                      onClick={() => setRating(starVal)}
                      onMouseEnter={() => setHoverRating(starVal)}
                      onMouseLeave={() => setHoverRating(null)}
                      aria-label={`${starVal} Star`}
                    >
                      <Star
                        size={32}
                        className={isFilled ? 'star-filled' : 'star-empty'}
                        fill={isFilled ? '#ff8a65' : 'transparent'}
                        color={isFilled ? '#ff8a65' : 'var(--text-muted)'}
                      />
                    </button>
                  );
                })}
              </div>
              <div className="review-rating-feedback-pill">
                <span>{ratingPhrases[currentScore]?.emoji} </span>
                <span>{ratingPhrases[currentScore]?.text}</span>
              </div>
            </div>

            {/* Traveler Type Chips */}
            <div className="review-form-group">
              <label className="review-field-label">
                Travelling Style
              </label>
              <div className="review-traveler-grid">
                {travelerTypes.map((type) => (
                  <button
                    key={type.id}
                    type="button"
                    className={`review-traveler-chip ${travelerType === type.id ? 'active' : ''}`}
                    onClick={() => setTravelerType(type.id)}
                  >
                    {type.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Optional Name */}
            <div className="review-form-group">
              <label className="review-field-label">
                Your Name <span className="label-optional">(optional)</span>
              </label>
              <input
                type="text"
                className="review-input-field"
                placeholder="e.g. Alex M."
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={40}
              />
            </div>

            {/* Review Comment Textarea */}
            <div className="review-form-group" style={{ marginBottom: '1.5rem' }}>
              <label className="review-field-label">
                Your Review & Feedback
              </label>
              <textarea
                className="review-textarea-field"
                rows={3}
                placeholder="What did you like most, or what features would you like to see next?"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                maxLength={500}
                required
              />
            </div>

            {/* Action Buttons */}
            <div className="review-form-actions">
              <button
                type="button"
                className="btn btn-secondary review-action-btn"
                onClick={onClose}
                disabled={isSubmitting}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary review-action-btn"
                disabled={isSubmitting || !comment.trim()}
              >
                <Send size={14} />
                <span>{isSubmitting ? 'Submitting...' : 'Submit Review'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
