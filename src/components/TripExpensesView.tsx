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
  CheckCircle2,
  Download,
  Hotel,
  Plane,
  Train,
  Ticket,
  Clock,
  Link as LinkIcon,
  FileText,
  Copy,
  Check,
  Briefcase,
  Scale,
  AlertTriangle
} from 'lucide-react';
import type {
  Trip,
  TripExpense,
  ExpenseCategory,
  BookingDetails,
  BookingType,
  FlattenedTripBooking
} from '../types/trip';
import {
  formatCurrency,
  formatBudgetCompact,
  calculateTripExpenseTotals,
  calculateDayExpenses,
  getDefaultPartySplitCount,
  getCurrencySymbol,
  normalizeCurrencyCode,
  getActivityBookings,
  getAllTripBookings,
  normalizeExternalUrl
} from '../types/trip';
import { useAuth } from '../context/AuthContext';
import { ExpenseModal } from './ExpenseModal';
import { BookingModal } from './BookingModal';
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

function bookingTypeToExpenseCategory(type: BookingType): ExpenseCategory {
  switch (type) {
    case 'hotel': return 'stay';
    case 'flight':
    case 'train':
    case 'bus': return 'transit';
    case 'activity': return 'tickets';
    default: return 'misc';
  }
}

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

  // Active sub-tab: Expenses & Split vs Travel Bookings Vault
  const [activeSubTab, setActiveSubTab] = useState<'expenses' | 'bookings'>('expenses');

  // Inline Trip Budget editor
  const [isEditingBudget, setIsEditingBudget] = useState(false);
  const [budgetInput, setBudgetInput] = useState(trip.budget ? String(trip.budget) : '');

  // Expense Modals state
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [expenseToEdit, setExpenseToEdit] = useState<TripExpense | null>(null);
  const [deletingExpenseId, setDeletingExpenseId] = useState<string | null>(null);

  // Booking Modals state
  const [vaultBookingModal, setVaultBookingModal] = useState<{
    dayNumber: number;
    activityId: string;
    activityName: string;
    booking?: BookingDetails | null;
  } | null>(null);
  const [isQuickAddBookingPickerOpen, setIsQuickAddBookingPickerOpen] = useState(false);
  const [quickBookingDay, setQuickBookingDay] = useState<number>(trip.days[0]?.dayNumber || 1);
  const [quickBookingActivityId, setQuickBookingActivityId] = useState<string>('');
  const [deletingBookingTarget, setDeletingBookingTarget] = useState<{
    dayNumber: number;
    activityId: string;
    bookingId: string;
    name: string;
  } | null>(null);
  const [copiedRefId, setCopiedRefId] = useState<string | null>(null);

  // Expenses filters state
  const [selectedDayFilter, setSelectedDayFilter] = useState<'all' | 'misc' | number>('all');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<'all' | ExpenseCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Bookings filters state
  const [bookingTypeFilter, setBookingTypeFilter] = useState<'all' | BookingType>('all');
  const [bookingSearchQuery, setBookingSearchQuery] = useState('');

  // Flattened Bookings across entire trip
  const allBookings = useMemo<FlattenedTripBooking[]>(() => getAllTripBookings(trip), [trip]);

  const filteredBookings = useMemo(() => {
    return allBookings.filter((item) => {
      if (bookingTypeFilter !== 'all' && item.booking.type !== bookingTypeFilter) {
        return false;
      }
      if (bookingSearchQuery.trim()) {
        const q = bookingSearchQuery.toLowerCase();
        const hit =
          (item.booking.providerName || '').toLowerCase().includes(q) ||
          (item.booking.referenceCode || '').toLowerCase().includes(q) ||
          item.activityName.toLowerCase().includes(q) ||
          (item.booking.notes || '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [allBookings, bookingTypeFilter, bookingSearchQuery]);

  const bookingsStats = useMemo(() => {
    let totalCost = 0;
    let hotels = 0;
    let flights = 0;
    let transit = 0;
    let tickets = 0;
    for (const item of allBookings) {
      if (item.booking.cost && item.booking.cost > 0) totalCost += item.booking.cost;
      if (item.booking.type === 'hotel') hotels++;
      else if (item.booking.type === 'flight') flights++;
      else if (item.booking.type === 'train' || item.booking.type === 'bus') transit++;
      else tickets++;
    }
    return { totalCost, hotels, flights, transit, tickets };
  }, [allBookings]);

  // Financial calculations
  const totals = useMemo(() => {
    return calculateTripExpenseTotals(expenses, defaultSplit);
  }, [expenses, defaultSplit]);

  // Group settlement / Who Paid calculation
  const settlementInfo = useMemo(() => {
    const payerMap = new Map<string, number>();
    let namedPayersCount = 0;
    for (const exp of expenses) {
      const payer = (exp.paidBy || '').trim() || 'You';
      if (exp.paidBy && exp.paidBy.trim()) namedPayersCount++;
      payerMap.set(payer, (payerMap.get(payer) || 0) + (exp.amount || 0));
    }

    const payers = Array.from(payerMap.entries())
      .map(([name, paid]) => ({ name, paid }))
      .sort((a, b) => b.paid - a.paid);

    if (payers.length < 2 || totals.total <= 0) {
      return { payers, transfers: [] as { from: string; to: string; amount: number }[], hasNamedPayers: namedPayersCount > 0 };
    }

    const equalShare = totals.total / payers.length;
    const creditors: { name: string; balance: number }[] = [];
    const debtors: { name: string; balance: number }[] = [];

    for (const p of payers) {
      const diff = Math.round(p.paid - equalShare);
      if (diff > 0) creditors.push({ name: p.name, balance: diff });
      else if (diff < 0) debtors.push({ name: p.name, balance: Math.abs(diff) });
    }

    const transfers: { from: string; to: string; amount: number }[] = [];
    let i = 0;
    let j = 0;
    while (i < debtors.length && j < creditors.length) {
      const settle = Math.min(debtors[i].balance, creditors[j].balance);
      if (settle > 0) {
        transfers.push({ from: debtors[i].name, to: creditors[j].name, amount: settle });
      }
      debtors[i].balance -= settle;
      creditors[j].balance -= settle;
      if (debtors[i].balance <= 0) i++;
      if (creditors[j].balance <= 0) j++;
    }

    return { payers, transfers, hasNamedPayers: namedPayersCount > 0 };
  }, [expenses, totals.total]);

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
      if (selectedDayFilter === 'misc') {
        if (exp.dayNumber && exp.dayNumber > 0) return false;
      } else if (typeof selectedDayFilter === 'number') {
        if (exp.dayNumber !== selectedDayFilter) return false;
      }

      if (selectedCategoryFilter !== 'all' && exp.category !== selectedCategoryFilter) {
        return false;
      }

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

  // Save inline trip budget
  const handleSaveBudget = () => {
    const parsed = parseFloat(budgetInput);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      onUpdateTrip({ ...trip, budget: undefined, updatedAt: new Date().toISOString() });
      toast.info('Trip budget cleared.');
    } else {
      onUpdateTrip({ ...trip, budget: Math.round(parsed), updatedAt: new Date().toISOString() });
      toast.success(`Trip budget updated to ${formatMoney(Math.round(parsed))}!`, 'Budget Updated');
    }
    setIsEditingBudget(false);
  };

  // Export Expenses to CSV
  const handleExportCsv = () => {
    if (expenses.length === 0) {
      toast.info('Log at least one expense before exporting CSV.');
      return;
    }
    const escapeCell = (val: string | number | undefined) => {
      const s = String(val ?? '');
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const headers = ['Day', 'Title', 'Category', 'Place / Activity', 'Paid By', 'Split Between', `Total (${currency})`, `Per Person (${currency})`, 'Notes'];
    const rows = expenses.map((exp) => {
      const splits = exp.splitCount > 0 ? exp.splitCount : defaultSplit;
      const perPerson = Math.round((exp.amount || 0) / splits);
      return [
        exp.dayNumber && exp.dayNumber > 0 ? `Day ${exp.dayNumber}` : 'General / Misc',
        exp.title,
        CATEGORY_META[exp.category]?.label || exp.category,
        exp.activityName || '',
        exp.paidBy || 'You',
        splits,
        exp.amount,
        perPerson,
        exp.notes || ''
      ].map(escapeCell).join(',');
    });
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${(trip.destination || 'trip').replace(/[^a-z0-9]/gi, '-').toLowerCase()}-expenses.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.success('Downloaded trip expenses CSV!', 'Exported');
  };

  // Handlers for Save / Edit / Delete Expense
  const handleSaveExpense = (
    expenseData: Omit<TripExpense, 'id' | 'createdAt' | 'updatedAt'>,
    expenseId?: string
  ) => {
    let updatedList: TripExpense[];

    if (expenseId) {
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

  // Handlers for Bookings Vault (Save / Edit / Delete / Quick Log to Expense)
  const handleSaveVaultBooking = (bookingData: BookingDetails, options?: { syncToExpense?: boolean }) => {
    if (!vaultBookingModal) return;
    const { dayNumber, activityId, activityName, booking: existingBooking } = vaultBookingModal;

    let updatedExpenses = [...expenses];
    let linkedExpenseId = bookingData.expenseId || existingBooking?.expenseId;

    if (options?.syncToExpense && bookingData.cost && bookingData.cost > 0) {
      const expTitle = `${bookingData.providerName || bookingData.type.toUpperCase()} (${activityName})`;
      const expCategory = bookingTypeToExpenseCategory(bookingData.type);
      const existingExpIdx = linkedExpenseId ? updatedExpenses.findIndex(e => e.id === linkedExpenseId) : -1;

      if (existingExpIdx >= 0) {
        updatedExpenses[existingExpIdx] = {
          ...updatedExpenses[existingExpIdx],
          title: expTitle,
          amount: bookingData.cost,
          category: expCategory,
          notes: bookingData.referenceCode ? `Ref: ${bookingData.referenceCode}` : updatedExpenses[existingExpIdx].notes,
          updatedAt: new Date().toISOString()
        };
      } else {
        linkedExpenseId = `exp-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
        updatedExpenses = [
          {
            id: linkedExpenseId,
            title: expTitle,
            amount: bookingData.cost,
            category: expCategory,
            splitCount: defaultSplit,
            dayNumber,
            activityId: activityId === '__create_logistics__' ? undefined : activityId,
            activityName,
            notes: bookingData.referenceCode ? `Booking Ref: ${bookingData.referenceCode}` : undefined,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          },
          ...updatedExpenses
        ];
      }
    }

    const finalBooking: BookingDetails = {
      ...bookingData,
      id: bookingData.id || `bk-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      expenseId: linkedExpenseId
    };

    const updatedDays = trip.days.map((d) => {
      if (d.dayNumber !== dayNumber) return d;

      // If creating a standalone logistics stop for a day
      if (activityId === '__create_logistics__') {
        const stopName = finalBooking.providerName || (
          finalBooking.type === 'flight' ? 'Flight & Airport Transfer' :
          finalBooking.type === 'hotel' ? 'Hotel Check-in' :
          finalBooking.type === 'train' ? 'Train / Bus Transit' : 'Booked Experience'
        );
        const newActId = `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const newAct = {
          id: newActId,
          name: stopName,
          locationName: trip.destination,
          category: (finalBooking.type === 'hotel' ? 'stay' : finalBooking.type === 'activity' ? 'sightseeing' : 'transit') as any,
          coordinates: trip.centerCoordinates || [0, 0] as [number, number],
          durationMinutes: 60,
          timeOfDay: 'morning' as const,
          booking: finalBooking,
          bookings: [finalBooking]
        };
        // Patch expense activityId if we just created it
        if (linkedExpenseId) {
          updatedExpenses = updatedExpenses.map(e => e.id === linkedExpenseId ? { ...e, activityId: newActId, activityName: stopName } : e);
        }
        return { ...d, activities: [...d.activities, newAct] };
      }

      return {
        ...d,
        activities: d.activities.map((a) => {
          if (a.id !== activityId) return a;
          const currentBookings = getActivityBookings(a);
          const nextBookings = existingBooking?.id
            ? currentBookings.map(b => b.id === existingBooking.id ? finalBooking : b)
            : [...currentBookings, finalBooking];
          return {
            ...a,
            booking: nextBookings[0] || undefined,
            bookings: nextBookings
          };
        })
      };
    });

    onUpdateTrip({
      ...trip,
      days: updatedDays,
      expenses: updatedExpenses,
      updatedAt: new Date().toISOString()
    });
    toast.success(
      options?.syncToExpense && finalBooking.cost
        ? 'Booking saved and synced to Trip Expenses!'
        : 'Travel booking saved!',
      'Booking Saved'
    );
    setVaultBookingModal(null);
  };

  const handleDeleteVaultBooking = (dayNumber: number, activityId: string, bookingId: string) => {
    const updatedDays = trip.days.map((d) => {
      if (d.dayNumber !== dayNumber) return d;
      return {
        ...d,
        activities: d.activities.map((a) => {
          if (a.id !== activityId) return a;
          const remaining = getActivityBookings(a).filter(b => b.id !== bookingId);
          return {
            ...a,
            booking: remaining[0] || undefined,
            bookings: remaining
          };
        })
      };
    });

    onUpdateTrip({
      ...trip,
      days: updatedDays,
      updatedAt: new Date().toISOString()
    });
    setDeletingBookingTarget(null);
    toast.info('Booking removed from Travel Vault.');
  };

  const handleLogBookingAsExpense = (item: FlattenedTripBooking) => {
    const bk = item.booking;
    if (!bk.cost || bk.cost <= 0) {
      setVaultBookingModal({
        dayNumber: item.dayNumber,
        activityId: item.activityId,
        activityName: item.activityName,
        booking: bk
      });
      toast.info('Enter a booking cost to log it into Trip Expenses.');
      return;
    }

    const expId = `exp-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
    const newExp: TripExpense = {
      id: expId,
      title: `${bk.providerName || bk.type.toUpperCase()} (${item.activityName})`,
      amount: bk.cost,
      category: bookingTypeToExpenseCategory(bk.type),
      splitCount: defaultSplit,
      dayNumber: item.dayNumber,
      activityId: item.activityId,
      activityName: item.activityName,
      notes: bk.referenceCode ? `Booking Ref: ${bk.referenceCode}` : undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const updatedDays = trip.days.map((d) => {
      if (d.dayNumber !== item.dayNumber) return d;
      return {
        ...d,
        activities: d.activities.map((a) => {
          if (a.id !== item.activityId) return a;
          const nextBookings = getActivityBookings(a).map(b => b.id === bk.id ? { ...b, expenseId: expId } : b);
          return { ...a, booking: nextBookings[0] || undefined, bookings: nextBookings };
        })
      };
    });

    onUpdateTrip({
      ...trip,
      days: updatedDays,
      expenses: [newExp, ...expenses],
      updatedAt: new Date().toISOString()
    });
    toast.success(`Logged ${formatMoney(bk.cost)} to Trip Expenses!`, 'Synced to Expenses');
  };

  const handleCopyRef = (bookingKey: string, code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedRefId(bookingKey);
    toast.success(`Copied confirmation code "${code}"!`, 'Copied');
    setTimeout(() => setCopiedRefId(null), 1800);
  };

  const handleStartQuickAddBooking = () => {
    const day = trip.days.find(d => d.dayNumber === quickBookingDay) || trip.days[0];
    if (!day) return;
    const chosenAct = day.activities.find(a => a.id === quickBookingActivityId);
    setIsQuickAddBookingPickerOpen(false);
    setVaultBookingModal({
      dayNumber: day.dayNumber,
      activityId: chosenAct ? chosenAct.id : '__create_logistics__',
      activityName: chosenAct ? chosenAct.name : `Day ${day.dayNumber} Travel Logistics`,
      booking: null
    });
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

  const budgetAmount = trip.budget || 0;
  const budgetUsedPct = budgetAmount > 0 ? Math.min(100, Math.round((totals.total / budgetAmount) * 100)) : 0;
  const budgetRemaining = budgetAmount - totals.total;
  const isOverBudget = budgetAmount > 0 && totals.total > budgetAmount;

  const quickBookingDayObj = trip.days.find(d => d.dayNumber === quickBookingDay) || trip.days[0];

  return (
    <div className="trip-expenses-view" style={{ maxWidth: '1280px', margin: '0 auto', padding: '2rem 1.5rem 4rem' }}>
      {/* Top Action Bar */}
      <div className="no-print status-toggle-banner" style={{ marginBottom: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', flexWrap: 'wrap' }}>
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

        {/* Right Primary Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
          {activeSubTab === 'expenses' ? (
            <>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleExportCsv}
                disabled={expenses.length === 0}
                title="Download expenses spreadsheet as CSV"
              >
                <Download size={15} />
                <span>Export CSV</span>
              </button>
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
            </>
          ) : (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setQuickBookingDay(trip.days[0]?.dayNumber || 1);
                setQuickBookingActivityId(trip.days[0]?.activities[0]?.id || '');
                setIsQuickAddBookingPickerOpen(true);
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
              <span>Add Travel Booking</span>
            </button>
          )}
        </div>
      </div>

      {/* Page Title & Studio Sub-Tab Switcher */}
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1.25rem', marginBottom: '2rem' }}>
        <div>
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
              {activeSubTab === 'expenses' ? <Receipt size={13} /> : <Briefcase size={13} />}
              {activeSubTab === 'expenses' ? 'Trip Expenses Studio' : 'Travel Bookings Vault'}
            </span>
            <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>•</span>
            <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>{trip.destination}</span>
          </div>
          <h1 style={{ fontSize: '2rem', fontWeight: 900, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.03em' }}>
            {activeSubTab === 'expenses' ? 'Trip Expenses & Split Manager' : 'Travel Bookings & Confirmations'}
          </h1>
        </div>

        {/* Sub-view Switcher Pills */}
        <div
          style={{
            display: 'inline-flex',
            background: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-full)',
            padding: '0.3rem',
            gap: '0.3rem'
          }}
        >
          <button
            type="button"
            className={`btn btn-sm ${activeSubTab === 'expenses' ? 'btn-primary' : 'btn-secondary'}`}
            style={{
              borderRadius: 'var(--radius-full)',
              border: 'none',
              background: activeSubTab === 'expenses' ? undefined : 'transparent'
            }}
            onClick={() => setActiveSubTab('expenses')}
          >
            <Receipt size={14} />
            <span>Expenses & Split</span>
            <span style={{ fontSize: '0.72rem', opacity: 0.9, padding: '1px 7px', borderRadius: '999px', background: 'rgba(0,0,0,0.18)' }}>
              {expenses.length}
            </span>
          </button>

          <button
            type="button"
            className={`btn btn-sm ${activeSubTab === 'bookings' ? 'btn-primary' : 'btn-secondary'}`}
            style={{
              borderRadius: 'var(--radius-full)',
              border: 'none',
              background: activeSubTab === 'bookings' ? undefined : 'transparent'
            }}
            onClick={() => setActiveSubTab('bookings')}
          >
            <Briefcase size={14} />
            <span>Bookings Vault</span>
            <span style={{ fontSize: '0.72rem', opacity: 0.9, padding: '1px 7px', borderRadius: '999px', background: 'rgba(0,0,0,0.18)' }}>
              {allBookings.length}
            </span>
          </button>
        </div>
      </div>

      {activeSubTab === 'expenses' ? (
        <>
          {/* Budget vs Actual Progress Banner */}
          <div
            style={{
              background: 'var(--bg-surface)',
              border: `1px solid ${isOverBudget ? 'rgba(244, 63, 94, 0.45)' : 'var(--border-subtle)'}`,
              borderRadius: 'var(--radius-xl)',
              padding: '1.25rem 1.5rem',
              marginBottom: '1.5rem'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', marginBottom: budgetAmount > 0 ? '0.85rem' : 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: isOverBudget ? 'rgba(244, 63, 94, 0.14)' : 'rgba(16, 185, 129, 0.14)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {isOverBudget ? <AlertTriangle size={18} color="#f43f5e" /> : <Wallet size={18} color="var(--accent-emerald)" />}
                </div>
                <div>
                  <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Trip Budget Tracker
                  </div>
                  {budgetAmount > 0 ? (
                    <div style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                      {formatMoney(totals.total)} <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>of {formatMoney(budgetAmount)}</span>{' '}
                      <span style={{ fontSize: '0.85rem', color: isOverBudget ? '#f43f5e' : 'var(--accent-emerald)', marginLeft: '0.35rem' }}>
                        {isOverBudget
                          ? `(${formatMoney(Math.abs(budgetRemaining))} over budget)`
                          : `(${formatMoney(budgetRemaining)} remaining)`}
                      </span>
                    </div>
                  ) : (
                    <div style={{ fontSize: '0.92rem', color: 'var(--text-secondary)' }}>
                      No trip budget set yet — set a target budget to track spending progress.
                    </div>
                  )}
                </div>
              </div>

              {isEditingBudget ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <input
                    type="number"
                    min="0"
                    className="input-field"
                    style={{ width: '140px', padding: '0.45rem 0.75rem', fontSize: '0.9rem' }}
                    placeholder={`e.g. 75000`}
                    value={budgetInput}
                    onChange={(e) => setBudgetInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSaveBudget();
                      if (e.key === 'Escape') setIsEditingBudget(false);
                    }}
                    autoFocus
                  />
                  <button type="button" className="btn btn-sm btn-primary" data-triptrail-action="save_budget" onClick={handleSaveBudget}>
                    <Check size={14} /> Save
                  </button>
                  <button type="button" className="btn btn-sm btn-secondary" onClick={() => setIsEditingBudget(false)}>
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className="btn btn-sm btn-secondary"
                  onClick={() => {
                    setBudgetInput(trip.budget ? String(trip.budget) : '');
                    setIsEditingBudget(true);
                  }}
                >
                  <Edit3 size={13} />
                  <span>{budgetAmount > 0 ? 'Edit Budget' : 'Set Budget'}</span>
                </button>
              )}
            </div>

            {budgetAmount > 0 && (
              <div>
                <div style={{ height: '8px', width: '100%', borderRadius: 'var(--radius-full)', background: 'var(--bg-surface-elevated)', overflow: 'hidden' }}>
                  <div
                    style={{
                      height: '100%',
                      width: `${budgetUsedPct}%`,
                      borderRadius: 'var(--radius-full)',
                      background: isOverBudget
                        ? 'linear-gradient(90deg, #f43f5e, #fb7185)'
                        : budgetUsedPct > 80
                        ? 'linear-gradient(90deg, #f59e0b, #fbbf24)'
                        : 'linear-gradient(90deg, #10b981, #34d399)',
                      transition: 'width 0.4s ease'
                    }}
                  />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.4rem', fontSize: '0.76rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                  <span>{budgetUsedPct}% of budget used</span>
                  <span>~{formatMoney(Math.round(budgetAmount / Math.max(1, trip.daysCount)))} / day target</span>
                </div>
              </div>
            )}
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
                  const dayCalc = calculateDayExpenses(expenses, day.dayNumber, defaultSplit);
                  const daySpend = dayCalc.total;
                  const perPersonDay = dayCalc.perPerson;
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

          {/* Group Settlement / Who Paid Card (Shown whenever 2+ payers are logged) */}
          {settlementInfo.payers.length >= 2 && (
            <div
              style={{
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-xl)',
                padding: '1.5rem 1.6rem',
                marginBottom: '2rem'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Scale size={17} color="var(--accent-emerald)" />
                  <span>Who Paid & Settle Up</span>
                </h3>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                  Equal share among {settlementInfo.payers.length} payers: <strong>{formatMoney(Math.round(totals.total / settlementInfo.payers.length))}</strong> each
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.85rem', marginBottom: settlementInfo.transfers.length > 0 ? '1rem' : 0 }}>
                {settlementInfo.payers.map((p) => {
                  const share = totals.total / settlementInfo.payers.length;
                  const net = Math.round(p.paid - share);
                  return (
                    <div
                      key={p.name}
                      style={{
                        background: 'var(--bg-surface-elevated)',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: 'var(--radius-lg)',
                        padding: '0.85rem 1rem',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 800, fontSize: '0.92rem', color: 'var(--text-primary)' }}>{p.name}</div>
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Paid {formatMoney(p.paid)}</div>
                      </div>
                      <span
                        style={{
                          fontSize: '0.8rem',
                          fontWeight: 800,
                          padding: '0.2rem 0.6rem',
                          borderRadius: 'var(--radius-full)',
                          background: net >= 0 ? 'rgba(16, 185, 129, 0.14)' : 'rgba(244, 63, 94, 0.14)',
                          color: net >= 0 ? 'var(--accent-emerald)' : '#f43f5e'
                        }}
                      >
                        {net > 0 ? `+${formatMoney(net)}` : net < 0 ? `-${formatMoney(Math.abs(net))}` : 'Settled'}
                      </span>
                    </div>
                  );
                })}
              </div>

              {settlementInfo.transfers.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', paddingTop: '0.85rem', borderTop: '1px solid var(--border-subtle)' }}>
                  {settlementInfo.transfers.map((tr, idx) => (
                    <span
                      key={idx}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.4rem',
                        padding: '0.4rem 0.85rem',
                        borderRadius: 'var(--radius-full)',
                        background: 'rgba(255, 107, 74, 0.12)',
                        border: '1px solid rgba(255, 107, 74, 0.3)',
                        fontSize: '0.82rem',
                        fontWeight: 700,
                        color: 'var(--text-primary)'
                      }}
                    >
                      <span>💸</span>
                      <span><strong>{tr.from}</strong> owes <strong>{tr.to}</strong> {formatMoney(tr.amount)}</span>
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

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
        </>
      ) : (
        /* ================================================================
           TRAVEL BOOKINGS VAULT TAB
           ================================================================ */
        <div>
          {/* Bookings Summary Cards */}
          <div className="expenses-overview-grid" style={{ marginBottom: '2rem' }}>
            <div className="expense-metric-card">
              <div className="expense-metric-header">
                <span className="expense-metric-label">Total Reservations</span>
                <div className="expense-metric-icon-box" style={{ background: 'rgba(255, 107, 74, 0.12)' }}><Briefcase size={18} color="var(--accent-sunset)" /></div>
              </div>
              <div className="expense-metric-value">{allBookings.length}</div>
              <div className="expense-metric-subtext">Flights, stays, transit & tickets</div>
            </div>
            <div className="expense-metric-card">
              <div className="expense-metric-header">
                <span className="expense-metric-label">Hotels & Stays</span>
                <div className="expense-metric-icon-box" style={{ background: 'rgba(236, 72, 153, 0.12)' }}><Hotel size={18} color="#ec4899" /></div>
              </div>
              <div className="expense-metric-value" style={{ color: '#ec4899' }}>{bookingsStats.hotels}</div>
              <div className="expense-metric-subtext">Check-in & accommodation vouchers</div>
            </div>
            <div className="expense-metric-card">
              <div className="expense-metric-header">
                <span className="expense-metric-label">Flights & Transit</span>
                <div className="expense-metric-icon-box" style={{ background: 'rgba(56, 189, 248, 0.12)' }}><Plane size={18} color="var(--accent-azure)" /></div>
              </div>
              <div className="expense-metric-value" style={{ color: 'var(--accent-azure)' }}>{bookingsStats.flights + bookingsStats.transit}</div>
              <div className="expense-metric-subtext">{bookingsStats.flights} flights • {bookingsStats.transit} trains/buses</div>
            </div>
            <div className="expense-metric-card">
              <div className="expense-metric-header">
                <span className="expense-metric-label">Tracked Booking Cost</span>
                <div className="expense-metric-icon-box" style={{ background: 'rgba(16, 185, 129, 0.12)' }}><Wallet size={18} color="var(--accent-emerald)" /></div>
              </div>
              <div className="expense-metric-value" style={{ color: 'var(--accent-emerald)' }}>{formatMoney(bookingsStats.totalCost)}</div>
              <div className="expense-metric-subtext">Across bookings with recorded price</div>
            </div>
          </div>

          {/* Bookings Filter & Search Bar */}
          <div className="expenses-ledger-section">
            <div className="expenses-ledger-header">
              <div>
                <h3 className="expenses-ledger-title">All Trip Bookings & Confirmations</h3>
                <p className="expenses-ledger-subtitle">Showing {filteredBookings.length} of {allBookings.length} bookings across {trip.daysCount} days</p>
              </div>
              <div className="expenses-filter-controls" style={{ flexWrap: 'wrap' }}>
                <div className="input-wrapper expenses-search-box">
                  <Search className="input-icon" size={16} />
                  <input
                    type="text"
                    className="input-field"
                    placeholder="Search provider, PNR, stop..."
                    value={bookingSearchQuery}
                    onChange={(e) => setBookingSearchQuery(e.target.value)}
                  />
                </div>
                <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                  {([
                    { id: 'all', label: 'All' },
                    { id: 'hotel', label: '🏨 Stays' },
                    { id: 'flight', label: '✈️ Flights' },
                    { id: 'train', label: '🚆 Transit' },
                    { id: 'activity', label: '🎟️ Tickets' }
                  ] as const).map((chip) => (
                    <button
                      key={chip.id}
                      type="button"
                      className={`btn btn-sm ${bookingTypeFilter === chip.id ? 'btn-primary' : 'btn-secondary'}`}
                      style={{ borderRadius: 'var(--radius-full)', padding: '0.35rem 0.75rem', fontSize: '0.78rem' }}
                      onClick={() => setBookingTypeFilter(chip.id as any)}
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {filteredBookings.length === 0 ? (
              <div className="expenses-empty-state">
                <div className="expenses-empty-icon-wrap">
                  <Briefcase size={28} color="var(--accent-sunset)" />
                </div>
                <h4 className="expenses-empty-title">
                  {allBookings.length === 0 ? 'No Travel Bookings Saved Yet' : 'No Matching Bookings Found'}
                </h4>
                <p className="expenses-empty-desc">
                  {allBookings.length === 0
                    ? 'Keep all your flight PNRs, hotel confirmations, train tickets, check-in timings, and PDF vouchers organized in one travel wallet.'
                    : 'Try clearing your search or category filter.'}
                </p>
                {allBookings.length === 0 ? (
                  <button
                    type="button"
                    className="btn btn-primary expenses-empty-btn"
                    onClick={() => {
                      setQuickBookingDay(trip.days[0]?.dayNumber || 1);
                      setQuickBookingActivityId(trip.days[0]?.activities[0]?.id || '');
                      setIsQuickAddBookingPickerOpen(true);
                    }}
                  >
                    <Plus size={16} />
                    <span>Add Your First Booking</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn-secondary expenses-empty-btn"
                    onClick={() => {
                      setBookingSearchQuery('');
                      setBookingTypeFilter('all');
                    }}
                  >
                    <span>Reset Filters</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="expenses-cards-list">
                {filteredBookings.map((item, idx) => {
                  const bk = item.booking;
                  const bKey = `${item.activityId}_${bk.id || idx}`;
                  const isSynced = Boolean(bk.expenseId && expenses.some(e => e.id === bk.expenseId));
                  const safeUrl = normalizeExternalUrl(bk.bookingUrl);
                  return (
                    <div key={bKey} className="expense-ledger-item" style={{ alignItems: 'flex-start' }}>
                      <div className="expense-item-main">
                        <div
                          className="expense-item-cat-icon"
                          style={{
                            background: bk.type === 'hotel' ? 'rgba(236, 72, 153, 0.14)' : bk.type === 'flight' ? 'rgba(56, 189, 248, 0.14)' : bk.type === 'train' ? 'rgba(139, 92, 246, 0.14)' : 'rgba(16, 185, 129, 0.14)',
                            color: bk.type === 'hotel' ? '#ec4899' : bk.type === 'flight' ? '#38bdf8' : bk.type === 'train' ? '#a78bfa' : '#10b981'
                          }}
                        >
                          {bk.type === 'hotel' && <Hotel size={18} />}
                          {bk.type === 'flight' && <Plane size={18} />}
                          {(bk.type === 'train' || bk.type === 'bus') && <Train size={18} />}
                          {(bk.type === 'activity' || bk.type === 'custom') && <Ticket size={18} />}
                        </div>
                        <div className="expense-item-content">
                          <div className="expense-item-title-row">
                            <h4 className="expense-item-title">{bk.providerName || `${bk.type.toUpperCase()} Reservation`}</h4>
                            <span className="expense-item-cat-tag" style={{ background: 'rgba(255, 107, 74, 0.12)', color: 'var(--accent-sunset-light)', textTransform: 'capitalize' }}>
                              {bk.type}
                            </span>
                            {bk.cost && bk.cost > 0 && (
                              <span className="expense-item-cat-tag" style={{ background: 'rgba(16, 185, 129, 0.14)', color: 'var(--accent-emerald)' }}>
                                {formatMoney(bk.cost)}
                              </span>
                            )}
                          </div>

                          <div className="expense-item-meta-tags">
                            <span className="expense-tag-pill day"><Calendar size={11} /> Day {item.dayNumber}</span>
                            <span className="expense-tag-pill place"><MapPin size={11} color="var(--accent-sunset)" /> {item.activityName}</span>

                            {bk.checkInTime && (
                              <span className="expense-tag-pill">
                                <Clock size={11} /> {bk.checkInTime}{bk.checkOutTime ? ` – ${bk.checkOutTime}` : ''}
                              </span>
                            )}
                            {bk.timing && !bk.checkInTime && (
                              <span className="expense-tag-pill">
                                <Clock size={11} /> {bk.timing}
                              </span>
                            )}
                            {bk.referenceCode && (
                              <button
                                type="button"
                                className="expense-tag-pill"
                                style={{ cursor: 'pointer', border: '1px solid var(--border-medium)', background: 'var(--bg-surface-elevated)' }}
                                onClick={() => handleCopyRef(bKey, bk.referenceCode!)}
                                title="Click to copy confirmation / PNR code"
                              >
                                {copiedRefId === bKey ? <Check size={11} color="#10b981" /> : <Copy size={11} />}
                                <span>Ref: <strong>{bk.referenceCode}</strong></span>
                              </button>
                            )}
                            {safeUrl && (
                              <a
                                href={safeUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="booking-link-pill"
                                title={`Open ${safeUrl}`}
                              >
                                <LinkIcon size={11} />
                                <span>Open Link ↗</span>
                              </a>
                            )}
                            {bk.attachmentName && (
                              bk.attachmentData ? (
                                <a
                                  href={bk.attachmentData}
                                  download={bk.attachmentName}
                                  className="booking-attach-pill"
                                  title={`Download ${bk.attachmentName}`}
                                >
                                  <FileText size={11} />
                                  <span>{bk.attachmentName} 📥</span>
                                </a>
                              ) : (
                                <span className="booking-attach-pill">
                                  <FileText size={11} />
                                  <span>{bk.attachmentName}</span>
                                </span>
                              )
                            )}
                            {bk.notes && <span className="expense-tag-pill notes">"{bk.notes}"</span>}
                          </div>
                        </div>
                      </div>

                      <div className="expense-item-right" style={{ gap: '0.5rem' }}>
                        {!isSynced && (
                          <button
                            type="button"
                            className="btn btn-sm btn-secondary"
                            style={{ fontSize: '0.75rem', padding: '0.3rem 0.65rem' }}
                            onClick={() => handleLogBookingAsExpense(item)}
                            title={bk.cost ? `Log ${formatMoney(bk.cost)} into Trip Expenses` : 'Set booking cost & log to Trip Expenses'}
                          >
                            <Receipt size={12} />
                            <span>{bk.cost ? 'Log Expense' : 'Add Cost'}</span>
                          </button>
                        )}
                        {isSynced && (
                          <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--accent-emerald)', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                            <CheckCircle2 size={13} /> In Expenses
                          </span>
                        )}
                        <div className="expense-item-actions">
                          <button
                            type="button"
                            className="expense-action-btn edit"
                            onClick={() => setVaultBookingModal({
                              dayNumber: item.dayNumber,
                              activityId: item.activityId,
                              activityName: item.activityName,
                              booking: bk
                            })}
                            title="Edit Booking"
                          >
                            <Edit3 size={15} />
                          </button>
                          <button
                            type="button"
                            className="expense-action-btn delete"
                            onClick={() => setDeletingBookingTarget({
                              dayNumber: item.dayNumber,
                              activityId: item.activityId,
                              bookingId: bk.id || '',
                              name: bk.providerName || bk.type.toUpperCase()
                            })}
                            title="Delete Booking"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Quick Add Booking Destination Picker Modal */}
      {isQuickAddBookingPickerOpen && (
        <div className="modal-backdrop" onClick={() => setIsQuickAddBookingPickerOpen(false)}>
          <div className="modal-content" style={{ maxWidth: '460px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h3 style={{ fontSize: '1.15rem', margin: 0 }}>Attach Booking to Day</h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: '4px 0 0' }}>
                  Choose which day & stop this flight, stay, or ticket belongs to.
                </p>
              </div>
            </div>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">Trip Day</label>
                <CustomDropdown<number>
                  options={trip.days.map(d => ({
                    value: d.dayNumber,
                    label: `Day ${d.dayNumber}: ${d.title}`
                  }))}
                  value={quickBookingDay}
                  onChange={(val) => {
                    setQuickBookingDay(val);
                    const nextDay = trip.days.find(d => d.dayNumber === val);
                    setQuickBookingActivityId(nextDay?.activities[0]?.id || '');
                  }}
                  minWidth="100%"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Attach to Place / Stop</label>
                <CustomDropdown<string>
                  options={[
                    { value: '', label: '✨ Create new Logistics Stop on this day' },
                    ...(quickBookingDayObj?.activities || []).map(a => ({
                      value: a.id,
                      label: a.name
                    }))
                  ]}
                  value={quickBookingActivityId}
                  onChange={(val) => setQuickBookingActivityId(val)}
                  minWidth="100%"
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsQuickAddBookingPickerOpen(false)}>
                  Cancel
                </button>
                <button type="button" className="btn btn-primary" onClick={handleStartQuickAddBooking}>
                  Continue to Booking Details
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Vault Booking Modal (Add / Edit) */}
      {vaultBookingModal && (
        <BookingModal
          isOpen={!!vaultBookingModal}
          activityName={vaultBookingModal.activityName}
          existingBooking={vaultBookingModal.booking}
          onSaveBooking={handleSaveVaultBooking}
          onRemoveBooking={vaultBookingModal.booking?.id ? () => {
            handleDeleteVaultBooking(vaultBookingModal.dayNumber, vaultBookingModal.activityId, vaultBookingModal.booking!.id!);
          } : undefined}
          onClose={() => setVaultBookingModal(null)}
        />
      )}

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

      {/* Delete Expense Confirmation Modal */}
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

      {/* Delete Booking Confirmation Modal */}
      {deletingBookingTarget && (
        <ConfirmModal
          isOpen={!!deletingBookingTarget}
          title="Remove Travel Booking"
          message={
            <>
              Are you sure you want to remove <strong>"{deletingBookingTarget.name}"</strong> from your Travel Bookings Vault?
            </>
          }
          confirmText="Remove Booking"
          variant="danger"
          onConfirm={() => handleDeleteVaultBooking(
            deletingBookingTarget.dayNumber,
            deletingBookingTarget.activityId,
            deletingBookingTarget.bookingId
          )}
          onClose={() => setDeletingBookingTarget(null)}
        />
      )}
    </div>
  );
};
