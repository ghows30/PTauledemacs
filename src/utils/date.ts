export const UNICAL_TIMEZONE = 'Europe/Rome';

const dateKeyFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: UNICAL_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const timePartsFormatter = new Intl.DateTimeFormat('it-IT', {
  timeZone: UNICAL_TIMEZONE,
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

const fullDateItalianFormatter = new Intl.DateTimeFormat('it-IT', {
  timeZone: UNICAL_TIMEZONE,
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

const shortDateItalianFormatter = new Intl.DateTimeFormat('it-IT', {
  timeZone: UNICAL_TIMEZONE,
  weekday: 'short',
  day: 'numeric',
  month: 'short',
});

export function getRomeDateKey(date: Date = new Date()): string {
  return dateKeyFormatter.format(date); // YYYY-MM-DD
}

export function getRomeTimeString(date: Date): string {
  return timePartsFormatter.format(date); // HH:mm
}

export function getRomeMinutesOfDay(date: Date = new Date()): number {
  const parts = timePartsFormatter.formatToParts(date);
  const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? 0);
  const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? 0);
  return (hour === 24 ? 0 : hour) * 60 + minute;
}

export function formatMinutesToHHMM(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(totalMinutes)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function addDaysToDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const utcDate = new Date(Date.UTC(y, m - 1, d + deltaDays, 12, 0, 0));
  return getRomeDateKey(utcDate);
}

export function formatDateKeyItalian(dateKey: string, short = false): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const safeNoonUtc = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  const raw = short
    ? shortDateItalianFormatter.format(safeNoonUtc)
    : fullDateItalianFormatter.format(safeNoonUtc);
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

/**
 * Returns a padded UTC ISO range covering the entire Rome day (handles CET +1 and CEST +2 safely).
 * Events returned by Cineca are then strictly filtered by their Europe/Rome dateKey.
 */
export function getApiQueryRangeForDateKey(dateKey: string): { dataInizio: string; dataFine: string } {
  const [y, m, d] = dateKey.split('-').map(Number);
  const start = new Date(Date.UTC(y, m - 1, d - 1, 20, 0, 0, 0));
  const end = new Date(Date.UTC(y, m - 1, d + 1, 4, 0, 0, 0));
  return {
    dataInizio: start.toISOString(),
    dataFine: end.toISOString(),
  };
}

export function formatRelativeMinutes(diffMinutes: number): string {
  const abs = Math.abs(Math.round(diffMinutes));
  if (abs === 0) return 'adesso';
  if (abs < 60) {
    return diffMinutes > 0 ? `tra ${abs} min` : `${abs} min fa`;
  }
  const hours = Math.floor(abs / 60);
  const mins = abs % 60;
  const duration = mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  return diffMinutes > 0 ? `tra ${duration}` : `${duration} fa`;
}

export function formatDurationMinutes(minutes: number): string {
  const rounded = Math.max(0, Math.round(minutes));
  const h = Math.floor(rounded / 60);
  const m = rounded % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}
