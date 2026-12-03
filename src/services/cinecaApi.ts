import type {
  CachedSchedulePayload,
  CalendarSource,
  LessonEvent,
  Room,
  RoomCategory,
} from '../types';
import {
  getApiQueryRangeForDateKey,
  getRomeDateKey,
  getRomeMinutesOfDay,
  getRomeTimeString,
} from '../utils/date';

export const CINECA_HOST = 'unical.prod.up.cineca.it';
export const CINECA_API_BASE = `https://${CINECA_HOST}/api`;
const FALLBACK_CLIENTE_ID = '5de6319d4414ab02f80b613a';

export const DEMACS_CALENDARS: CalendarSource[] = [
  {
    id: '62837b516c2174043220ec36',
    label: 'Aule DEMACS',
    category: 'aula',
    publicUrl: `https://${CINECA_HOST}/calendarioPubblico/linkCalendarioId=62837b516c2174043220ec36`,
  },
  {
    id: '62875c5cb9bd1c06d17008d5',
    label: 'Laboratori DEMACS',
    category: 'laboratorio',
    publicUrl: `https://${CINECA_HOST}/calendarioPubblico/linkCalendarioId=62875c5cb9bd1c06d17008d5`,
  },
];

const BUILDING_FALLBACK_MAP: Record<string, string> = {
  ED_008: 'Cubo 16C',
  ED_026: 'Cubo 30A',
  ED_027: 'Cubo 30B',
  ED_029: 'Cubo 31A',
  ED_030: 'Cubo 31B',
};

const CACHE_PREFIX = 'demacs_pt_schedule_v1_';
const ROOMS_CACHE_KEY = 'demacs_pt_rooms_v1';
const CLIENTE_ID_CACHE_KEY = 'demacs_pt_cliente_id_v1';

interface RawBuilding {
  codice?: string;
  descrizione?: string;
}

interface RawAula {
  id: string;
  codice?: string;
  descrizione?: string;
  capienza?: number | null;
  note?: string | null;
  edificio?: RawBuilding | null;
  relazioneEdificio?: RawBuilding | null;
}

interface RawDocente {
  nome?: string;
  cognome?: string;
}

interface RawCorso {
  descrizione?: string;
  codice?: string;
}

interface RawImpegno {
  id: string;
  dataInizio: string;
  dataFine: string;
  nome?: string;
  stato?: string;
  attivo?: boolean;
  indisponibilita?: boolean;
  indisponibilitaTotale?: boolean;
  notaSospensione?: string | null;
  aule?: RawAula[];
  docenti?: RawDocente[];
  corsi?: RawCorso[];
  risorse?: Array<{
    aula?: RawAula | null;
    docente?: RawDocente | null;
  }>;
  tipoAttivita?: {
    codice?: string;
    descrizione?: string;
  } | null;
  tipoEvento?: {
    codice?: string;
    descrizione?: string;
  } | null;
  evento?: {
    descrizione?: string;
    note?: string | null;
  } | null;
}

function toSmartTitleCase(text: string): string {
  const trimmed = text.trim().replace(/\s+/g, ' ');
  if (!trimmed) return '';
  // If mostly uppercase (as Cineca often stores names/subjects), make readable
  const letters = trimmed.replace(/[^a-zA-ZÀ-ÿ]/g, '');
  const upperCount = (trimmed.match(/[A-ZÀ-Ý]/g) ?? []).length;
  if (letters.length < 3 || upperCount / letters.length < 0.72) {
    return trimmed;
  }

  const lowerWords = new Set(['di', 'da', 'del', 'della', 'delle', 'degli', 'dei', 'per', 'con', 'in', 'su', 'tra', 'fra', 'e', 'ed', 'o', 'a', 'ad', 'al', 'alla', 'alle', 'agli', 'ai', 'nel', 'nella', 'nelle', 'il', 'lo', 'la', 'i', 'gli', 'le', 'un', 'una']);
  const keepUpper = new Set(['I', 'II', 'III', 'IV', 'V', 'AI', 'IA', 'ML', 'SQL', 'WEB', 'C', 'C++', 'JAVA', 'IT', 'OS', 'SO', 'DB', 'HCI', 'NLP', 'GPU', 'CPU', 'MT', 'LAB', 'DEA']);

  return trimmed
    .split(' ')
    .map((word, index) => {
      const clean = word.replace(/[^A-Z0-9+]/g, '');
      if (keepUpper.has(word) || keepUpper.has(clean)) {
        return word;
      }
      const lower = word.toLowerCase();
      if (index > 0 && lowerWords.has(lower)) {
        return lower;
      }
      // Handle apostrophes like DELL'INFORMAZIONE -> dell'Informazione
      if (lower.includes("'")) {
        const [prefix, rest] = lower.split("'");
        const fmtPrefix = index > 0 && ['d', 'dell', 'all', 'nell', 'l', 'un'].includes(prefix)
          ? prefix
          : prefix.charAt(0).toUpperCase() + prefix.slice(1);
        const fmtRest = rest ? rest.charAt(0).toUpperCase() + rest.slice(1) : '';
        return `${fmtPrefix}'${fmtRest}`;
      }
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(' ');
}

function makeShortRoomName(name: string): string {
  const clean = name.trim().replace(/\s+/g, ' ');
  if (/ex\s*mt\s*15/i.test(clean)) {
    return 'ex MT15 (Lab)';
  }
  if (clean.length > 22) {
    return clean.slice(0, 20).trimEnd() + '…';
  }
  return clean;
}

function extractBuilding(raw: RawAula): { code: string; name: string } {
  const rel = raw.relazioneEdificio;
  const ed = raw.edificio;
  const code = rel?.codice || ed?.codice || '';
  const name =
    rel?.descrizione ||
    ed?.descrizione ||
    (code ? BUILDING_FALLBACK_MAP[code] : '') ||
    'Altro edificio';
  return { code, name: name.trim() };
}

function normalizeRoom(raw: RawAula, calendar: CalendarSource): Room {
  const cleanName = (raw.descrizione || raw.codice || 'Aula').trim().replace(/\s+/g, ' ');
  const { code: buildingCode, name: building } = extractBuilding(raw);
  return {
    id: raw.id,
    code: raw.codice || '',
    name: cleanName,
    shortName: makeShortRoomName(cleanName),
    category: calendar.category,
    calendarId: calendar.id,
    buildingCode,
    building,
    capacity: typeof raw.capienza === 'number' ? raw.capienza : null,
    note: raw.note?.trim() || null,
  };
}

function formatTeacher(d: RawDocente): string {
  const parts = [d.nome, d.cognome]
    .filter((p): p is string => Boolean(p && p.trim().length > 0))
    .map((p) => toSmartTitleCase(p));
  return parts.join(' ').trim();
}

function naturalRoomSort(a: Room, b: Room): number {
  if (a.category !== b.category) {
    return a.category === 'aula' ? -1 : 1;
  }
  return a.name.localeCompare(b.name, 'it', { numeric: true, sensitivity: 'base' });
}

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 14000);
  try {
    const res = await fetch(url, { ...init, signal: controller.signal });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} da Cineca UP`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timeout);
  }
}

export async function resolveClienteId(): Promise<string> {
  try {
    const cached = localStorage.getItem(CLIENTE_ID_CACHE_KEY);
    if (cached && /^[a-f0-9]{24}$/i.test(cached)) {
      return cached;
    }
  } catch {
    // ignore storage errors
  }

  try {
    const data = await fetchJson<{ id?: string }>(
      `${CINECA_API_BASE}/Clienti/cercaPerDominio?dominio=${encodeURIComponent(CINECA_HOST)}`
    );
    if (data?.id) {
      try {
        localStorage.setItem(CLIENTE_ID_CACHE_KEY, data.id);
      } catch {
        // ignore
      }
      return data.id;
    }
  } catch {
    // use known UniCal clienteId fallback
  }

  return FALLBACK_CLIENTE_ID;
}

async function fetchRoomsForCalendar(calendar: CalendarSource, clienteId: string): Promise<Room[]> {
  const rawRooms = await fetchJson<RawAula[]>(
    `${CINECA_API_BASE}/Aule/getAulePerCalendarioPubblico`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        linkCalendarioId: calendar.id,
        clienteId,
        limit: 250,
      }),
    }
  );

  if (!Array.isArray(rawRooms)) return [];
  return rawRooms.map((r) => normalizeRoom(r, calendar));
}

async function fetchEventsForCalendar(
  calendar: CalendarSource,
  clienteId: string,
  dateKey: string
): Promise<RawImpegno[]> {
  const { dataInizio, dataFine } = getApiQueryRangeForDateKey(dateKey);
  const rawEvents = await fetchJson<RawImpegno[]>(
    `${CINECA_API_BASE}/Impegni/getImpegniCalendarioPubblico`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mostraImpegniAnnullati: true,
        mostraIndisponibilitaTotali: true,
        dataInizio,
        dataFine,
        linkCalendarioId: calendar.id,
        clienteId,
        limitaRisultati: false,
        pianificazioneTemplate: false,
      }),
    }
  );

  return Array.isArray(rawEvents) ? rawEvents : [];
}

function normalizeEventsForDay(
  rawEvents: RawImpegno[],
  calendar: CalendarSource,
  roomMap: Map<string, Room>,
  targetDateKey: string
): LessonEvent[] {
  const normalized: LessonEvent[] = [];

  for (const raw of rawEvents) {
    if (!raw.dataInizio || !raw.dataFine) continue;
    const startDate = new Date(raw.dataInizio);
    const endDate = new Date(raw.dataFine);
    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) continue;

    const eventDateKey = getRomeDateKey(startDate);
    if (eventDateKey !== targetDateKey) continue;

    const startTime = getRomeTimeString(startDate);
    const endTime = getRomeTimeString(endDate);
    const startMinutes = getRomeMinutesOfDay(startDate);
    let endMinutes = getRomeMinutesOfDay(endDate);
    if (endMinutes <= startMinutes && endDate.getTime() > startDate.getTime()) {
      endMinutes = 24 * 60;
    }

    // Collect rooms attached to this event
    const eventRooms: RawAula[] = [];
    if (Array.isArray(raw.aule) && raw.aule.length > 0) {
      eventRooms.push(...raw.aule);
    } else if (Array.isArray(raw.risorse)) {
      for (const ris of raw.risorse) {
        if (ris.aula) eventRooms.push(ris.aula);
      }
    }

    // Collect teachers
    const teacherSet = new Set<string>();
    if (Array.isArray(raw.docenti)) {
      for (const d of raw.docenti) {
        const fmt = formatTeacher(d);
        if (fmt) teacherSet.add(fmt);
      }
    }
    if (teacherSet.size === 0 && Array.isArray(raw.risorse)) {
      for (const ris of raw.risorse) {
        if (ris.docente) {
          const fmt = formatTeacher(ris.docente);
          if (fmt) teacherSet.add(fmt);
        }
      }
    }

    // Collect degree courses
    const courseSet = new Set<string>();
    if (Array.isArray(raw.corsi)) {
      for (const c of raw.corsi) {
        if (c.descrizione) {
          courseSet.add(toSmartTitleCase(c.descrizione));
        }
      }
    }

    const rawTitle = (raw.nome || raw.evento?.descrizione || raw.tipoEvento?.descrizione || 'Impegno').trim();
    const title = toSmartTitleCase(rawTitle);
    const status = (raw.stato || 'P').toUpperCase();
    const isUnavailable = Boolean(raw.indisponibilita || raw.indisponibilitaTotale);
    const isCancelled =
      status === 'A' ||
      status === 'ANNULLATO' ||
      raw.attivo === false ||
      Boolean(raw.notaSospensione && raw.notaSospensione.trim().length > 0);

    const activityCode = raw.tipoAttivita?.codice || raw.tipoEvento?.codice || 'LEZ';
    const activityType =
      raw.tipoAttivita?.descrizione ||
      (isUnavailable ? 'Indisponibilità' : raw.tipoEvento?.descrizione || 'Attività');

    const noteParts = [raw.notaSospensione, raw.evento?.note].filter(
      (n): n is string => Boolean(n && n.trim().length > 0)
    );
    const note = noteParts.length > 0 ? noteParts.join(' · ') : null;

    // Emit one normalized LessonEvent per assigned room belonging to our known rooms (or any room on the event)
    const relevantRooms = eventRooms.filter((er) => roomMap.has(er.id));
    const roomsToEmit = relevantRooms.length > 0 ? relevantRooms : eventRooms;

    for (const rawRoom of roomsToEmit) {
      let room = roomMap.get(rawRoom.id);
      if (!room) {
        room = normalizeRoom(rawRoom, calendar);
        roomMap.set(room.id, room);
      } else if (room.building === 'Altro edificio') {
        const b = extractBuilding(rawRoom);
        if (b.name !== 'Altro edificio') {
          room.building = b.name;
          room.buildingCode = b.code;
        }
      }

      normalized.push({
        id: `${raw.id}__${room.id}`,
        title,
        rawTitle,
        startIso: raw.dataInizio,
        endIso: raw.dataFine,
        dateKey: eventDateKey,
        startTime,
        endTime,
        startMinutes,
        endMinutes,
        roomId: room.id,
        roomName: room.name,
        roomShortName: room.shortName,
        roomCategory: room.category,
        building: room.building,
        teachers: [...teacherSet],
        courses: [...courseSet],
        activityType,
        activityCode,
        status,
        isCancelled,
        isUnavailable,
        note,
        calendarId: calendar.id,
      });
    }
  }

  // Deduplicate if the same event/room appeared twice across calendars
  const dedup = new Map<string, LessonEvent>();
  for (const ev of normalized) {
    if (!dedup.has(ev.id)) {
      dedup.set(ev.id, ev);
    }
  }

  return [...dedup.values()].sort((a, b) => {
    if (a.startMinutes !== b.startMinutes) return a.startMinutes - b.startMinutes;
    if (a.endMinutes !== b.endMinutes) return a.endMinutes - b.endMinutes;
    return a.roomName.localeCompare(b.roomName, 'it', { numeric: true });
  });
}

export function getCachedSchedule(dateKey: string): CachedSchedulePayload | null {
  try {
    const raw = localStorage.getItem(`${CACHE_PREFIX}${dateKey}`);
    if (!raw) return null;
    return JSON.parse(raw) as CachedSchedulePayload;
  } catch {
    return null;
  }
}

export function listCachedDateKeys(): string[] {
  const keys: string[] = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(CACHE_PREFIX)) {
        keys.push(k.slice(CACHE_PREFIX.length));
      }
    }
  } catch {
    // ignore
  }
  return keys.sort();
}

export function clearScheduleCache(): void {
  try {
    const toRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && (k.startsWith(CACHE_PREFIX) || k === ROOMS_CACHE_KEY)) {
        toRemove.push(k);
      }
    }
    for (const k of toRemove) {
      localStorage.removeItem(k);
    }
  } catch {
    // ignore
  }
}

function saveScheduleCache(payload: CachedSchedulePayload): void {
  try {
    localStorage.setItem(`${CACHE_PREFIX}${payload.dateKey}`, JSON.stringify(payload));
    localStorage.setItem(ROOMS_CACHE_KEY, JSON.stringify(payload.rooms));

    // Keep at most 14 cached days so localStorage stays lean
    const keys = listCachedDateKeys();
    if (keys.length > 14) {
      for (const oldKey of keys.slice(0, keys.length - 14)) {
        localStorage.removeItem(`${CACHE_PREFIX}${oldKey}`);
      }
    }
  } catch {
    // ignore storage quota issues
  }
}

export async function fetchDailySchedule(dateKey: string): Promise<CachedSchedulePayload> {
  const clienteId = await resolveClienteId();

  // Fetch rooms and events for both DEMACS calendars in parallel
  const [roomsResults, eventsResults] = await Promise.all([
    Promise.all(DEMACS_CALENDARS.map((cal) => fetchRoomsForCalendar(cal, clienteId))),
    Promise.all(DEMACS_CALENDARS.map((cal) => fetchEventsForCalendar(cal, clienteId, dateKey))),
  ]);

  const roomMap = new Map<string, Room>();
  for (const list of roomsResults) {
    for (const room of list) {
      if (!roomMap.has(room.id)) {
        roomMap.set(room.id, room);
      }
    }
  }

  const allEvents: LessonEvent[] = [];
  DEMACS_CALENDARS.forEach((cal, idx) => {
    const dayEvents = normalizeEventsForDay(eventsResults[idx], cal, roomMap, dateKey);
    allEvents.push(...dayEvents);
  });

  // Final dedup across both calendars & sort
  const eventMap = new Map<string, LessonEvent>();
  for (const ev of allEvents) {
    if (!eventMap.has(ev.id)) {
      eventMap.set(ev.id, ev);
    }
  }

  const rooms = [...roomMap.values()].sort(naturalRoomSort);
  const events = [...eventMap.values()].sort((a, b) => {
    if (a.startMinutes !== b.startMinutes) return a.startMinutes - b.startMinutes;
    if (a.endMinutes !== b.endMinutes) return a.endMinutes - b.endMinutes;
    return a.roomName.localeCompare(b.roomName, 'it', { numeric: true });
  });

  const payload: CachedSchedulePayload = {
    dateKey,
    fetchedAt: new Date().toISOString(),
    rooms,
    events,
  };

  saveScheduleCache(payload);
  return payload;
}

export function getCategoryLabel(cat: RoomCategory): string {
  return cat === 'laboratorio' ? 'Laboratorio' : 'Aula';
}
