import { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Plus,
  Star,
  Trash2,
} from 'lucide-react';
import type { RoomDaySummary } from '../types';

interface RoomsScheduleViewProps {
  summaries: RoomDaySummary[];
  fixedRoomIds: Set<string>;
  isToday: boolean;
  nowMinutes: number;
  showCancelled: boolean;
  onToggleFixedRoom: (roomId: string) => void;
  onSelectRoom: (roomId: string) => void;
  onRemoveLocalEntry: (entryId: string) => void;
  onOpenAddModal: () => void;
}

export function RoomsScheduleView({
  summaries,
  fixedRoomIds,
  isToday,
  nowMinutes,
  showCancelled,
  onToggleFixedRoom,
  onSelectRoom,
  onRemoveLocalEntry,
  onOpenAddModal,
}: RoomsScheduleViewProps) {
  const [showFreeRooms, setShowFreeRooms] = useState(false);

  const { activeSections, freeRooms } = useMemo(() => {
    const active: RoomDaySummary[] = [];
    const free: RoomDaySummary[] = [];

    for (const s of summaries) {
      const visibleCount = showCancelled ? s.events.length : s.activeEvents.length;
      if (visibleCount > 0) {
        active.push(s);
      } else {
        free.push(s);
      }
    }

    const byCubo = new Map<string, RoomDaySummary[]>();
    for (const s of active) {
      const list = byCubo.get(s.room.building) ?? [];
      list.push(s);
      byCubo.set(s.room.building, list);
    }

    const sections = [...byCubo.entries()]
      .sort(([a], [b]) => a.localeCompare(b, 'it', { numeric: true }))
      .map(([building, items]) => ({
        building,
        items: items.sort((a, b) =>
          a.room.name.localeCompare(b.room.name, 'it', { numeric: true })
        ),
      }));

    free.sort((a, b) => {
      if (a.room.building !== b.room.building) {
        return a.room.building.localeCompare(b.room.building, 'it', { numeric: true });
      }
      return a.room.name.localeCompare(b.room.name, 'it', { numeric: true });
    });

    return { activeSections: sections, freeRooms: free };
  }, [summaries, showCancelled]);

  if (activeSections.length === 0 && freeRooms.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-200 bg-white py-14 text-center dark:border-slate-800 dark:bg-slate-900/50">
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
          Nessuna aula trovata con questi filtri
        </p>
        <p className="mt-1 text-xs text-slate-400">
          Prova a modificare la ricerca o il cubo selezionato.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {activeSections.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white py-12 text-center dark:border-slate-800 dark:bg-slate-900/50">
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            Nessuna lezione in programma per questa giornata
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Tutte le aule filtrate sono libere.
          </p>
          <button
            type="button"
            onClick={onOpenAddModal}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900"
          >
            <Plus className="h-3.5 w-3.5" />
            Aggiungi aula in locale
          </button>
        </div>
      ) : (
        activeSections.map((section) => (
          <section key={section.building} className="space-y-2.5">
            {/* Subtle Cubo Section Header */}
            <div className="flex items-center justify-between px-1">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {section.building}
              </h2>
              <span className="text-xs text-slate-400 dark:text-slate-500">
                {section.items.length} {section.items.length === 1 ? 'spazio' : 'spazi'}
              </span>
            </div>

            {/* Clean Scannable Room Cards */}
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              {section.items.map((summary) => {
                const { room, firstOpenTime, lastCloseTime } = summary;
                const isFixed = fixedRoomIds.has(room.id);
                const visibleEvents = showCancelled ? summary.events : summary.activeEvents;
                const isLiveNow =
                  isToday &&
                  (summary.liveStatus === 'in-class' || summary.liveStatus === 'closing-soon');

                return (
                  <article
                    key={room.id}
                    className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-colors hover:border-slate-300 dark:border-slate-800/90 dark:bg-slate-900 dark:hover:border-slate-700"
                  >
                    {/* Card Header: Room Name + Star + Full Day Time Span */}
                    <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-3 py-2.5 sm:px-4 dark:border-slate-800/80">
                      <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                        <button
                          type="button"
                          onClick={() => onToggleFixedRoom(room.id)}
                          aria-label={
                            isFixed
                              ? `Rimuovi ${room.name} dalle fisse`
                              : `Segna ${room.name} come fissa`
                          }
                          className="shrink-0 rounded p-0.5 text-slate-300 transition-colors hover:text-amber-400 dark:text-slate-600"
                        >
                          <Star
                            className={`h-4 w-4 ${
                              isFixed ? 'fill-amber-400 text-amber-400' : ''
                            }`}
                          />
                        </button>

                        <button
                          type="button"
                          onClick={() => onSelectRoom(room.id)}
                          className="flex min-w-0 items-baseline gap-1.5 text-left"
                        >
                          <span className="truncate text-sm font-bold tracking-tight text-slate-900 hover:text-indigo-600 sm:text-[15px] dark:text-white dark:hover:text-indigo-400">
                            {room.shortName}
                          </span>
                          {room.category === 'laboratorio' && (
                            <span className="shrink-0 text-[11px] font-semibold text-violet-600 dark:text-violet-400">
                              Lab
                            </span>
                          )}
                          {room.isCustom && (
                            <span className="shrink-0 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                              Locale
                            </span>
                          )}
                        </button>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                        {isLiveNow && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                            Ora
                          </span>
                        )}
                        {firstOpenTime && lastCloseTime && (
                          <span className="rounded-lg bg-slate-100 px-2 py-0.5 font-mono-num text-[11px] font-bold text-slate-800 sm:text-xs dark:bg-slate-800 dark:text-slate-200">
                            {firstOpenTime}–{lastCloseTime}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Inline Timetable Rows — Instant Reading Without Extra Clicks */}
                    <div className="divide-y divide-slate-100/90 dark:divide-slate-800/60">
                      {visibleEvents.map((ev) => {
                        const evLive =
                          isToday &&
                          !ev.isCancelled &&
                          !ev.isUnavailable &&
                          nowMinutes >= ev.startMinutes &&
                          nowMinutes < ev.endMinutes;

                        return (
                          <div
                            key={ev.id}
                            className={`flex items-start gap-2.5 px-3 py-2.5 text-sm transition-colors sm:gap-3 sm:px-4 ${
                              evLive
                                ? 'bg-emerald-50/50 dark:bg-emerald-500/[0.07]'
                                : ev.isCancelled
                                  ? 'opacity-50'
                                  : ''
                            }`}
                          >
                            {/* Time column */}
                            <div className="w-[78px] shrink-0 pt-0.5 font-mono-num text-[11px] font-semibold text-slate-500 sm:w-[86px] sm:text-xs dark:text-slate-400">
                              <span
                                className={
                                  evLive
                                    ? 'font-bold text-emerald-700 dark:text-emerald-400'
                                    : ''
                                }
                              >
                                {ev.startTime}–{ev.endTime}
                              </span>
                            </div>

                            {/* Subject + Professor */}
                            <button
                              type="button"
                              onClick={() => onSelectRoom(room.id)}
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
                              {ev.teachers.length > 0 && (
                                <div className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                                  {ev.teachers.join(', ')}
                                </div>
                              )}
                            </button>

                            {/* Quick remove only for locally added entries */}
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
                        );
                      })}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ))
      )}

      {/* Compact Collapsible Strip for Free Rooms */}
      {freeRooms.length > 0 && (
        <div className="rounded-2xl border border-slate-200/70 bg-white/70 dark:border-slate-800/80 dark:bg-slate-900/40">
          <button
            type="button"
            onClick={() => setShowFreeRooms((v) => !v)}
            className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
          >
            <span>
              Aule libere senza lezioni ({freeRooms.length})
            </span>
            {showFreeRooms ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </button>

          {showFreeRooms && (
            <div className="flex flex-wrap gap-2 border-t border-slate-100 px-4 py-3 dark:border-slate-800/80">
              {freeRooms.map((s) => {
                const isFixed = fixedRoomIds.has(s.room.id);
                return (
                  <button
                    key={s.room.id}
                    type="button"
                    onClick={() => onSelectRoom(s.room.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                  >
                    {isFixed && <Star className="h-3 w-3 fill-amber-400 text-amber-400" />}
                    <span className="font-semibold">{s.room.shortName}</span>
                    <span className="text-slate-400">· {s.room.building}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
