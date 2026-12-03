import type { LessonEvent, LocalEntry, Room } from '../types';

export const WEEKDAY_OPTIONS = [
  { value: 1, short: 'Lun', label: 'Lunedì' },
  { value: 2, short: 'Mar', label: 'Martedì' },
  { value: 3, short: 'Mer', label: 'Mercoledì' },
  { value: 4, short: 'Gio', label: 'Giovedì' },
  { value: 5, short: 'Ven', label: 'Venerdì' },
  { value: 6, short: 'Sab', label: 'Sabato' },
] as const;

export function getWeekdayFromDateKey(dateKey: string): number {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12, 0, 0)).getUTCDay(); // 0=Sun..6=Sat
}

export function parseHHMMToMinutes(timeStr: string): number {
  const [hStr, mStr] = timeStr.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return Math.max(0, Math.min(23 * 60 + 59, h * 60 + m));
}

export function getCustomRoomId(name: string, building: string): string {
  const slug = `${building}_${name}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
  return `custom_room_${slug || 'extra'}`;
}

export function entryAppliesToDate(entry: LocalEntry, dateKey: string): boolean {
  if (entry.kind === 'date') {
    return entry.dateKey === dateKey;
  }
  const weekday = getWeekdayFromDateKey(dateKey);
  return Array.isArray(entry.weekdays) && entry.weekdays.includes(weekday);
}

export function formatWeekdaysShort(weekdays?: number[]): string {
  if (!weekdays || weekdays.length === 0) return '';
  const sorted = [...new Set(weekdays)].sort((a, b) => a - b);
  if (sorted.length === 5 && sorted.every((d, i) => d === i + 1)) {
    return 'Lun–Ven';
  }
  if (sorted.length === 6 && sorted.every((d, i) => d === i + 1)) {
    return 'Lun–Sab';
  }
  return sorted
    .map((d) => WEEKDAY_OPTIONS.find((w) => w.value === d)?.short ?? '')
    .filter(Boolean)
    .join(', ');
}

export function mergeScheduleWithLocalEntries(
  baseRooms: Room[],
  baseEvents: LessonEvent[],
  localEntries: LocalEntry[],
  dateKey: string
): { rooms: Room[]; events: LessonEvent[]; activeLocalRoomIds: Set<string> } {
  const roomMap = new Map<string, Room>();
  for (const r of baseRooms) {
    roomMap.set(r.id, r);
  }

  const mergedEvents: LessonEvent[] = [...baseEvents];
  const activeLocalRoomIds = new Set<string>();

  for (const entry of localEntries) {
    // Even if a custom room belongs to a fixed recurring entry on another day, keep it visible only if active today OR fixed
    const applies = entryAppliesToDate(entry, dateKey);

    let room: Room | undefined;
    if (entry.roomId && roomMap.has(entry.roomId)) {
      room = roomMap.get(entry.roomId);
    } else if (!entry.roomId && entry.customRoomName) {
      const customId = getCustomRoomId(entry.customRoomName, entry.building);
      room = roomMap.get(customId);
      if (!room && (applies || entry.kind === 'fixed')) {
        const cleanName = entry.customRoomName.trim();
        room = {
          id: customId,
          code: 'LOCALE',
          name: cleanName,
          shortName: cleanName.length > 22 ? cleanName.slice(0, 20).trimEnd() + '…' : cleanName,
          category: entry.category,
          calendarId: 'local',
          buildingCode: 'LOCAL',
          building: entry.building.trim() || 'Altro edificio',
          capacity: null,
          note:
            entry.kind === 'fixed'
              ? `Aula fissa aggiunta in locale (${formatWeekdaysShort(entry.weekdays)})`
              : 'Aula aggiunta in locale nel calendario',
          isCustom: true,
        };
        roomMap.set(customId, room);
      }
    }

    if (!applies || !room) continue;

    if (entry.kind === 'fixed') {
      activeLocalRoomIds.add(room.id);
    }

    const startMinutes = parseHHMMToMinutes(entry.startTime);
    const endMinutes = Math.max(startMinutes + 15, parseHHMMToMinutes(entry.endTime));

    mergedEvents.push({
      id: `local_ev_${entry.id}_${dateKey}`,
      title: entry.title.trim() || (entry.kind === 'fixed' ? 'Apertura fissa' : 'Apertura extra'),
      rawTitle: entry.title.trim(),
      startIso: `${dateKey}T${entry.startTime}:00`,
      endIso: `${dateKey}T${entry.endTime}:00`,
      dateKey,
      startTime: entry.startTime,
      endTime: entry.endTime,
      startMinutes,
      endMinutes,
      roomId: room.id,
      roomName: room.name,
      roomShortName: room.shortName,
      roomCategory: room.category,
      building: room.building,
      teachers: entry.teacher?.trim() ? [entry.teacher.trim()] : [],
      courses: [],
      activityType: entry.kind === 'fixed' ? 'Fissa locale' : 'Extra locale',
      activityCode: entry.kind === 'fixed' ? 'FIX' : 'LOC',
      status: 'P',
      isCancelled: false,
      isUnavailable: false,
      note: null,
      calendarId: 'local',
      localEntryId: entry.id,
      localKind: entry.kind,
    });
  }

  const rooms = [...roomMap.values()].sort((a, b) => {
    if (a.category !== b.category) return a.category === 'aula' ? -1 : 1;
    return a.name.localeCompare(b.name, 'it', { numeric: true, sensitivity: 'base' });
  });

  const events = mergedEvents.sort((a, b) => {
    if (a.startMinutes !== b.startMinutes) return a.startMinutes - b.startMinutes;
    if (a.endMinutes !== b.endMinutes) return a.endMinutes - b.endMinutes;
    return a.roomName.localeCompare(b.roomName, 'it', { numeric: true });
  });

  return { rooms, events, activeLocalRoomIds };
}
