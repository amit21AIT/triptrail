import type { Trip } from '../types/trip';

const escapeText = (value: string) => value.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,');

/** All-day events intentionally avoid guessing local activity times or time zones. */
export function createTripCalendar(trip: Trip): string {
  if (!trip.startDate) throw new Error('Set trip dates before exporting a calendar.');
  const start = new Date(`${trip.startDate.slice(0, 10)}T00:00:00Z`);
  if (!Number.isFinite(start.getTime())) throw new Error('The trip start date is invalid.');
  const dateAt = (offset: number) => new Date(start.getTime() + offset * 86400000).toISOString().slice(0, 10).replace(/-/g, '');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//TripTrail//Trip itinerary//EN', 'CALSCALE:GREGORIAN'];
  for (const day of trip.days) {
    const description = day.activities.map(activity => `${activity.timeOfDay}: ${activity.name}${activity.locationName ? ` (${activity.locationName})` : ''}`).join('\n') || 'A free day to explore.';
    lines.push('BEGIN:VEVENT', `UID:${encodeURIComponent(trip.id)}-day-${day.dayNumber}@triptrail`,
      `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')}`,
      `DTSTART;VALUE=DATE:${dateAt(day.dayNumber - 1)}`, `DTEND;VALUE=DATE:${dateAt(day.dayNumber)}`,
      `SUMMARY:${escapeText(`${trip.destination} · Day ${day.dayNumber}: ${day.title}`)}`,
      `DESCRIPTION:${escapeText(description)}`, `LOCATION:${escapeText(trip.destination)}`, 'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  // Fold at UTF-8 byte boundaries to satisfy iCalendar's 75-octet line limit.
  return lines.map(line => {
    let result = ''; let length = 0;
    for (const character of line) {
      const bytes = new TextEncoder().encode(character).length;
      if (length + bytes > 75) { result += '\r\n '; length = 1; }
      result += character; length += bytes;
    }
    return result;
  }).join('\r\n') + '\r\n';
}

export function downloadTripCalendar(trip: Trip) {
  const url = URL.createObjectURL(new Blob([createTripCalendar(trip)], { type: 'text/calendar;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `${trip.destination.replace(/[^a-z0-9]/gi, '-').toLowerCase() || 'trip'}-itinerary.ics`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
