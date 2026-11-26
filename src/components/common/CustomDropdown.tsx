import React, { useState, useRef, useEffect, useMemo } from 'react';
import { ChevronDown, Check, Search, X } from 'lucide-react';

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
  searchable?: boolean;
  searchPlaceholder?: string;
  triggerPrefix?: string;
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
  id,
  searchable,
  searchPlaceholder = 'Search...',
  triggerPrefix
}: CustomDropdownProps<T>) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const selectedOption = options.find((opt) => opt.value === value);

  // Auto-enable search if explicitly requested or if list has more than 7 options (e.g. countries, currencies)
  const isSearchable = searchable ?? (options.length > 7);

  // Filter options based on search query
  const filteredOptions = useMemo(() => {
    if (!isSearchable || !searchQuery.trim()) return options;
    const q = searchQuery.toLowerCase().trim();
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        String(opt.value).toLowerCase().includes(q)
    );
  }, [options, isSearchable, searchQuery]);

  // Focus search input and ensure dropdown is comfortably scrolled into view when opened
  useEffect(() => {
    if (isOpen) {
      setSearchQuery('');
      dropdownRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      if (isSearchable) {
        const timer = setTimeout(() => {
          searchInputRef.current?.focus({ preventScroll: true });
        }, 60);
        return () => clearTimeout(timer);
      }
    }
  }, [isOpen, isSearchable]);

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
            {triggerPrefix ? `${triggerPrefix}: ${selectedOption ? selectedOption.label : placeholder}` : (selectedOption ? selectedOption.label : placeholder)}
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
          {/* Search Bar for searchable dropdowns */}
          {isSearchable && (
            <div className="custom-dropdown-search-wrapper" onClick={(e) => e.stopPropagation()}>
              <Search size={14} className="custom-dropdown-search-icon" />
              <input
                ref={searchInputRef}
                type="text"
                className="custom-dropdown-search-input"
                placeholder={searchPlaceholder}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    if (filteredOptions.length > 0) {
                      onChange(filteredOptions[0].value);
                      setIsOpen(false);
                    }
                  }
                }}
              />
              {searchQuery && (
                <button
                  type="button"
                  className="custom-dropdown-search-clear"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSearchQuery('');
                    searchInputRef.current?.focus();
                  }}
                  aria-label="Clear search"
                >
                  <X size={12} />
                </button>
              )}
            </div>
          )}

          <div className="custom-dropdown-list">
            {filteredOptions.length === 0 ? (
              <div className="custom-dropdown-no-results">
                No matching results found
              </div>
            ) : (
              filteredOptions.map((opt) => {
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
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
