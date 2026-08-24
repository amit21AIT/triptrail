import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GripVertical } from 'lucide-react';

const STORAGE_KEY = 'tt_buymeacoffee_pos';

interface Position {
  x: number;
  y: number;
}

export const BuyMeACoffeeFloatingWidget: React.FC = () => {
  const [position, setPosition] = useState<Position | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const dragStartRef = useRef<{ startX: number; startY: number; initialX: number; initialY: number } | null>(null);
  const hasMovedRef = useRef(false);

  // Initialize position safely on client side
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (typeof parsed.x === 'number' && typeof parsed.y === 'number') {
          // Clamp within current window
          const clampedX = Math.max(12, Math.min(window.innerWidth - 60, parsed.x));
          const clampedY = Math.max(12, Math.min(window.innerHeight - 60, parsed.y));
          setPosition({ x: clampedX, y: clampedY });
          return;
        }
      }
    } catch {
      // Fallback
    }

    // Default: Position at bottom right, but ABOVE the Leaflet map zoom controls (bottom: 120px)
    const defaultX = Math.max(12, window.innerWidth - 68);
    const defaultY = Math.max(12, window.innerHeight - 130);
    setPosition({ x: defaultX, y: defaultY });
  }, []);

  // Handle window resize to keep widget inside viewport
  useEffect(() => {
    const handleResize = () => {
      setPosition((prev) => {
        if (!prev) return null;
        const clampedX = Math.max(12, Math.min(window.innerWidth - 60, prev.x));
        const clampedY = Math.max(12, Math.min(window.innerHeight - 60, prev.y));
        return { x: clampedX, y: clampedY };
      });
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Drag listeners
  const handleStart = (clientX: number, clientY: number) => {
    if (!position) return;
    setIsDragging(true);
    hasMovedRef.current = false;
    dragStartRef.current = {
      startX: clientX,
      startY: clientY,
      initialX: position.x,
      initialY: position.y
    };
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    // Only left click
    if (e.button !== 0) return;
    handleStart(e.clientX, e.clientY);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    if (touch) {
      handleStart(touch.clientX, touch.clientY);
    }
  };

  const handleMove = useCallback(
    (clientX: number, clientY: number) => {
      if (!dragStartRef.current) return;

      const deltaX = clientX - dragStartRef.current.startX;
      const deltaY = clientY - dragStartRef.current.startY;

      if (Math.abs(deltaX) > 4 || Math.abs(deltaY) > 4) {
        hasMovedRef.current = true;
      }

      const newX = dragStartRef.current.initialX + deltaX;
      const newY = dragStartRef.current.initialY + deltaY;

      // Clamp within viewport
      const clampedX = Math.max(12, Math.min(window.innerWidth - 60, newX));
      const clampedY = Math.max(12, Math.min(window.innerHeight - 60, newY));

      setPosition({ x: clampedX, y: clampedY });
    },
    []
  );

  const handleEnd = useCallback(() => {
    if (!dragStartRef.current) return;
    setIsDragging(false);

    if (position) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(position));
      } catch {
        // Safe fallback
      }
    }

    dragStartRef.current = null;
  }, [position]);

  useEffect(() => {
    if (!isDragging) return;

    const onMouseMove = (e: MouseEvent) => {
      handleMove(e.clientX, e.clientY);
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches[0]) {
        handleMove(e.touches[0].clientX, e.touches[0].clientY);
      }
    };

    const onMouseUp = () => {
      handleEnd();
    };

    const onTouchEnd = () => {
      handleEnd();
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', onTouchEnd);

    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
    };
  }, [isDragging, handleMove, handleEnd]);

  const handleClick = (e: React.MouseEvent) => {
    // If the user was dragging, prevent opening the link
    if (hasMovedRef.current) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  if (!position) return null;

  const isActive = isHovered || isFocused || isDragging;

  return (
    <div
      ref={containerRef}
      className="no-print buymeacoffee-floating-container"
      onMouseDown={handleMouseDown}
      onTouchStart={handleTouchStart}
      style={{
        position: 'fixed',
        left: `${position.x}px`,
        top: `${position.y}px`,
        zIndex: 9990,
        display: 'flex',
        alignItems: 'center',
        touchAction: 'none',
        cursor: isDragging ? 'grabbing' : 'grab',
        userSelect: 'none'
      }}
    >
      <a
        href="https://buymeacoffee.com/singhamit18"
        target="_blank"
        rel="noopener noreferrer"
        title="☕ Buy Me a Coffee (Drag anywhere to reposition)"
        aria-label="Buy me a coffee"
        onClick={handleClick}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          height: '46px',
          padding: isActive ? '5px 14px 5px 6px' : '5px',
          borderRadius: '9999px',
          background: 'linear-gradient(135deg, #ffdd00 0%, #fbb034 100%)',
          color: '#0f172a',
          textDecoration: 'none',
          fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
          fontSize: '0.85rem',
          fontWeight: 800,
          letterSpacing: '-0.01em',
          boxShadow: isDragging
            ? '0 18px 38px rgba(0, 0, 0, 0.4), 0 0 25px rgba(251, 176, 52, 0.7)'
            : isActive
            ? '0 10px 25px -3px rgba(251, 176, 52, 0.55), 0 4px 12px rgba(0, 0, 0, 0.25)'
            : '0 4px 14px rgba(251, 176, 52, 0.4), 0 2px 6px rgba(0, 0, 0, 0.15)',
          transform: isDragging
            ? 'scale(1.08)'
            : isActive
            ? 'translateY(-2px) scale(1.03)'
            : 'translateY(0) scale(1)',
          transition: isDragging ? 'none' : 'all 0.35s cubic-bezier(0.34, 1.56, 0.64, 1)',
          border: '1.5px solid rgba(255, 255, 255, 0.5)',
          backdropFilter: 'blur(8px)',
          cursor: isDragging ? 'grabbing' : 'grab',
          userSelect: 'none',
          outline: 'none',
          pointerEvents: isDragging ? 'none' : 'auto'
        }}
      >
        {/* Coffee Cup Badge */}
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '34px',
            height: '34px',
            minWidth: '34px',
            borderRadius: '50%',
            background: '#ffffff',
            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)',
            fontSize: '1.1rem',
            lineHeight: 1,
            transform: isActive ? 'rotate(-10deg) scale(1.08)' : 'rotate(0deg) scale(1)',
            transition: 'transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1)'
          }}
        >
          ☕
        </span>

        {/* Drag Handle Grip Icon (Only visible on hover/active) */}
        {isActive && (
          <GripVertical
            size={13}
            color="#78350f"
            style={{ marginLeft: '4px', opacity: 0.7, flexShrink: 0 }}
          />
        )}

        {/* Smooth Expandable Text Label */}
        <span
          style={{
            display: 'inline-block',
            maxWidth: isActive ? '140px' : '0px',
            opacity: isActive ? 1 : 0,
            overflow: 'hidden',
            whiteSpace: 'nowrap',
            marginLeft: isActive ? '4px' : '0px',
            transition: 'max-width 0.35s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.25s ease, margin-left 0.35s ease',
            color: '#111827',
            fontWeight: 800
          }}
        >
          Buy me a coffee
        </span>
      </a>
    </div>
  );
};
