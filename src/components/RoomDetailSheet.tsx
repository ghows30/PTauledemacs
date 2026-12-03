import { useEffect } from 'react';
import {
  Clock,
  GraduationCap,
  Info,
  Plus,
  Star,
  StickyNote,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type { RoomDaySummary } from '../types';

interface RoomDetailSheetProps {
  summary: RoomDaySummary | null;
  roomNote: string;
  isFixedRoom: boolean;
  isToday: boolean;
  nowMinutes: number;
  onClose: () => void;
  onToggleFixedRoom: (roomId: string) => void;
  onAddEntryForRoom: (roomId: string) => void;
  onRemoveLocalEntry: (entryId: string) => void;
  onChangeRoomNote: (roomId: string, note: string) => void;
}

export function RoomDetailSheet({
  summary,
  roomNote,
  isFixedRoom,
  isToday,
  nowMinutes,
  onClose,
  onToggleFixedRoom,
  onAddEntryForRoom,
  onRemoveLocalEntry,
  onChangeRoomNote,
}: RoomDetailSheetProps) {
  useEffect(() => {
    if (!summary) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [summary, onClose]);

  if (!summary) return null;

  const { room, events, firstOpenTime, lastCloseTime } = summary;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Dettagli ${room.name}`}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl dark:bg-slate-900 dark:ring-1 dark:ring-slate-800"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-center pt-2.5 sm:hidden">
          <div className="h-1 w-10 rounded-full bg-slate-300 dark:bg-slate-700" />
        </div>

        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <div className="min-w-0">
            <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              {room.name}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>{room.building}</span>
              <span>·</span>
              <span>{room.category === 'laboratorio' ? 'Laboratorio' : 'Aula'}</span>
              {room.capacity && (
                <>
                  <span>·</span>
                  <span>{room.capacity} posti</span>
                </>
              )}
              {firstOpenTime && lastCloseTime && (
                <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono-num font-bold text-slate-800 dark:bg-slate-800 dark:text-slate-200">
                  {firstOpenTime}–{lastCloseTime}
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Chiudi dettagli aula"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4 pb-safe">
          {/* Quick Actions */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onToggleFixedRoom(room.id)}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                isFixedRoom
                  ? 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-200'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-200'
              }`}
            >
              <Star className={`h-3.5 w-3.5 ${isFixedRoom ? 'fill-amber-400 text-amber-400' : ''}`} />
              {isFixedRoom ? 'Aula fissa' : 'Segna come fissa'}
            </button>

            <button
              type="button"
              onClick={() => onAddEntryForRoom(room.id)}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500"
            >
              <Plus className="h-3.5 w-3.5" />
              Aggiungi orario qui
            </button>
          </div>

          {/* Access note from Cineca */}
          {room.note && (
            <div className="flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
              <span>{room.note}</span>
            </div>
          )}

          {/* Quick Local Note */}
          <div className="space-y-1">
            <label
              htmlFor="room-shift-note"
              className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400"
            >
              <StickyNote className="h-3 w-3" />
              Nota personale (giorno corrente)
            </label>
            <input
              id="room-shift-note"
              type="text"
              value={roomNote}
              onChange={(e) => onChangeRoomNote(room.id, e.target.value)}
              placeholder="Aggiungi una nota rapida..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-800/60 dark:text-white"
            />
          </div>

          {/* Lessons */}
          <div className="space-y-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Lezioni della giornata ({events.length})
            </h3>

            {events.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-400 dark:border-slate-800">
                Nessuna lezione in programma in questa aula.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200/80 dark:divide-slate-800 dark:border-slate-800">
                {events.map((ev) => {
                  const isLive =
                    isToday &&
                    !ev.isCancelled &&
                    !ev.isUnavailable &&
                    nowMinutes >= ev.startMinutes &&
                    nowMinutes < ev.endMinutes;

                  return (
                    <div
                      key={ev.id}
                      className={`p-3.5 ${
                        isLive
                          ? 'bg-emerald-50/50 dark:bg-emerald-500/[0.08]'
                          : ev.isCancelled
                            ? 'opacity-50'
                            : 'bg-white dark:bg-slate-900'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-mono-num text-xs font-bold text-slate-700 dark:text-slate-300">
                          <Clock className="h-3.5 w-3.5 text-slate-400" />
                          {ev.startTime}–{ev.endTime}
                        </span>

                        <div className="flex items-center gap-1.5">
                          {isLive && (
                            <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                              ● In corso
                            </span>
                          )}
                          {ev.isCancelled && (
                            <span className="text-[11px] font-semibold text-rose-500">
                              Annullata
                            </span>
                          )}
                          <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                            {ev.activityType}
                          </span>
                          {ev.localEntryId && (
                            <button
                              type="button"
                              onClick={() => onRemoveLocalEntry(ev.localEntryId!)}
                              aria-label="Rimuovi voce locale"
                              className="rounded p-1 text-slate-400 hover:text-rose-500"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div
                        className={`mt-1 text-sm font-semibold ${
                          ev.isCancelled
                            ? 'text-slate-400 line-through'
                            : 'text-slate-900 dark:text-white'
                        }`}
                      >
                        {ev.title}
                      </div>

                      {ev.teachers.length > 0 && (
                        <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                          <Users className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <span>{ev.teachers.join(', ')}</span>
                        </div>
                      )}

                      {ev.courses.length > 0 && (
                        <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-400">
                          <GraduationCap className="h-3.5 w-3.5 shrink-0" />
                          <span>{ev.courses.join(' · ')}</span>
                        </div>
                      )}

                      {ev.note && (
                        <div className="mt-1.5 text-xs text-amber-700 dark:text-amber-300">
                          {ev.note}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
