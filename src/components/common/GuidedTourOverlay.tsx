import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useTour } from '../../context/TourContext';
import {
  Sparkles,
  ArrowRight,
  ArrowLeft,
  X
} from 'lucide-react';

interface ElementRect {
  top: number;
  left: number;
  width: number;
  height: number;
  bottom: number;
  right: number;
}

export const GuidedTourOverlay: React.FC = () => {
  const {
    isTourActive,
    currentStepIndex,
    currentStep,
    totalSteps,
    nextStep,
    prevStep,
    endTour
  } = useTour();

  const [targetRect, setTargetRect] = useState<ElementRect | null>(null);
  const [popoverStyle, setPopoverStyle] = useState<React.CSSProperties>({});

  const popoverRef = useRef<HTMLDivElement>(null);

  // Dynamic precise position calculation logic
  const updatePosition = useCallback(() => {
    if (!isTourActive || !currentStep) return;

    let el = document.querySelector(currentStep.targetSelector);
    if (!el && currentStep.fallbackTargetSelector) {
      el = document.querySelector(currentStep.fallbackTargetSelector);
    }

    if (!el) {
      setTargetRect(null);
      return;
    }

    const rect = el.getBoundingClientRect();

    const elementRect: ElementRect = {
      top: rect.top,
      left: rect.left,
      width: rect.width,
      height: rect.height,
      bottom: rect.bottom,
      right: rect.right
    };

    setTargetRect(elementRect);

    // Measure live popover dimensions
    const popoverW = popoverRef.current?.offsetWidth || 410;
    const popoverH = popoverRef.current?.offsetHeight || 240;

    const windowW = window.innerWidth;
    const windowH = window.innerHeight;
    const padding = 14;

    const spaceBelow = windowH - rect.bottom - padding;
    const spaceAbove = rect.top - padding;
    const spaceLeft = rect.left - padding;
    const spaceRight = windowW - rect.right - padding;

    let top = 0;
    let left = 0;

    const preferred = currentStep.placement || 'bottom';
    const isTallElement = rect.height > windowH * 0.45 || rect.height > 380;

    if (isTallElement) {
      // For large container cards (like the full trip creator form or large map)
      top = windowH - popoverH - 24;
      left = Math.max(16, (windowW - popoverW) / 2);
    } else if (preferred === 'top') {
      if (spaceAbove >= popoverH + 10) {
        top = rect.top - popoverH - padding;
        left = rect.left + rect.width / 2 - popoverW / 2;
      } else if (spaceBelow >= popoverH + 10) {
        top = rect.bottom + padding;
        left = rect.left + rect.width / 2 - popoverW / 2;
      } else {
        top = 20;
        left = (windowW - popoverW) / 2;
      }
    } else if (preferred === 'bottom') {
      if (spaceBelow >= popoverH + 10) {
        top = rect.bottom + padding;
        left = rect.left + rect.width / 2 - popoverW / 2;
      } else if (spaceAbove >= popoverH + 10) {
        top = rect.top - popoverH - padding;
        left = rect.left + rect.width / 2 - popoverW / 2;
      } else {
        top = windowH - popoverH - 24;
        left = (windowW - popoverW) / 2;
      }
    } else if (preferred === 'left') {
      if (spaceLeft >= popoverW + 10) {
        top = rect.top + rect.height / 2 - popoverH / 2;
        left = rect.left - popoverW - padding;
      } else if (spaceBelow >= popoverH + 10) {
        top = rect.bottom + padding;
        left = rect.left;
      } else {
        top = rect.top - popoverH - padding;
        left = rect.left;
      }
    } else if (preferred === 'right') {
      if (spaceRight >= popoverW + 10) {
        top = rect.top + rect.height / 2 - popoverH / 2;
        left = rect.right + padding;
      } else if (spaceBelow >= popoverH + 10) {
        top = rect.bottom + padding;
        left = rect.left;
      } else {
        top = rect.top - popoverH - padding;
        left = rect.left;
      }
    } else {
      top = rect.bottom + padding;
      left = rect.left + rect.width / 2 - popoverW / 2;
    }

    // STRICT VIEWPORT CLAMPING: Popover is NEVER cut off by screen boundaries
    top = Math.max(16, Math.min(top, windowH - popoverH - 16));
    left = Math.max(16, Math.min(left, windowW - popoverW - 16));

    setPopoverStyle({
      position: 'fixed',
      top: `${top}px`,
      left: `${left}px`,
      zIndex: 10005
    });
  }, [isTourActive, currentStep]);

  // Handle INSTANT focus and scroll to element on step change (zero lag)
  useEffect(() => {
    if (!isTourActive || !currentStep) return;

    let retryCount = 0;
    const maxRetries = 30;

    const findAndFocusElement = () => {
      let el = document.querySelector(currentStep.targetSelector);
      if (!el && currentStep.fallbackTargetSelector) {
        el = document.querySelector(currentStep.fallbackTargetSelector);
      }

      if (el) {
        // ⚡ INSTANT POSITION UPDATE on the same frame (zero delay!)
        updatePosition();

        const rect = el.getBoundingClientRect();
        if (rect.height > window.innerHeight * 0.45) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }

        // Keep spotlight tightly synced during smooth scrolling
        requestAnimationFrame(updatePosition);
        setTimeout(updatePosition, 80);
        setTimeout(updatePosition, 200);
        setTimeout(updatePosition, 380);
      } else if (retryCount < maxRetries) {
        retryCount++;
        // Fast 30ms polling for new routes / mounting views
        setTimeout(findAndFocusElement, 30);
      } else {
        setTargetRect(null);
      }
    };

    // Execute immediately on step change
    findAndFocusElement();

    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);

    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [isTourActive, currentStepIndex, currentStep, updatePosition]);

  // Keyboard navigation
  useEffect(() => {
    if (!isTourActive) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        endTour();
      } else if (e.key === 'ArrowRight') {
        nextStep();
      } else if (e.key === 'ArrowLeft') {
        prevStep();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isTourActive, nextStep, prevStep, endTour]);

  if (!isTourActive || !currentStep) return null;

  const progressPercent = ((currentStepIndex + 1) / totalSteps) * 100;
  const isLastStep = currentStepIndex === totalSteps - 1;

  return (
    <div className="guided-tour-root animate-fadeIn">
      {/* SVG Spotlight Mask Cutout with smooth transition */}
      <svg className="guided-tour-mask-svg" aria-hidden="true">
        <defs>
          <mask id="tour-spotlight-mask">
            <rect x="0" y="0" width="100%" height="100%" fill="white" />
            {targetRect && (
              <rect
                x={targetRect.left - 6}
                y={targetRect.top - 6}
                width={targetRect.width + 12}
                height={targetRect.height + 12}
                rx={12}
                ry={12}
                fill="black"
                style={{
                  transition: 'x 0.35s cubic-bezier(0.16, 1, 0.3, 1), y 0.35s cubic-bezier(0.16, 1, 0.3, 1), width 0.35s cubic-bezier(0.16, 1, 0.3, 1), height 0.35s cubic-bezier(0.16, 1, 0.3, 1)'
                }}
              />
            )}
          </mask>
        </defs>
        <rect
          x="0"
          y="0"
          width="100%"
          height="100%"
          fill="rgba(3, 7, 18, 0.83)"
          mask="url(#tour-spotlight-mask)"
        />
      </svg>

      {/* Pulsing Neon Glowing Frame around target element */}
      {targetRect && (
        <div
          className="guided-tour-target-ring"
          style={{
            position: 'fixed',
            top: `${targetRect.top - 6}px`,
            left: `${targetRect.left - 6}px`,
            width: `${targetRect.width + 12}px`,
            height: `${targetRect.height + 12}px`,
            borderRadius: '12px',
            borderColor: currentStep.badgeColor || 'var(--accent-sunset)',
            transition: 'top 0.35s cubic-bezier(0.16, 1, 0.3, 1), left 0.35s cubic-bezier(0.16, 1, 0.3, 1), width 0.35s cubic-bezier(0.16, 1, 0.3, 1), height 0.35s cubic-bezier(0.16, 1, 0.3, 1)'
          }}
        />
      )}

      {/* Floating Anchored Tooltip Popover */}
      <div
        ref={popoverRef}
        className="guided-tour-popover animate-scaleUp"
        style={popoverStyle}
        role="dialog"
        aria-modal="true"
        aria-label={currentStep.title}
      >
        {/* Top Progress Line */}
        <div className="guided-tour-progress-bar">
          <div
            className="guided-tour-progress-fill"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Card Header */}
        <div className="guided-tour-card-header">
          <div className="guided-tour-badge" style={{ color: currentStep.badgeColor, borderColor: `${currentStep.badgeColor}40` }}>
            <Sparkles size={12} />
            <span>{currentStep.badge}</span>
          </div>

          <div className="guided-tour-header-right">
            <span className="guided-tour-counter">
              <strong>{currentStepIndex + 1}</strong> / {totalSteps}
            </span>
            <button
              type="button"
              className="guided-tour-close-btn"
              onClick={endTour}
              title="Close Walkthrough (Esc)"
              aria-label="Close Walkthrough"
            >
              <X size={15} />
            </button>
          </div>
        </div>

        {/* Card Body */}
        <div className="guided-tour-card-body">
          <h3 className="guided-tour-title">{currentStep.title}</h3>
          <p className="guided-tour-content">{currentStep.content}</p>

          {currentStep.actionTip && (
            <div className="guided-tour-action-tip">
              <span>{currentStep.actionTip}</span>
            </div>
          )}
        </div>

        {/* Card Footer */}
        <div className="guided-tour-card-footer">
          <button
            type="button"
            className="guided-tour-skip-btn"
            onClick={endTour}
          >
            Skip Tour
          </button>

          <div className="guided-tour-actions-right">
            {currentStepIndex > 0 && (
              <button
                type="button"
                className="btn btn-sm btn-secondary guided-tour-prev-btn"
                onClick={prevStep}
              >
                <ArrowLeft size={14} />
                <span>Back</span>
              </button>
            )}

            <button
              type="button"
              className="btn btn-sm btn-primary guided-tour-next-btn"
              onClick={nextStep}
            >
              <span>{isLastStep ? 'Finish Walkthrough 🎉' : 'Next Step'}</span>
              {!isLastStep && <ArrowRight size={14} />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
