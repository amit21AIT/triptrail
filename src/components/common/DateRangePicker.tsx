import React, { useState, useEffect, useRef } from 'react';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { formatDateRange, parseYMD } from '../../types/trip';

interface DateRangePickerProps {
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  onChange: (startDate: string, endDate: string, daysCount: number) => void;
  minDate?: string;
  label?: string;
  hideLabel?: boolean;
}

function formatISODate(year: number, month: number, day: number): string {
  const m = String(month + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

export function calculateDaysInclusive(startStr: string, endStr: string): number {
  const s = parseYMD(startStr);
  const e = parseYMD(endStr);
  if (!s || !e) return 1;
  const sDate = new Date(s.year, s.month, s.day);
  const eDate = new Date(e.year, e.month, e.day);
  const diff = Math.round((eDate.getTime() - sDate.getTime()) / (1000 * 60 * 60 * 24));
  return Math.max(1, diff + 1);
}

export const DateRangePicker: React.FC<DateRangePickerProps> = ({
  startDate,
  endDate,
  onChange,
  minDate,
  label = 'Trip Dates',
  hideLabel = false
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Today ISO string (YYYY-MM-DD) computed locally
  const now = new Date();
  const todayStr = formatISODate(now.getFullYear(), now.getMonth(), now.getDate());
  const effectiveMinDate = minDate || todayStr;

  // View month state
  const initialParsed = parseYMD(startDate) || parseYMD(todayStr)!;
  const [viewYear, setViewYear] = useState(initialParsed.year);
  const [viewMonth, setViewMonth] = useState(initialParsed.month);

  // Selection state: tracks if user is currently picking the end date
  const [isSelectingEnd, setIsSelectingEnd] = useState(false);
  const [hoveredDate, setHoveredDate] = useState<string | null>(null);

  // Keep view in sync if external startDate changes
  useEffect(() => {
    if (startDate) {
      const p = parseYMD(startDate);
      if (p) {
        setViewYear(p.year);
        setViewMonth(p.month);
      }
    }
  }, [startDate]);

  // Click outside listener
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setIsSelectingEnd(false);
        setHoveredDate(null);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const daysOfWeek = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

  // Month navigation
  const handlePrevMonth = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (viewMonth === 0) {
      setViewYear(viewYear - 1);
      setViewMonth(11);
    } else {
      setViewMonth(viewMonth - 1);
    }
  };

  const handleNextMonth = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (viewMonth === 11) {
      setViewYear(viewYear + 1);
      setViewMonth(0);
    } else {
      setViewMonth(viewMonth + 1);
    }
  };

  // Days in month calculation
  const firstDayIndex = new Date(viewYear, viewMonth, 1).getDay();
  const totalDaysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();

  // Simple clean click handler: First click sets Start, second click sets End
  const handleDateClick = (dateStr: string) => {
    if (dateStr < effectiveMinDate) return;

    if (!isSelectingEnd) {
      // First click: Pick start date
      onChange(dateStr, dateStr, 1);
      setIsSelectingEnd(true);
    } else {
      // Second click: Pick end date
      if (dateStr < startDate) {
        // If clicked earlier date, reset start to clicked date and continue selecting end
        onChange(dateStr, dateStr, 1);
        setIsSelectingEnd(true);
      } else {
        const days = calculateDaysInclusive(startDate, dateStr);
        onChange(startDate, dateStr, days);
        setIsSelectingEnd(false);
        setHoveredDate(null);
      }
    }
  };

  const daysCount = calculateDaysInclusive(startDate, endDate);
  const formattedRange = formatDateRange(startDate, endDate) || 'Select dates';

  // Effective end date including hover preview
  const effectiveEnd = (isSelectingEnd && hoveredDate && hoveredDate >= startDate)
    ? hoveredDate
    : endDate;

  const isMultiDayRange = Boolean(startDate && effectiveEnd && effectiveEnd > startDate);

  const isSelectedStart = (dateStr: string) => startDate === dateStr;
  const isSelectedEnd = (dateStr: string) => effectiveEnd === dateStr;

  const isInRange = (dateStr: string) => {
    if (!startDate || !effectiveEnd) return false;
    return dateStr > startDate && dateStr < effectiveEnd;
  };

  return (
    <div className="date-range-picker-container" ref={containerRef}>
      {!hideLabel && (
        <label className="form-label">
          <Calendar size={17} /> {label}
        </label>
      )}

      {/* Input Trigger Button (Shows the only date range & total days display) */}
      <button
        type="button"
        className={`date-range-trigger ${isOpen ? 'active' : ''}`}
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
      >
        <div className="date-range-trigger-content">
          <Calendar size={16} className="date-range-icon" />
          <span className="date-range-text">{formattedRange}</span>
        </div>
        <span className="date-range-days-pill">
          {daysCount} {daysCount === 1 ? 'Day' : 'Days'}
        </span>
      </button>

      {/* Clean Minimalist Calendar Popover */}
      {isOpen && (
        <div className="date-range-popover animate-fadeIn">
          {/* Month & Year Navigation Header */}
          <div className="calendar-month-header">
            <button
              type="button"
              className="month-nav-btn"
              onClick={handlePrevMonth}
              title="Previous Month"
            >
              <ChevronLeft size={16} />
            </button>
            <span className="calendar-month-title">
              {monthNames[viewMonth]} {viewYear}
            </span>
            <button
              type="button"
              className="month-nav-btn"
              onClick={handleNextMonth}
              title="Next Month"
            >
              <ChevronRight size={16} />
            </button>
          </div>

          {/* Weekday Row */}
          <div className="calendar-weekdays-grid">
            {daysOfWeek.map((day) => (
              <span key={day} className="calendar-weekday">
                {day}
              </span>
            ))}
          </div>

          {/* Continuous Range Highlight Days Grid */}
          <div className="calendar-days-grid">
            {/* Trailing days from previous month */}
            {Array.from({ length: firstDayIndex }).map((_, idx) => {
              const dayNum = prevMonthDays - firstDayIndex + idx + 1;
              return (
                <div key={`prev-${idx}`} className="calendar-day-cell disabled other-month">
                  <span className="day-number">{dayNum}</span>
                </div>
              );
            })}

            {/* Current month days */}
            {Array.from({ length: totalDaysInMonth }).map((_, idx) => {
              const dayNum = idx + 1;
              const dateStr = formatISODate(viewYear, viewMonth, dayNum);
              const isPast = dateStr < effectiveMinDate;
              const isStart = isSelectedStart(dateStr);
              const isEnd = isSelectedEnd(dateStr);
              const inRange = isInRange(dateStr);
              const isToday = dateStr === todayStr;

              const colIndex = (firstDayIndex + idx) % 7; // 0 = Sunday, 6 = Saturday
              const isSunday = colIndex === 0;
              const isSaturday = colIndex === 6;

              let cellClass = 'calendar-day-cell';
              if (isPast) cellClass += ' disabled';
              if (isStart) {
                cellClass += ' selected-start';
                if (isMultiDayRange && !isSaturday) cellClass += ' has-range-end';
              }
              if (isEnd) {
                cellClass += ' selected-end';
                if (isMultiDayRange && !isSunday) cellClass += ' has-range-start';
              }
              if (inRange) {
                cellClass += ' in-range';
                if (isSunday) cellClass += ' range-row-start';
                if (isSaturday) cellClass += ' range-row-end';
              }
              if (isToday && !isStart && !isEnd && !inRange) cellClass += ' is-today';

              return (
                <button
                  key={dateStr}
                  type="button"
                  className={cellClass}
                  disabled={isPast}
                  onClick={() => handleDateClick(dateStr)}
                  onMouseEnter={() => {
                    if (isSelectingEnd && startDate) {
                      setHoveredDate(dateStr);
                    }
                  }}
                  title={dateStr}
                >
                  <span className="day-number">{dayNum}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
