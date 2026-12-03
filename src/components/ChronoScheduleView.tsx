import { useMemo } from 'react';
import { Star, Trash2 } from 'lucide-react';
import type { LessonEvent } from '../types';

interface ChronoScheduleViewProps {
  events: LessonEvent[];
  fixedRoomIds: Set<string>;
  isToday: boolean;
  nowMinutes: number;
  showCancelled: boolean;
  onSelectRoom: (roomId: string) => void;
  onRemoveLocalEntry: (entryId: string) => void;
}

export function ChronoScheduleView({
  events,
  fixedRoomIds,
  isToday,
  nowMinutes,
  showCancelled,
  onSelectRoom,
  onRemoveLocalEntry,
}: ChronoScheduleViewProps) {
  const visibleEvents = useMemo(
    () => (showCancelled ? events : events.filter((e) => !e.isCancelled)),
    [events, showCancelled]
  );

  const { firstByRoom, lastByRoom } = useMemo(() => {
    const first = new Map<string, string>();
    const last = new Map<string, { id: string; end: number }>();

    for (const ev of visibleEvents) {
      if (ev.isCancelled || ev.isUnavailable) continue;
      if (!first.has(ev.roomId)) {
        first.set(ev.roomId, ev.id);
      }
      const prev = last.get(ev.roomId);
      if (!prev || ev.endMinutes >= prev.end) {
        last.set(ev.roomId, { id: ev.id, end: ev.endMinutes });
      }
    }

    return {
      firstByRoom: new Set(first.values()),
      lastByRoom: new Set([...last.values()].map((v) => v.id)),
    };
  }, [visibleEvents]);

  const groups = useMemo(() => {
    const map = new Map<string, { startMinutes: number; time: string; items: LessonEvent[] }>();
    for (const ev of visibleEvents) {
      const existing = map.get(ev.startTime);
      if (existing) {
        existing.items.push(ev);
      } else {
        map.set(ev.startTime, {
          startMinutes: ev.startMinutes,
          time: ev.startTime,
          items: [ev],
        });
      }
    }
    return [...map.values()].sort((a, b) => a.startMinutes - b.startMinutes);
  }, [visibleEvents]);

  if (groups.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-200 bg-white py-14 text-center dark:border-slate-800 dark:bg-slate-900/50">
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
          Nessun impegno in orario per questa giornata
        </p>
        <p className="mt-1 text-xs text-slate-400">
          Cambia giorno o filtri per consultare altre lezioni.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {groups.map((group) => (
        <section key={group.time} className="space-y-2">
          <div className="flex items-center gap-3 px-1">
            <span className="font-mono-num text-sm font-bold text-slate-900 dark:text-white">
              {group.time}
            </span>
            <div className="h-px flex-1 bg-slate-200/80 dark:bg-slate-800" />
            <span className="text-xs text-slate-400">{group.items.length}</span>
          </div>

          <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:divide-slate-800/70 dark:border-slate-800/90 dark:bg-slate-900">
            {group.items.map((ev) => {
              const isLive =
                isToday &&
                !ev.isCancelled &&
                !ev.isUnavailable &&
                nowMinutes >= ev.startMinutes &&
                nowMinutes < ev.endMinutes;
              const isFirst = firstByRoom.has(ev.id);
              const isLast = lastByRoom.has(ev.id);
              const isFixed = fixedRoomIds.has(ev.roomId);

              const statusTag = isLive ? (
                <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Ora
                </span>
              ) : isFirst && isLast ? (
                <span className="text-slate-400">Unica</span>
              ) : isFirst ? (
                <span className="text-emerald-600/90 dark:text-emerald-400/80">Inizio</span>
              ) : isLast ? (
                <span className="text-rose-500/90 dark:text-rose-400/80">Fine</span>
              ) : null;

              return (
                <div
                  key={ev.id}
                  className={`px-3.5 py-3 transition-colors hover:bg-slate-50/80 sm:px-4 dark:hover:bg-slate-800/40 ${
                    isLive
                      ? 'bg-emerald-50/50 dark:bg-emerald-500/[0.07]'
                      : ev.isCancelled
                        ? 'opacity-50'
                        : ''
                  }`}
                >
                  {/* Responsive layout: 2 clean lines on mobile, 3 columns on desktop */}
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
                    {/* Top row on mobile (Room + Time); Left column on desktop (Room) */}
                    <div className="flex items-center justify-between gap-2 sm:w-36 sm:shrink-0 sm:block">
                      <button
                        type="button"
                        onClick={() => onSelectRoom(ev.roomId)}
                        className="flex min-w-0 items-center gap-1.5 text-left sm:block"
                      >
                        <div className="flex items-center gap-1">
                          {isFixed && (
                            <Star className="h-3 w-3 shrink-0 fill-amber-400 text-amber-400" />
                          )}
                          <span className="truncate text-sm font-bold text-slate-900 dark:text-white">
                            {ev.roomShortName}
                          </span>
                        </div>
                        <div className="truncate text-[11px] text-slate-400 dark:text-slate-500">
                          {ev.building}
                          {ev.roomCategory === 'laboratorio' ? ' · Lab' : ''}
                        </div>
                      </button>

                      {/* Mobile-only right time + status */}
                      <div className="flex shrink-0 items-center gap-2 text-[11px] sm:hidden">
                        {statusTag}
                        <span
                          className={`font-mono-num font-semibold ${
                            isLive
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {ev.startTime}–{ev.endTime}
                        </span>
                      </div>
                    </div>

                    {/* Subject + Professor (full width on mobile, middle column on desktop) */}
                    <div className="flex min-w-0 flex-1 items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectRoom(ev.roomId)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                          <span
                            className={`line-clamp-2 break-words text-[13px] font-medium leading-snug sm:text-sm ${
                              ev.isCancelled
                                ? 'text-slate-400 line-through'
                                : 'text-slate-900 dark:text-slate-100'
                            }`}
                          >
                            {ev.title}
                          </span>
                          {ev.isCancelled && (
                            <span className="shrink-0 text-[10px] font-bold uppercase text-rose-500">
                              Annullata
                            </span>
                          )}
                          {ev.localKind === 'fixed' && (
                            <span className="shrink-0 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                              Fissa
                            </span>
                          )}
                          {ev.localKind === 'date' && (
                            <span className="shrink-0 rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                              Locale
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                          {ev.teachers.length > 0 ? ev.teachers.join(', ') : ev.activityType}
                        </div>
                      </button>

                      {ev.localEntryId && (
                        <button
                          type="button"
                          onClick={() => onRemoveLocalEntry(ev.localEntryId!)}
                          title="Rimuovi voce locale"
                          aria-label="Rimuovi voce locale"
                          className="shrink-0 rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>

                    {/* Desktop-only right time + status */}
                    <div className="hidden shrink-0 flex-col items-end gap-0.5 text-right sm:flex">
                      <span
                        className={`font-mono-num text-xs font-semibold ${
                          isLive
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {ev.startTime}–{ev.endTime}
                      </span>
                      <div className="text-[10px] font-medium">{statusTag}</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
