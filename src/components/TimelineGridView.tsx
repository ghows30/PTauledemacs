import { useMemo } from 'react';
import { Star } from 'lucide-react';
import type { LessonEvent, Room } from '../types';

interface TimelineGridViewProps {
  rooms: Room[];
  events: LessonEvent[];
  fixedRoomIds: Set<string>;
  isToday: boolean;
  nowMinutes: number;
  showCancelled: boolean;
  onSelectRoom: (roomId: string) => void;
}

const START_MIN = 8 * 60; // 08:00
const END_MIN = 20 * 60; // 20:00
const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];

export function TimelineGridView({
  rooms,
  events,
  fixedRoomIds,
  isToday,
  nowMinutes,
  showCancelled,
  onSelectRoom,
}: TimelineGridViewProps) {
  const visibleEvents = useMemo(
    () => (showCancelled ? events : events.filter((e) => !e.isCancelled)),
    [events, showCancelled]
  );

  const rows = useMemo(() => {
    const byRoom = new Map<string, LessonEvent[]>();
    for (const ev of visibleEvents) {
      const list = byRoom.get(ev.roomId) ?? [];
      list.push(ev);
      byRoom.set(ev.roomId, list);
    }

    return rooms
      .filter((r) => byRoom.has(r.id))
      .sort((a, b) => {
        if (a.building !== b.building) {
          return a.building.localeCompare(b.building, 'it', { numeric: true });
        }
        return a.name.localeCompare(b.name, 'it', { numeric: true });
      })
      .map((room) => ({
        room,
        events: byRoom.get(room.id) ?? [],
      }));
  }, [rooms, visibleEvents]);

  const nowPct = useMemo(() => {
    if (!isToday || nowMinutes < START_MIN || nowMinutes > END_MIN) return null;
    return ((nowMinutes - START_MIN) / (END_MIN - START_MIN)) * 100;
  }, [isToday, nowMinutes]);

  if (rows.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-200 bg-white py-14 text-center dark:border-slate-800 dark:bg-slate-900/50">
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
          Nessun impegno da mostrare nella griglia
        </p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-full overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-slate-800/90 dark:bg-slate-900">
      <div className="w-full overflow-x-auto">
        <div className="min-w-[740px]">
          {/* Header Row */}
          <div className="flex border-b border-slate-200/80 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="sticky left-0 z-20 w-24 shrink-0 border-r border-slate-200/80 bg-slate-50 px-2.5 py-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 sm:w-36 sm:px-3.5 sm:text-[11px] dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
              Aula
            </div>
            <div className="flex-1 py-2.5">
              <div className="grid grid-cols-12">
                {HOURS.slice(0, -1).map((h) => (
                  <div
                    key={h}
                    className="border-l border-slate-200/60 pl-1.5 font-mono-num text-[11px] font-medium text-slate-400 first:border-l-0 dark:border-slate-800 dark:text-slate-500"
                  >
                    {String(h).padStart(2, '0')}:00
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Room Lanes */}
          <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
            {rows.map(({ room, events: roomEvents }) => {
              const isFixed = fixedRoomIds.has(room.id);
              return (
                <div key={room.id} className="flex">
                  <button
                    type="button"
                    onClick={() => onSelectRoom(room.id)}
                    className="sticky left-0 z-10 flex w-24 shrink-0 flex-col justify-center border-r border-slate-200/80 bg-white px-2.5 py-2 text-left hover:bg-slate-50 sm:w-36 sm:px-3.5 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800/60"
                  >
                    <span className="flex items-center gap-1 truncate text-xs font-bold text-slate-900 dark:text-white">
                      {isFixed && (
                        <Star className="h-3 w-3 shrink-0 fill-amber-400 text-amber-400" />
                      )}
                      <span className="truncate">{room.shortName}</span>
                    </span>
                    <span className="truncate text-[10px] text-slate-400">
                      {room.building}
                    </span>
                  </button>

                  <div className="relative h-13 flex-1">
                    <div className="pointer-events-none absolute inset-0 grid grid-cols-12">
                      {HOURS.slice(0, -1).map((h) => (
                        <div
                          key={h}
                          className="border-l border-slate-100 first:border-l-0 dark:border-slate-800/60"
                        />
                      ))}
                    </div>

                    {roomEvents.map((ev) => {
                      const s = Math.max(START_MIN, ev.startMinutes);
                      const e = Math.min(END_MIN, ev.endMinutes);
                      if (e <= s) return null;

                      const left = ((s - START_MIN) / (END_MIN - START_MIN)) * 100;
                      const width = ((e - s) / (END_MIN - START_MIN)) * 100;

                      const cls = ev.isCancelled
                        ? 'border-rose-200 bg-rose-50/70 text-rose-500 line-through dark:border-rose-900 dark:bg-rose-950/40'
                        : ev.localKind === 'fixed'
                          ? 'border-amber-300/80 bg-amber-50 text-amber-950 dark:border-amber-500/40 dark:bg-amber-500/20 dark:text-amber-100'
                          : room.category === 'laboratorio'
                            ? 'border-violet-200 bg-violet-50 text-violet-950 hover:bg-violet-100 dark:border-violet-500/40 dark:bg-violet-500/20 dark:text-violet-100'
                            : 'border-indigo-200 bg-indigo-50 text-indigo-950 hover:bg-indigo-100 dark:border-indigo-500/40 dark:bg-indigo-500/20 dark:text-indigo-100';

                      return (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={() => onSelectRoom(room.id)}
                          title={`${ev.startTime}–${ev.endTime} · ${ev.title}${ev.teachers.length ? ` (${ev.teachers.join(', ')})` : ''}`}
                          style={{
                            left: `calc(${left}% + 2px)`,
                            width: `calc(${width}% - 4px)`,
                          }}
                          className={`absolute top-1.5 bottom-1.5 overflow-hidden rounded-lg border px-2 py-0.5 text-left transition-colors ${cls}`}
                        >
                          <div className="truncate text-[11px] font-semibold leading-tight">
                            {ev.title}
                          </div>
                          <div className="truncate text-[10px] opacity-75">
                            {ev.teachers[0] || `${ev.startTime}–${ev.endTime}`}
                          </div>
                        </button>
                      );
                    })}

                    {nowPct !== null && (
                      <div
                        style={{ left: `${nowPct}%` }}
                        className="pointer-events-none absolute top-0 bottom-0 z-10 w-0.5 bg-rose-500"
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
