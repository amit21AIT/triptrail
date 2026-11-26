import React, { useState, useMemo } from 'react';
import {
  Plus,
  Receipt,
  Users,
  Calendar,
  MapPin,
  Tag,
  Search,
  Edit3,
  Trash2,
  PieChart,
  Wallet,
  ArrowLeft,
  CheckCircle2
} from 'lucide-react';
import type { Trip, TripExpense, ExpenseCategory } from '../types/trip';
import {
  formatCurrency,
  formatBudgetCompact,
  calculateTripExpenseTotals,
  getDefaultPartySplitCount,
  getCurrencySymbol,
  normalizeCurrencyCode
} from '../types/trip';
import { useAuth } from '../context/AuthContext';
import { ExpenseModal } from './ExpenseModal';
import { ConfirmModal } from './ConfirmModal';
import { useToast } from './Toast';
import { CustomDropdown } from './common/CustomDropdown';

interface TripExpensesViewProps {
  trip: Trip;
  onUpdateTrip: (updated: Trip) => void;
  onNavigateLanding?: () => void;
  onToggleTripStatus?: (status: 'draft' | 'completed') => void;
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

export const TripExpensesView: React.FC<TripExpensesViewProps> = ({
  trip,
  onUpdateTrip,
  onNavigateLanding,
  onToggleTripStatus
}) => {
  const toast = useToast();
  const { currentUser } = useAuth();
  const currency = normalizeCurrencyCode(currentUser?.preferredCurrency || 'INR');
  const formatMoney = (val: number) => formatCurrency(val, currency);
  const defaultSplit = getDefaultPartySplitCount(trip.partyType);
  const expenses = useMemo(() => trip.expenses || [], [trip.expenses]);

  // Modals state
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [expenseToEdit, setExpenseToEdit] = useState<TripExpense | null>(null);
  const [deletingExpenseId, setDeletingExpenseId] = useState<string | null>(null);

  // Filters state
  const [selectedDayFilter, setSelectedDayFilter] = useState<'all' | 'misc' | number>('all');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<'all' | ExpenseCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Financial calculations
  const totals = useMemo(() => {
    return calculateTripExpenseTotals(expenses, defaultSplit);
  }, [expenses, defaultSplit]);

  // Top category
  const topCategoryInfo = useMemo(() => {
    let maxCat: ExpenseCategory = 'food';
    let maxAmt = 0;
    Object.entries(totals.byCategory).forEach(([cat, amt]) => {
      const num = Number(amt) || 0;
      if (num > maxAmt) {
        maxAmt = num;
        maxCat = cat as ExpenseCategory;
      }
    });
    const percent = totals.total > 0 ? Math.round((maxAmt / totals.total) * 100) : 0;
    return { category: maxCat, amount: maxAmt, percent, meta: CATEGORY_META[maxCat] };
  }, [totals]);

  // Filtered expenses list
  const filteredExpenses = useMemo(() => {
    return expenses.filter((exp) => {
      // Day filter
      if (selectedDayFilter === 'misc') {
        if (exp.dayNumber && exp.dayNumber > 0) return false;
      } else if (typeof selectedDayFilter === 'number') {
        if (exp.dayNumber !== selectedDayFilter) return false;
      }

      // Category filter
      if (selectedCategoryFilter !== 'all' && exp.category !== selectedCategoryFilter) {
        return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = exp.title.toLowerCase().includes(q);
        const matchPlace = exp.activityName?.toLowerCase().includes(q);
        const matchPayer = exp.paidBy?.toLowerCase().includes(q);
        const matchNotes = exp.notes?.toLowerCase().includes(q);
        if (!matchTitle && !matchPlace && !matchPayer && !matchNotes) return false;
      }

      return true;
    }).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [expenses, selectedDayFilter, selectedCategoryFilter, searchQuery]);

  // Handlers for Save / Edit / Delete
  const handleSaveExpense = (
    expenseData: Omit<TripExpense, 'id' | 'createdAt' | 'updatedAt'>,
    expenseId?: string
  ) => {
    let updatedList: TripExpense[];

    if (expenseId) {
      // Update existing
      updatedList = expenses.map((exp) => {
        if (exp.id === expenseId) {
          return {
            ...exp,
            ...expenseData,
            updatedAt: new Date().toISOString()
          };
        }
        return exp;
      });
      toast.success(`Updated "${expenseData.title}"!`, 'Expense Saved');
    } else {
      // Create new
      const newExp: TripExpense = {
        id: `exp-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
        ...expenseData,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      updatedList = [newExp, ...expenses];
      toast.success(`Logged ${formatMoney(expenseData.amount)} for ${expenseData.title}!`, 'Expense Added');
    }

    onUpdateTrip({
      ...trip,
      expenses: updatedList,
      updatedAt: new Date().toISOString()
    });

    setExpenseToEdit(null);
  };

  const handleDeleteExpense = (id: string) => {
    const updatedList = expenses.filter(e => e.id !== id);
    onUpdateTrip({
      ...trip,
      expenses: updatedList,
      updatedAt: new Date().toISOString()
    });
    setDeletingExpenseId(null);
    toast.info('Expense removed from ledger.');
  };

  // Prepare custom dropdown options for Days filter
  const dayFilterOptions = useMemo(() => [
    { value: 'all' as string | number, label: 'All Days', badge: expenses.length },
    ...trip.days.map((d) => {
      const spend = totals.byDay[d.dayNumber] || 0;
      const count = expenses.filter(e => e.dayNumber === d.dayNumber).length;
      return {
        value: d.dayNumber as string | number,
        label: `Day ${d.dayNumber}`,
        badge: spend > 0 ? formatBudgetCompact(spend, currency) : count
      };
    }),
    {
      value: 'misc' as string | number,
      label: 'General / Misc',
      badge: expenses.filter(e => !e.dayNumber || e.dayNumber === 0).length
    }
  ], [expenses, totals.byDay, trip.days, currency]);

  // Prepare custom dropdown options for Categories filter
  const categoryFilterOptions = useMemo(() => [
    { value: 'all' as string | number, label: 'All Categories', badge: expenses.length },
    ...(Object.keys(CATEGORY_META) as ExpenseCategory[]).map((catKey) => ({
      value: catKey as string | number,
      label: CATEGORY_META[catKey].label,
      icon: <span>{CATEGORY_META[catKey].icon}</span>,
      badge: totals.byCategory[catKey] > 0 ? formatBudgetCompact(totals.byCategory[catKey], currency) : undefined
    }))
  ], [expenses.length, totals.byCategory, currency]);

  return (
    <div className="trip-expenses-view" style={{ maxWidth: '1280px', margin: '0 auto', padding: '2rem 1.5rem 4rem' }}>
      {/* Top Action Bar: All Trips on left in same line as Trip status */}
      <div className="no-print status-toggle-banner" style={{ marginBottom: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', flexWrap: 'wrap' }}>
          {/* Highlighted Orange All Trips Button */}
          {onNavigateLanding && (
            <button
              className="btn btn-sm btn-primary all-trips-btn"
              onClick={onNavigateLanding}
              title="Back to All Trips"
              aria-label="Back to All Trips"
            >
              <ArrowLeft size={16} />
              <span className="all-trips-btn-text">All Trips</span>
            </button>
          )}

          {/* Trip Status */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <span style={{ fontSize: '0.92rem', color: 'var(--text-secondary)' }}>
              Trip status: <strong style={{ color: trip.status === 'completed' ? 'var(--accent-emerald)' : 'var(--text-primary)', textTransform: 'capitalize' }}>
                {trip.status}
              </strong>
            </span>
            {onToggleTripStatus && trip.status === 'draft' && (
              <button
                className="btn btn-sm btn-secondary"
                onClick={() => onToggleTripStatus('completed')}
                title="Mark this trip as completed"
              >
                <CheckCircle2 size={14} />
                <span>Mark as Complete 🎉</span>
              </button>
            )}
          </div>
        </div>

        {/* Action Button: Log Expense */}
        <button
          type="button"
          className="btn btn-primary"
          data-tour="log-expense-btn"
          onClick={() => {
            setExpenseToEdit(null);
            setIsExpenseModalOpen(true);
          }}
          style={{
            padding: '0.6rem 1.3rem',
            fontWeight: 800,
            fontSize: '0.9rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.45rem',
            boxShadow: '0 4px 18px rgba(255, 107, 74, 0.35)'
          }}
        >
          <Plus size={16} />
          <span>Log Expense</span>
        </button>
      </div>

      {/* Page Title & Studio Badge */}
      <div style={{ marginBottom: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.35rem' }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              fontSize: '0.78rem',
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              padding: '0.2rem 0.65rem',
              borderRadius: 'var(--radius-full)',
              background: 'rgba(255, 107, 74, 0.12)',
              color: 'var(--accent-sunset-light)',
              border: '1px solid rgba(255, 107, 74, 0.3)'
            }}
          >
            <Receipt size={13} /> Trip Expenses Studio
          </span>
          <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>•</span>
          <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>{trip.destination}</span>
        </div>
        <h1 style={{ fontSize: '2rem', fontWeight: 900, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.03em' }}>
          Trip Expenses & Split Manager
        </h1>
      </div>

      {/* Financial Overview Metrics */}
      <div className="expenses-overview-grid" data-tour="expenses-overview">
        <div className="expense-metric-card">
          <div className="expense-metric-header">
            <span className="expense-metric-label">Total Trip Spend</span>
            <div className="expense-metric-icon-box" style={{ background: 'rgba(255, 107, 74, 0.12)' }}><Wallet size={18} color="var(--accent-sunset)" /></div>
          </div>
          <div className="expense-metric-value">{formatMoney(totals.total)}</div>
          <div className="expense-metric-subtext">{totals.count} expense items logged</div>
        </div>
        <div className="expense-metric-card">
          <div className="expense-metric-header">
            <span className="expense-metric-label">1 Person Share (Splitwise)</span>
            <div className="expense-metric-icon-box" style={{ background: 'rgba(16, 185, 129, 0.12)' }}><Users size={18} color="var(--accent-emerald)" /></div>
          </div>
          <div className="expense-metric-value" style={{ color: 'var(--accent-emerald)' }}>{formatMoney(totals.perPerson)}</div>
          <div className="expense-metric-subtext">Based on {defaultSplit}-person split for {trip.partyType} party</div>
        </div>
        <div className="expense-metric-card">
          <div className="expense-metric-header">
            <span className="expense-metric-label">Avg Daily Spend (1 Person)</span>
            <div className="expense-metric-icon-box" style={{ background: 'rgba(56, 189, 248, 0.12)' }}><Calendar size={18} color="var(--accent-azure)" /></div>
          </div>
          <div className="expense-metric-value" style={{ color: 'var(--accent-azure)' }}>{totals.total > 0 ? formatMoney(Math.round(totals.perPerson / Math.max(1, trip.daysCount))) : `${getCurrencySymbol(currency)}0`}</div>
          <div className="expense-metric-subtext">Across {trip.daysCount} planned days in {trip.destination}</div>
        </div>
        <div className="expense-metric-card">
          <div className="expense-metric-header">
            <span className="expense-metric-label">Top Spend Category</span>
            <div className="expense-metric-icon-box" style={{ background: 'rgba(234, 179, 8, 0.12)' }}><PieChart size={18} color="var(--accent-gold)" /></div>
          </div>
          <div className="expense-metric-value" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <span>{topCategoryInfo.meta.icon}</span>
            <span style={{ fontSize: '0.85em' }}>{topCategoryInfo.meta.label}</span>
          </div>
          <div className="expense-metric-subtext">{formatMoney(topCategoryInfo.amount)} ({topCategoryInfo.percent}% of total spend)</div>
        </div>
      </div>

      {/* Analytics Breakdown Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
        <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-xl)', padding: '1.5rem 1.6rem' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Calendar size={17} color="var(--accent-sunset)" />
            <span>Day-Wise Spend Breakdown</span>
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            {trip.days.map((day) => {
              const daySpend = totals.byDay[day.dayNumber] || 0;
              const perPersonDay = daySpend / defaultSplit;
              const percent = totals.total > 0 ? Math.round((daySpend / totals.total) * 100) : 0;
              return (
                <div key={day.dayNumber} style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                    <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>Day {day.dayNumber}: {day.title}</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span style={{ fontWeight: 800, color: 'var(--text-primary)' }}>{formatMoney(daySpend)}</span>
                      {daySpend > 0 && <span style={{ fontSize: '0.74rem', color: 'var(--accent-emerald)', fontWeight: 700 }}>(~{formatMoney(perPersonDay)}/p)</span>}
                    </div>
                  </div>
                  <div style={{ height: '7px', width: '100%', borderRadius: 'var(--radius-full)', background: 'var(--bg-surface-elevated)', overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${Math.max(percent, daySpend > 0 ? 3 : 0)}%`, borderRadius: 'var(--radius-full)', background: 'linear-gradient(90deg, var(--accent-sunset) 0%, var(--accent-gold) 100%)', transition: 'width 0.4s ease' }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-xl)', padding: '1.5rem 1.6rem' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Tag size={17} color="var(--accent-gold)" />
            <span>Category Distribution</span>
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
            {(Object.keys(CATEGORY_META) as ExpenseCategory[]).map((catKey) => {
              const meta = CATEGORY_META[catKey];
              const amt = totals.byCategory[catKey] || 0;
              const percent = totals.total > 0 ? Math.round((amt / totals.total) * 100) : 0;
              return (
                <div key={catKey} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: '150px' }}>
                    <span style={{ fontSize: '1.1rem' }}>{meta.icon}</span>
                    <span style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-secondary)' }}>{meta.label}</span>
                  </div>
                  <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{ flex: 1, height: '6px', borderRadius: 'var(--radius-full)', background: 'var(--bg-surface-elevated)', overflow: 'hidden' }}><div style={{ height: '100%', width: `${percent}%`, borderRadius: 'var(--radius-full)', background: meta.color }} /></div>
                    <span style={{ fontSize: '0.82rem', fontWeight: 800, color: 'var(--text-primary)', minWidth: '65px', textAlign: 'right' }}>{formatMoney(amt)}</span>
                    <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)', minWidth: '35px', textAlign: 'right' }}>{percent}%</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Filter Toolbar & Expense Ledger */}
      <div className="expenses-ledger-section">
        <div className="expenses-ledger-header">
          <div>
            <h3 className="expenses-ledger-title">Expense Ledger & Activity Tags</h3>
            <p className="expenses-ledger-subtitle">Showing {filteredExpenses.length} of {expenses.length} expenses</p>
          </div>
          <div className="expenses-filter-controls">
            <div className="input-wrapper expenses-search-box">
              <Search className="input-icon" size={16} />
              <input
                type="text"
                className="input-field"
                placeholder="Search expenses..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="expenses-dropdowns-row">
              <CustomDropdown<string | number>
                options={dayFilterOptions}
                value={selectedDayFilter}
                onChange={(val) => setSelectedDayFilter(val as any)}
                minWidth="130px"
                className="expenses-day-dropdown"
              />
              <CustomDropdown<string | number>
                options={categoryFilterOptions}
                value={selectedCategoryFilter}
                onChange={(val) => setSelectedCategoryFilter(val as any)}
                minWidth="175px"
                className="expenses-category-dropdown"
              />
            </div>
          </div>
        </div>

        {filteredExpenses.length === 0 ? (
          <div className="expenses-empty-state">
            <div className="expenses-empty-icon-wrap">
              <Receipt size={28} color="var(--accent-sunset)" />
            </div>
            <h4 className="expenses-empty-title">
              {expenses.length === 0 ? 'No Expenses Logged Yet' : 'No Matching Expenses Found'}
            </h4>
            <p className="expenses-empty-desc">
              {expenses.length === 0
                ? 'Track dining, sightseeing tickets, cabs, stays, and shopping splits across each day of your journey.'
                : 'Try adjusting your search query or day/category dropdown filters.'}
            </p>
            {expenses.length === 0 ? (
              <button
                type="button"
                className="btn btn-primary expenses-empty-btn"
                onClick={() => {
                  setExpenseToEdit(null);
                  setIsExpenseModalOpen(true);
                }}
              >
                <Plus size={16} />
                <span>Log Your First Expense</span>
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-secondary expenses-empty-btn"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedDayFilter('all');
                  setSelectedCategoryFilter('all');
                }}
              >
                <span>Reset Filters</span>
              </button>
            )}
          </div>
        ) : (
          <div className="expenses-cards-list">
            {filteredExpenses.map((exp: TripExpense) => {
              const meta = CATEGORY_META[exp.category] || CATEGORY_META.misc;
              const splits = exp.splitCount > 0 ? exp.splitCount : defaultSplit;
              const perPersonShare = exp.amount / splits;
              return (
                <div key={exp.id} className="expense-ledger-item">
                  <div className="expense-item-main">
                    <div className="expense-item-cat-icon" style={{ background: meta.bg, borderColor: `${meta.color}40` }}>{meta.icon}</div>
                    <div className="expense-item-content">
                      <div className="expense-item-title-row">
                        <h4 className="expense-item-title">{exp.title}</h4>
                        <span className="expense-item-cat-tag" style={{ background: meta.bg, color: meta.color }}>{meta.label}</span>
                      </div>
                      <div className="expense-item-meta-tags">
                        {exp.dayNumber && exp.dayNumber > 0 ? <span className="expense-tag-pill day"><Calendar size={11} /> Day {exp.dayNumber}</span> : <span className="expense-tag-pill misc">📦 General Spend</span>}
                        {exp.activityName && <span className="expense-tag-pill place"><MapPin size={11} color="var(--accent-sunset)" /> {exp.activityName}</span>}
                        {exp.paidBy && <span className="expense-tag-pill payer">Paid by <strong>{exp.paidBy}</strong></span>}
                        {exp.notes && <span className="expense-tag-pill notes">"{exp.notes}"</span>}
                      </div>
                    </div>
                  </div>
                  <div className="expense-item-right">
                    <div className="expense-item-pricing">
                      <div className="expense-item-amount">{formatMoney(exp.amount)}</div>
                      <div className="expense-item-share">{formatMoney(perPersonShare)} / person ({splits} {splits === 1 ? 'person' : 'people'})</div>
                    </div>
                    <div className="expense-item-actions">
                      <button type="button" className="expense-action-btn edit" onClick={() => { setExpenseToEdit(exp); setIsExpenseModalOpen(true); }} title="Edit Expense"><Edit3 size={15} /></button>
                      <button type="button" className="expense-action-btn delete" onClick={() => setDeletingExpenseId(exp.id)} title="Delete Expense"><Trash2 size={15} /></button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Expense Modal (Add / Edit) */}
      {isExpenseModalOpen && (
        <ExpenseModal
          isOpen={isExpenseModalOpen}
          trip={trip}
          expenseToEdit={expenseToEdit}
          onSave={handleSaveExpense}
          onClose={() => {
            setIsExpenseModalOpen(false);
            setExpenseToEdit(null);
          }}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deletingExpenseId && (
        <ConfirmModal
          isOpen={!!deletingExpenseId}
          title="Remove Expense"
          message="Are you sure you want to remove this expense from your trip ledger? This cannot be undone."
          confirmText="Remove Expense"
          variant="danger"
          onConfirm={() => handleDeleteExpense(deletingExpenseId)}
          onClose={() => setDeletingExpenseId(null)}
        />
      )}
    </div>
  );
};
