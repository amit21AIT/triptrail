import React, { useState, useEffect } from 'react';
import {
  X,
  Plus,
  Receipt,
  Users,
  Calendar,
  MapPin,
  Tag,
  User,
  FileText
} from 'lucide-react';
import type { Trip, TripExpense, ExpenseCategory } from '../types/trip';
import { formatCurrency, getCurrencySymbol, getDefaultPartySplitCount, normalizeCurrencyCode } from '../types/trip';
import { useAuth } from '../context/AuthContext';
import { CustomDropdown } from './common/CustomDropdown';

interface ExpenseModalProps {
  isOpen: boolean;
  trip: Trip;
  expenseToEdit?: TripExpense | null;
  defaultDayNumber?: number;
  defaultActivityId?: string;
  onSave: (expenseData: Omit<TripExpense, 'id' | 'createdAt' | 'updatedAt'>, expenseId?: string) => void;
  onClose: () => void;
}

const CATEGORY_META: Record<ExpenseCategory, { label: string; icon: string; color: string; bg: string }> = {
  food: { label: 'Food & Dining', icon: '🍽️', color: '#f97316', bg: 'rgba(249, 115, 22, 0.12)' },
  tickets: { label: 'Entry & Tickets', icon: '🎟️', color: '#8b5cf6', bg: 'rgba(139, 92, 246, 0.12)' },
  transit: { label: 'Transit & Fuel', icon: '🚕', color: '#38bdf8', bg: 'rgba(56, 189, 248, 0.12)' },
  stay: { label: 'Accommodation', icon: '🏨', color: '#ec4899', bg: 'rgba(236, 72, 153, 0.12)' },
  shopping: { label: 'Shopping', icon: '🛍️', color: '#eab308', bg: 'rgba(234, 179, 8, 0.12)' },
  activities: { label: 'Activities', icon: '🎯', color: '#10b981', bg: 'rgba(16, 185, 129, 0.12)' },
  misc: { label: 'Miscellaneous', icon: '📦', color: '#94a3b8', bg: 'rgba(148, 163, 184, 0.12)' }
};

const QUICK_TITLES = [
  'Dinner & Drinks',
  'Museum Entry Tickets',
  'Cab / Taxi Fare',
  'Morning Cafe & Pastries',
  'Souvenirs & Gifts',
  'Local Street Food',
  'Guided Tour Fee',
  'Snacks & Bottled Water'
];

export const ExpenseModal: React.FC<ExpenseModalProps> = ({
  isOpen,
  trip,
  expenseToEdit,
  defaultDayNumber,
  defaultActivityId,
  onSave,
  onClose
}) => {
  const { currentUser } = useAuth();
  const currency = normalizeCurrencyCode(currentUser?.preferredCurrency || 'INR');
  const initialSplit = expenseToEdit?.splitCount || getDefaultPartySplitCount(trip.partyType);
  const [title, setTitle] = useState(expenseToEdit?.title || '');
  const [amountStr, setAmountStr] = useState(expenseToEdit?.amount ? String(expenseToEdit.amount) : '');
  const [category, setCategory] = useState<ExpenseCategory>(expenseToEdit?.category || 'food');
  const [splitCount, setSplitCount] = useState<number>(initialSplit);
  const [dayNumber, setDayNumber] = useState<number>(
    expenseToEdit?.dayNumber !== undefined ? expenseToEdit.dayNumber : (defaultDayNumber || 1)
  );
  const [activityId, setActivityId] = useState<string>(
    expenseToEdit?.activityId || defaultActivityId || ''
  );
  const [paidBy, setPaidBy] = useState(expenseToEdit?.paidBy || '');
  const [notes, setNotes] = useState(expenseToEdit?.notes || '');
  const [error, setError] = useState<string | null>(null);

  // Reset or initialize on open / change
  useEffect(() => {
    if (expenseToEdit) {
      setTitle(expenseToEdit.title);
      setAmountStr(String(expenseToEdit.amount));
      setCategory(expenseToEdit.category);
      setSplitCount(expenseToEdit.splitCount || getDefaultPartySplitCount(trip.partyType));
      setDayNumber(expenseToEdit.dayNumber !== undefined ? expenseToEdit.dayNumber : 1);
      setActivityId(expenseToEdit.activityId || '');
      setPaidBy(expenseToEdit.paidBy || '');
      setNotes(expenseToEdit.notes || '');
    } else {
      setTitle('');
      setAmountStr('');
      setCategory('food');
      setSplitCount(getDefaultPartySplitCount(trip.partyType));
      setDayNumber(defaultDayNumber !== undefined ? defaultDayNumber : 1);
      setActivityId(defaultActivityId || '');
      setPaidBy('');
      setNotes('');
    }
    setError(null);
  }, [isOpen, expenseToEdit, defaultDayNumber, defaultActivityId, trip.partyType]);

  if (!isOpen) return null;

  // Find activities for the selected day
  const selectedDay = trip.days.find(d => d.dayNumber === dayNumber);
  const availableActivities = selectedDay ? selectedDay.activities : [];

  const parsedAmount = parseFloat(amountStr) || 0;
  const perPersonAmount = splitCount > 0 ? parsedAmount / splitCount : parsedAmount;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please provide an expense title or description.');
      return;
    }
    if (parsedAmount <= 0) {
      setError(`Please enter a valid expense cost greater than ${getCurrencySymbol(currency)}0.`);
      return;
    }

    // Find activity name if activityId is selected
    let activityName: string | undefined = undefined;
    if (activityId && dayNumber > 0) {
      const act = availableActivities.find(a => a.id === activityId);
      if (act) activityName = act.name;
    }

    onSave(
      {
        title: title.trim(),
        amount: parsedAmount,
        category,
        splitCount: Math.max(1, splitCount),
        dayNumber: dayNumber > 0 ? dayNumber : undefined,
        activityId: activityId || undefined,
        activityName,
        paidBy: paidBy.trim() || undefined,
        notes: notes.trim() || undefined
      },
      expenseToEdit?.id
    );

    onClose();
  };

  return (
    <div className="modal-backdrop" style={{ zIndex: 1100, backdropFilter: 'blur(10px)' }}>
      <div
        className="modal-content"
        style={{
          maxWidth: '560px',
          width: '92%',
          padding: '2rem 2.2rem 1.8rem',
          borderRadius: 'var(--radius-xl)',
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-medium)',
          boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.6)',
          overflowX: 'hidden',
          boxSizing: 'border-box'
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div
              style={{
                width: '42px',
                height: '42px',
                borderRadius: 'var(--radius-md)',
                background: 'linear-gradient(135deg, var(--accent-sunset) 0%, var(--accent-rose) 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: 'var(--shadow-glow)'
              }}
            >
              <Receipt size={22} color="#ffffff" />
            </div>
            <div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>
                {expenseToEdit ? 'Edit Trip Expense' : 'Log Trip Expense'}
              </h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: '0.15rem 0 0 0' }}>
                {trip.title} • {trip.destination}
              </p>
            </div>
          </div>

          <button className="modal-close-btn" onClick={onClose} title="Close">
            <X size={16} />
          </button>
        </div>

        {error && (
          <div
            style={{
              padding: '0.65rem 0.9rem',
              borderRadius: 'var(--radius-md)',
              background: 'rgba(244, 63, 94, 0.12)',
              border: '1px solid rgba(244, 63, 94, 0.3)',
              color: '#f43f5e',
              fontSize: '0.84rem',
              fontWeight: 600,
              marginBottom: '1rem'
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* Amount & Splitwise Pill Header */}
          <div
            style={{
              background: 'var(--bg-surface-elevated)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-lg)',
              padding: '1.1rem 1.25rem',
              marginBottom: '1.25rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '1rem',
              flexWrap: 'wrap'
            }}
          >
            <div style={{ flex: '1 1 180px' }}>
              <label style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Total Cost ({currency})
              </label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginTop: '0.2rem' }}>
                <span style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--accent-sunset-light)' }}>
                  {getCurrencySymbol(currency)}
                </span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  placeholder="0.00"
                  value={amountStr}
                  onChange={(e) => {
                    setAmountStr(e.target.value);
                    if (error) setError(null);
                  }}
                  className="expense-amount-input"
                  style={{
                    background: 'transparent',
                    border: 'none',
                    fontSize: '1.6rem',
                    fontWeight: 800,
                    color: 'var(--text-primary)',
                    width: '100%',
                    outline: 'none',
                    MozAppearance: 'textfield',
                    WebkitAppearance: 'none'
                  }}
                  autoFocus
                />
              </div>
            </div>

            {/* Split Stepper */}
            <div style={{ textAlign: 'right', minWidth: '150px' }}>
              <label style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '0.3rem' }}>
                <Users size={12} /> Split Between
              </label>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', marginTop: '0.3rem', background: 'var(--bg-surface)', padding: '0.25rem 0.5rem', borderRadius: 'var(--radius-full)', border: '1px solid var(--border-subtle)' }}>
                <button
                  type="button"
                  onClick={() => setSplitCount(prev => Math.max(1, prev - 1))}
                  style={{
                    width: '24px',
                    height: '24px',
                    borderRadius: '50%',
                    border: 'none',
                    background: 'var(--bg-surface-elevated)',
                    color: 'var(--text-primary)',
                    cursor: 'pointer',
                    fontWeight: 800,
                    fontSize: '0.9rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  -
                </button>
                <span style={{ fontWeight: 800, fontSize: '0.92rem', minWidth: '22px', textAlign: 'center', color: 'var(--text-primary)' }}>
                  {splitCount}
                </span>
                <button
                  type="button"
                  onClick={() => setSplitCount(prev => prev + 1)}
                  style={{
                    width: '24px',
                    height: '24px',
                    borderRadius: '50%',
                    border: 'none',
                    background: 'var(--bg-surface-elevated)',
                    color: 'var(--text-primary)',
                    cursor: 'pointer',
                    fontWeight: 800,
                    fontSize: '0.9rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  +
                </button>
              </div>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--accent-emerald)', marginTop: '0.3rem' }}>
                {parsedAmount > 0 ? `${formatCurrency(perPersonAmount, currency)} / person` : `${getCurrencySymbol(currency)}0 / person`}
              </div>
            </div>
          </div>

          {/* Expense Title */}
          <div className="form-group" style={{ marginBottom: '1rem' }}>
            <label className="form-label">
              <FileText size={15} /> What is this expense for?
            </label>
            <input
              type="text"
              className="input-field"
              placeholder="e.g. Dinner at Le Relais, Museum Entry Tickets..."
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError(null);
              }}
            />

            {/* Quick Title Suggestions */}
            <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', marginTop: '0.45rem' }}>
              {QUICK_TITLES.slice(0, 4).map((qt, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setTitle(qt)}
                  style={{
                    fontSize: '0.74rem',
                    padding: '0.2rem 0.55rem',
                    borderRadius: 'var(--radius-full)',
                    background: 'var(--bg-surface-elevated)',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--text-secondary)',
                    cursor: 'pointer'
                  }}
                >
                  + {qt}
                </button>
              ))}
            </div>
          </div>

          {/* Category Selector Chips */}
          <div className="form-group" style={{ marginBottom: '1rem' }}>
            <label className="form-label">
              <Tag size={15} /> Category
            </label>
            <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
              {(Object.keys(CATEGORY_META) as ExpenseCategory[]).map((catKey) => {
                const meta = CATEGORY_META[catKey];
                const isSelected = category === catKey;
                return (
                  <button
                    key={catKey}
                    type="button"
                    onClick={() => setCategory(catKey)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      padding: '0.38rem 0.75rem',
                      borderRadius: 'var(--radius-full)',
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      border: isSelected ? `1.5px solid ${meta.color}` : '1px solid var(--border-subtle)',
                      background: isSelected ? meta.bg : 'var(--bg-surface-elevated)',
                      color: isSelected ? 'var(--text-primary)' : 'var(--text-secondary)',
                      transition: 'all var(--transition-fast)'
                    }}
                  >
                    <span>{meta.icon}</span>
                    <span>{meta.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Day & Activity / Place Tagging */}
          <div className="modal-form-grid-2" style={{ marginBottom: '1rem' }}>
            {/* Day Selector */}
            <div className="form-group" style={{ margin: 0, minWidth: 0 }}>
              <label className="form-label">
                <Calendar size={14} /> Trip Day
              </label>
              <CustomDropdown<number>
                options={[
                  { value: 0, label: '📦 Misc / General (All Days)' },
                  ...trip.days.map((d) => {
                    const cleanTitle = /^day\s*\d+[\s:–-]*/i.test(d.title.trim())
                      ? d.title.trim()
                      : `Day ${d.dayNumber}: ${d.title.trim()}`;
                    return {
                      value: d.dayNumber,
                      label: cleanTitle
                    };
                  })
                ]}
                value={dayNumber}
                onChange={(val) => {
                  setDayNumber(val);
                  setActivityId(''); // reset activity selection when day changes
                }}
                minWidth="100%"
              />
            </div>

            {/* Activity / Place Selector */}
            <div className="form-group" style={{ margin: 0, minWidth: 0 }}>
              <label className="form-label">
                <MapPin size={14} /> Place / Activity
              </label>
              <CustomDropdown<string>
                options={[
                  {
                    value: '',
                    label: dayNumber === 0 ? 'General Trip Spend' : 'General Day Spend'
                  },
                  ...availableActivities.map((act) => ({
                    value: act.id,
                    label: `${act.name}${act.timeOfDay ? ` (${act.timeOfDay})` : ''}`
                  }))
                ]}
                value={activityId}
                onChange={(val) => setActivityId(val)}
                minWidth="100%"
              />
            </div>
          </div>

          {/* Optional Paid By & Notes in 2 columns */}
          <div className="modal-form-grid-2" style={{ marginBottom: '1.4rem' }}>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label" style={{ fontSize: '0.78rem' }}>
                <User size={13} /> Paid By (Optional)
              </label>
              <input
                type="text"
                className="input-field"
                placeholder="e.g. Me, Rahul, Shared Card"
                value={paidBy}
                onChange={(e) => setPaidBy(e.target.value)}
                style={{ padding: '0.55rem 0.8rem', fontSize: '0.84rem' }}
              />
            </div>

            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label" style={{ fontSize: '0.78rem' }}>
                <FileText size={13} /> Notes / Reference (Optional)
              </label>
              <input
                type="text"
                className="input-field"
                placeholder="e.g. Bill #482, Cash, Split evenly"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                style={{ padding: '0.55rem 0.8rem', fontSize: '0.84rem' }}
              />
            </div>
          </div>

          {/* Modal Actions */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '0.75rem' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
              style={{ padding: '0.65rem 1.2rem', fontSize: '0.88rem' }}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="btn btn-primary"
              style={{
                padding: '0.65rem 1.4rem',
                fontSize: '0.88rem',
                fontWeight: 800,
                display: 'flex',
                alignItems: 'center',
                gap: '0.45rem'
              }}
            >
              <Plus size={16} />
              <span>{expenseToEdit ? 'Save Changes' : 'Add Expense'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
