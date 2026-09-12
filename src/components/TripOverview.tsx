import { useState } from 'react';
import { ArrowRight, CalendarDays, ChevronDown, ClipboardCheck, Ticket, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatCurrency, formatDateRange, getActivityBookings, type Trip } from '../types/trip';
import '../styles/trip-overview.css';
import { downloadTripCalendar } from '../services/calendarExport';

export function TripOverview({ trip, currency, onSelectDay, onUpdateTrip }: {
  trip: Trip; currency: string; onSelectDay: (day: number) => void; onUpdateTrip: (trip: Trip) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [tab, setTab] = useState<'review' | 'bookings'>('review');
  const planned = trip.days.filter(day => day.activities.length > 0).length;
  const spent = (trip.expenses || []).reduce((sum, expense) => sum + expense.amount, 0);
  const bookings = trip.days.flatMap(day => day.activities.flatMap(activity =>
    getActivityBookings(activity).map((booking, index) => ({ booking, activity, day, index }))));
  const busyDays = trip.days.filter(day => day.activities
    .filter(activity => activity.category !== 'stay')
    .reduce((sum, activity) => sum + Math.max(0, activity.durationMinutes || 0), 0) > 480);
  const emptyDays = trip.days.filter(day => day.activities.length === 0);
  const totalDays = Math.max(trip.daysCount, trip.days.length);
  const missingDays = Array.from({ length: Math.min(totalDays, 100) }, (_, i) => i + 1).filter(number => !trip.days.some(day => day.dayNumber === number));
  const issues = emptyDays.length + busyDays.length + (missingDays.length ? 1 : 0) + (!trip.startDate ? 1 : 0) + (trip.budget && spent > trip.budget ? 1 : 0);

  return <section className="trip-overview" aria-label="Trip overview">
    <div className="trip-overview-top">
      <div><span className="trip-overview-eyebrow">YOUR TRIP AT A GLANCE</span>
        <p>{formatDateRange(trip.startDate, trip.endDate) || 'Dates to be decided'} · {trip.destination}</p></div>
      <button className="btn btn-sm btn-secondary" aria-expanded={expanded} aria-controls="trip-overview-details" onClick={() => setExpanded(!expanded)}>
        {expanded ? 'Close overview' : 'Review trip'} <ChevronDown size={14} style={{ transform: expanded ? 'rotate(180deg)' : undefined }} />
      </button>
    </div>
    <div className="trip-overview-metrics">
      <div><CalendarDays size={17} /><span><strong>{planned} / {totalDays}</strong><small>days with plans</small></span></div>
      <button onClick={() => { setExpanded(true); setTab('bookings'); }}><Ticket size={17} /><span><strong>{bookings.length}</strong><small>saved bookings</small></span></button>
      <Link to={`/expenses/${trip.id}`}><Wallet size={17} /><span><strong>{formatCurrency(spent, currency)}</strong><small>{trip.budget ? `of ${formatCurrency(trip.budget, currency)} budget` : 'expenses recorded'}</small></span></Link>
      <button onClick={() => { setExpanded(true); setTab('review'); }}><ClipboardCheck size={17} /><span><strong>{issues || 'All clear'}</strong><small>{issues ? 'planning prompts' : 'planning checks'}</small></span></button>
    </div>
    {expanded && <div id="trip-overview-details" className="trip-overview-details">
      <div className="trip-overview-tabs" aria-label="Overview sections">
        <button aria-pressed={tab === 'review'} onClick={() => setTab('review')}>Planning review</button>
        <button aria-pressed={tab === 'bookings'} onClick={() => setTab('bookings')}>Booking organizer ({bookings.length})</button>
      </div>
      {tab === 'review' ? <div>
        <p className="trip-overview-hint">A quick check of your saved plan. Leave room for meals, travel time, and spontaneous discoveries.</p>
        {!trip.startDate && <p className="trip-overview-row">Dates are still open. Confirm them before making reservations.</p>}
        {!!missingDays.length && <button className="trip-overview-row" onClick={() => onUpdateTrip({ ...trip, days: [...trip.days, ...missingDays.map(dayNumber => ({ dayNumber, title: `Explore ${trip.destination}`, activities: [] }))].sort((a, b) => a.dayNumber - b.dayNumber) })}><span><strong>Add {missingDays.length} missing {missingDays.length === 1 ? 'day' : 'days'}</strong><small>Your trip length includes days that are not in the planner yet. Create empty days to fill in.</small></span><ArrowRight size={16} /></button>}
        {emptyDays.map(day => <button className="trip-overview-row" key={day.dayNumber} onClick={() => onSelectDay(day.dayNumber)}><span><strong>Day {day.dayNumber}: room to explore</strong><small>Add a first stop, or keep this day intentionally free.</small></span><ArrowRight size={16} /></button>)}
        {busyDays.map(day => <button className="trip-overview-row" key={day.dayNumber} onClick={() => onSelectDay(day.dayNumber)}><span><strong>Day {day.dayNumber}: check the pace</strong><small>Over 8 hours of activities, before travel and breaks.</small></span><ArrowRight size={16} /></button>)}
        {!!trip.budget && spent > trip.budget && <Link className="trip-overview-row" to={`/expenses/${trip.id}`}><span><strong>{formatCurrency(spent - trip.budget, currency)} above your budget</strong><small>Review recorded expenses and upcoming costs.</small></span><ArrowRight size={16} /></Link>}
        {!issues && <p className="trip-overview-row">Your days have plans and no pace or budget flags. Double-check opening hours and reservations before departure.</p>}
        <div className="trip-overview-links"><Link to={`/itinerary/${trip.id}`}>Open travel itinerary <ArrowRight size={14} /></Link><Link to={`/expenses/${trip.id}`}>Manage expenses <ArrowRight size={14} /></Link></div>
        {trip.startDate && <div style={{ marginTop: 16 }}><button className="btn btn-sm btn-secondary" onClick={() => downloadTripCalendar(trip)}><CalendarDays size={14} /> Export to calendar</button><p className="trip-overview-hint">Download all-day plans for Apple, Google, or Outlook Calendar. This is a snapshot; export again after changing your itinerary.</p></div>}
      </div> : <div>
        <p className="trip-overview-hint">All reservations saved to your activities, together. Select one to open its day and edit the booking.</p>
        {!bookings.length && <p className="trip-overview-row">No bookings yet. Add a place to your day, then use its booking action to save accommodation, transport, or tickets.</p>}
        {bookings.map(({ booking, activity, day, index }) => <button key={`${day.dayNumber}-${activity.id}-${index}`} className="trip-overview-row" onClick={() => onSelectDay(day.dayNumber)}><span><strong>{booking.providerName || activity.name}</strong><small>Day {day.dayNumber} · {booking.type} · {booking.referenceCode || 'No reference saved'}{booking.timing ? ` · ${booking.timing}` : ''}</small></span><ArrowRight size={16} /></button>)}
      </div>}
    </div>}
  </section>;
}
