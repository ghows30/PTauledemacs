export type RoomCategory = 'aula' | 'laboratorio';

export interface CalendarSource {
  id: string;
  label: string;
  category: RoomCategory;
  publicUrl: string;
}

export interface Room {
  id: string;
  code: string;
  name: string;
  shortName: string;
  category: RoomCategory;
  calendarId: string;
  buildingCode: string;
  building: string;
  capacity: number | null;
  note: string | null;
  isCustom?: boolean;
}

export interface LessonEvent {
  id: string;
  title: string;
  rawTitle: string;
  startIso: string;
  endIso: string;
  dateKey: string; // YYYY-MM-DD in Europe/Rome
  startTime: string; // HH:mm in Europe/Rome
  endTime: string; // HH:mm in Europe/Rome
  startMinutes: number; // 0..1439 in Europe/Rome
  endMinutes: number;
  roomId: string;
  roomName: string;
  roomShortName: string;
  roomCategory: RoomCategory;
  building: string;
  teachers: string[];
  courses: string[];
  activityType: string;
  activityCode: string;
  status: string;
  isCancelled: boolean;
  isUnavailable: boolean;
  note: string | null;
  calendarId: string;
  localEntryId?: string;
  localKind?: 'date' | 'fixed';
}

export type RoomActionType = 'open' | 'close';

export type RoomActionReason = 'first-open' | 'reopen' | 'mid-close' | 'final-close';

export interface RoomAction {
  id: string;
  type: RoomActionType;
  reason: RoomActionReason;
  timeMinutes: number;
  recommendedMinutes: number;
  timeLabel: string;
  recommendedLabel: string;
  room: Room;
  lesson: LessonEvent;
  gapMinutes?: number;
  nextLesson?: LessonEvent;
}

export type LiveRoomStatus =
  | 'in-class'
  | 'opening-soon'
  | 'closing-soon'
  | 'break'
  | 'upcoming'
  | 'finished'
  | 'free';

export interface RoomDaySummary {
  room: Room;
  events: LessonEvent[];
  activeEvents: LessonEvent[];
  cancelledCount: number;
  firstOpenTime: string | null;
  lastCloseTime: string | null;
  firstOpenMinutes: number | null;
  lastCloseMinutes: number | null;
  liveStatus: LiveRoomStatus;
  currentEvent: LessonEvent | null;
  nextEvent: LessonEvent | null;
  minutesToNextChange: number | null;
  progressPercent: number;
}

export interface ShiftSettings {
  openLeadMinutes: number;
  midGapCloseMinutes: number;
  theme: 'system' | 'light' | 'dark';
  showCancelled: boolean;
}

export type LocalEntryKind = 'date' | 'fixed';

export interface LocalEntry {
  id: string;
  kind: LocalEntryKind;
  dateKey?: string; // YYYY-MM-DD when kind === 'date'
  weekdays?: number[]; // 0=Dom, 1=Lun .. 6=Sab when kind === 'fixed'
  roomId: string | null; // matches Cineca Room.id if existing room, null if custom room
  customRoomName?: string;
  building: string;
  category: RoomCategory;
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  title: string;
  teacher?: string;
  createdAt: string;
}

export interface CachedSchedulePayload {
  dateKey: string;
  fetchedAt: string;
  rooms: Room[];
  events: LessonEvent[];
}
