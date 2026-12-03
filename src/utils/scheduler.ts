import type {
  LessonEvent,
  LiveRoomStatus,
  Room,
  RoomDaySummary,
} from '../types';
import { formatDateKeyItalian, formatMinutesToHHMM } from './date';

export function computeRoomDaySummaries(
  rooms: Room[],
  events: LessonEvent[],
  isToday: boolean,
  nowMinutes: number
): RoomDaySummary[] {
  const eventsByRoom = new Map<string, LessonEvent[]>();
  for (const ev of events) {
    const list = eventsByRoom.get(ev.roomId) ?? [];
    list.push(ev);
    eventsByRoom.set(ev.roomId, list);
  }

  return rooms.map((room) => {
    const roomEvents = (eventsByRoom.get(room.id) ?? []).sort((a, b) => {
      if (a.startMinutes !== b.startMinutes) return a.startMinutes - b.startMinutes;
      return a.endMinutes - b.endMinutes;
    });

    const activeEvents = roomEvents.filter((e) => !e.isCancelled && !e.isUnavailable);
    const cancelledCount = roomEvents.filter((e) => e.isCancelled).length;

    if (activeEvents.length === 0) {
      return {
        room,
        events: roomEvents,
        activeEvents,
        cancelledCount,
        firstOpenTime: null,
        lastCloseTime: null,
        firstOpenMinutes: null,
        lastCloseMinutes: null,
        liveStatus: 'free',
        currentEvent: null,
        nextEvent: null,
        minutesToNextChange: null,
        progressPercent: 0,
      };
    }

    const firstOpenMinutes = activeEvents[0].startMinutes;
    const lastCloseMinutes = Math.max(...activeEvents.map((e) => e.endMinutes));
    const firstOpenTime = formatMinutesToHHMM(firstOpenMinutes);
    const lastCloseTime = formatMinutesToHHMM(lastCloseMinutes);

    let liveStatus: LiveRoomStatus = 'upcoming';
    let currentEvent: LessonEvent | null = null;
    let nextEvent: LessonEvent | null = null;
    let minutesToNextChange: number | null = null;
    let progressPercent = 0;

    if (isToday) {
      currentEvent =
        activeEvents.find((e) => nowMinutes >= e.startMinutes && nowMinutes < e.endMinutes) ?? null;
      nextEvent = activeEvents.find((e) => e.startMinutes > nowMinutes) ?? null;

      if (currentEvent) {
        const remaining = currentEvent.endMinutes - nowMinutes;
        const total = Math.max(1, currentEvent.endMinutes - currentEvent.startMinutes);
        progressPercent = Math.min(
          100,
          Math.max(0, Math.round(((nowMinutes - currentEvent.startMinutes) / total) * 100))
        );
        minutesToNextChange = remaining;
        const hasImmediateNext = nextEvent && nextEvent.startMinutes - currentEvent.endMinutes <= 15;
        liveStatus = !hasImmediateNext && remaining <= 20 ? 'closing-soon' : 'in-class';
      } else if (nextEvent) {
        const minsUntil = nextEvent.startMinutes - nowMinutes;
        minutesToNextChange = minsUntil;
        if (minsUntil <= 30) {
          liveStatus = 'opening-soon';
        } else if (nowMinutes > firstOpenMinutes) {
          liveStatus = 'break';
        } else {
          liveStatus = 'upcoming';
        }
      } else {
        liveStatus = 'finished';
        minutesToNextChange = nowMinutes - lastCloseMinutes;
      }
    } else {
      nextEvent = activeEvents[0];
      liveStatus = 'upcoming';
    }

    return {
      room,
      events: roomEvents,
      activeEvents,
      cancelledCount,
      firstOpenTime,
      lastCloseTime,
      firstOpenMinutes,
      lastCloseMinutes,
      liveStatus,
      currentEvent,
      nextEvent,
      minutesToNextChange,
      progressPercent,
    };
  });
}

export function buildConsultationSummaryText(
  dateKey: string,
  summaries: RoomDaySummary[],
  roomNotes: Record<string, string>,
  buildingFilter: string,
  onlyFixed: boolean
): string {
  const dateLabel = formatDateKeyItalian(dateKey);
  const active = summaries.filter((s) => s.activeEvents.length > 0);

  const lines: string[] = [
    `📅 *Orario Aule DEMACS — ${dateLabel}*`,
    buildingFilter !== 'ALL' ? `🏢 ${buildingFilter}` : '🏢 Tutti i Cubi DEMACS',
    ...(onlyFixed ? ['⭐ Solo le mie aule fisse'] : []),
    '',
  ];

  const byBuilding = new Map<string, RoomDaySummary[]>();
  for (const s of active) {
    const list = byBuilding.get(s.room.building) ?? [];
    list.push(s);
    byBuilding.set(s.room.building, list);
  }

  for (const [building, list] of [...byBuilding.entries()].sort(([a], [b]) =>
    a.localeCompare(b, 'it', { numeric: true })
  )) {
    lines.push(`*${building}*`);
    for (const s of list.sort((a, b) =>
      a.room.name.localeCompare(b.room.name, 'it', { numeric: true })
    )) {
      const note = roomNotes[s.room.id]?.trim();
      lines.push(
        `• *${s.room.shortName}* (${s.firstOpenTime}–${s.lastCloseTime})${note ? ` · _${note}_` : ''}`
      );
      for (const ev of s.activeEvents) {
        const prof = ev.teachers.length > 0 ? ` — ${ev.teachers.join(', ')}` : '';
        lines.push(`   ${ev.startTime}–${ev.endTime} ${ev.title}${prof}`);
      }
    }
    lines.push('');
  }

  return lines.join('\n').trim();
}
