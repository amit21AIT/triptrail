import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';

export interface DropdownOption<T = string | number> {
  value: T;
  label: string;
  icon?: React.ReactNode;
  badge?: string | number;
}

interface CustomDropdownProps<T = string | number> {
  options: DropdownOption<T>[];
  value: T;
  onChange: (value: T) => void;
  placeholder?: string;
  icon?: React.ReactNode;
  className?: string;
  minWidth?: string | number;
  align?: 'left' | 'right';
  direction?: 'down' | 'up';
  id?: string;
}

export function CustomDropdown<T extends string | number>({
  options,
  value,
  onChange,
  placeholder = 'Select option...',
  icon,
  className = '',
  minWidth = '160px',
  align = 'left',
  direction = 'down',
  id
}: CustomDropdownProps<T>) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((opt) => opt.value === value);

  // Close on outside click
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div
      ref={dropdownRef}
      className={`custom-dropdown-container ${className}`}
      style={{ minWidth }}
      id={id}
    >
      {/* Trigger Button */}
      <button
        type="button"
        className={`custom-dropdown-trigger ${isOpen ? 'active' : ''}`}
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        <div className="custom-dropdown-trigger-content">
          {icon && <span className="custom-dropdown-lead-icon">{icon}</span>}
          {selectedOption?.icon && !icon && (
            <span className="custom-dropdown-opt-icon">{selectedOption.icon}</span>
          )}
          <span className="custom-dropdown-selected-label">
            {selectedOption ? selectedOption.label : placeholder}
          </span>
          {selectedOption?.badge !== undefined && (
            <span className="custom-dropdown-badge">{selectedOption.badge}</span>
          )}
        </div>

        <ChevronDown
          size={15}
          className={`custom-dropdown-chevron ${isOpen ? 'rotate' : ''}`}
        />
      </button>

      {/* Popover Dropdown Menu */}
      {isOpen && (
        <div
          className={`custom-dropdown-menu ${align === 'right' ? 'align-right' : 'align-left'} ${direction === 'up' ? 'drop-up' : 'drop-down'} animate-scaleUp`}
          role="listbox"
        >
          <div className="custom-dropdown-list">
            {options.map((opt) => {
              const isSelected = opt.value === value;
              return (
                <button
                  key={String(opt.value)}
                  type="button"
                  className={`custom-dropdown-item ${isSelected ? 'selected' : ''}`}
                  onClick={() => {
                    onChange(opt.value);
                    setIsOpen(false);
                  }}
                  role="option"
                  aria-selected={isSelected}
                >
                  <div className="custom-dropdown-item-left">
                    {opt.icon && <span className="custom-dropdown-item-icon">{opt.icon}</span>}
                    <span className="custom-dropdown-item-label">{opt.label}</span>
                  </div>

                  <div className="custom-dropdown-item-right">
                    {opt.badge !== undefined && (
                      <span className="custom-dropdown-item-badge">{opt.badge}</span>
                    )}
                    {isSelected && <Check size={14} className="custom-dropdown-check-icon" />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
