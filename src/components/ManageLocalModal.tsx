import { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  CalendarDays,
  CalendarPlus,
  Clock,
  Plus,
  Repeat,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import type { LocalEntry, LocalEntryKind, Room, RoomCategory } from '../types';
import { formatDateKeyItalian } from '../utils/date';
import {
  WEEKDAY_OPTIONS,
  formatWeekdaysShort,
  parseHHMMToMinutes,
} from '../utils/localEntries';
import { BuildingBadge } from './Badges';

type ModalTab = 'add' | 'fixed-rooms';

const CUSTOM_ROOM_VALUE = '__CUSTOM__';
const KNOWN_CUBI = ['Cubo 16C', 'Cubo 30A', 'Cubo 30B', 'Cubo 31A', 'Cubo 31B', 'Altro edificio'];

interface ManageLocalModalProps {
  open: boolean;
  initialTab?: ModalTab;
  initialRoomId?: string | null;
  currentDateKey: string;
  cinecaRooms: Room[];
  fixedRoomIds: string[];
  localEntries: LocalEntry[];
  onClose: () => void;
  onToggleFixedRoom: (roomId: string) => void;
  onAddEntry: (entry: Omit<LocalEntry, 'id' | 'createdAt'>) => void;
  onRemoveEntry: (entryId: string) => void;
}

export function ManageLocalModal({
  open,
  initialTab = 'add',
  initialRoomId = null,
  currentDateKey,
  cinecaRooms,
  fixedRoomIds,
  localEntries,
  onClose,
  onToggleFixedRoom,
  onAddEntry,
  onRemoveEntry,
}: ManageLocalModalProps) {
  const [tab, setTab] = useState<ModalTab>(initialTab);
  const [kind, setKind] = useState<LocalEntryKind>('date');
  const [selectedDateKey, setSelectedDateKey] = useState<string>(currentDateKey);
  const [weekdays, setWeekdays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [roomSelection, setRoomSelection] = useState<string>(CUSTOM_ROOM_VALUE);
  const [customRoomName, setCustomRoomName] = useState<string>('');
  const [customBuilding, setCustomBuilding] = useState<string>('Cubo 31A');
  const [customCategory, setCustomCategory] = useState<RoomCategory>('aula');
  const [startTime, setStartTime] = useState<string>('08:30');
  const [endTime, setEndTime] = useState<string>('13:30');
  const [title, setTitle] = useState<string>('');
  const [teacher, setTeacher] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setTab(initialTab);
    setSelectedDateKey(currentDateKey);
    if (initialRoomId && cinecaRooms.some((r) => r.id === initialRoomId)) {
      setRoomSelection(initialRoomId);
    } else if (cinecaRooms.length > 0) {
      setRoomSelection(cinecaRooms[0].id);
    } else {
      setRoomSelection(CUSTOM_ROOM_VALUE);
    }
    setFormError(null);
  }, [open, initialTab, initialRoomId, currentDateKey, cinecaRooms]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const roomsByBuilding = useMemo(() => {
    const map = new Map<string, Room[]>();
    for (const r of cinecaRooms) {
      const list = map.get(r.building) ?? [];
      list.push(r);
      map.set(r.building, list);
    }
    return [...map.entries()]
      .sort(([a], [b]) => a.localeCompare(b, 'it', { numeric: true }))
      .map(([building, list]) => ({
        building,
        rooms: list.sort((a, b) => a.name.localeCompare(b.name, 'it', { numeric: true })),
      }));
  }, [cinecaRooms]);

  const fixedSet = useMemo(() => new Set(fixedRoomIds), [fixedRoomIds]);

  const toggleWeekday = (day: number) => {
    setWeekdays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort((a, b) => a - b)
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const isCustom = roomSelection === CUSTOM_ROOM_VALUE;
    const chosenRoom = isCustom ? null : cinecaRooms.find((r) => r.id === roomSelection) ?? null;

    if (isCustom && customRoomName.trim().length === 0) {
      setFormError("Inserisci il nome dell'aula o sala personalizzata.");
      return;
    }

    if (kind === 'fixed' && weekdays.length === 0) {
      setFormError('Seleziona almeno un giorno della settimana per la regola fissa.');
      return;
    }

    const startMin = parseHHMMToMinutes(startTime);
    const endMin = parseHHMMToMinutes(endTime);
    if (endMin <= startMin) {
      setFormError("L'orario di chiusura deve essere successivo all'orario di apertura.");
      return;
    }

    onAddEntry({
      kind,
      dateKey: kind === 'date' ? selectedDateKey : undefined,
      weekdays: kind === 'fixed' ? weekdays : undefined,
      roomId: chosenRoom ? chosenRoom.id : null,
      customRoomName: isCustom ? customRoomName.trim() : undefined,
      building: chosenRoom ? chosenRoom.building : customBuilding,
      category: chosenRoom ? chosenRoom.category : customCategory,
      startTime,
      endTime,
      title: title.trim() || (kind === 'fixed' ? 'Apertura fissa' : 'Apertura extra'),
      teacher: teacher.trim() || undefined,
    });

    // Reset text fields for easy consecutive additions
    setTitle('');
    setTeacher('');
    if (isCustom) setCustomRoomName('');
  };

  if (!open) return null;

  const isCustomSelected = roomSelection === CUSTOM_ROOM_VALUE;

  const resolveEntryRoomName = (entry: LocalEntry): string => {
    if (entry.roomId) {
      const found = cinecaRooms.find((r) => r.id === entry.roomId);
      if (found) return found.shortName;
    }
    return entry.customRoomName || 'Aula personalizzata';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/55 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Gestione aule locali e fisse"
    >
      <div
        className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl dark:bg-slate-900 dark:ring-1 dark:ring-slate-800"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              Aule Locali &amp; Aule Fisse
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Salvato in locale su questo dispositivo
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Chiudi"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Tabs */}
        <div className="border-b border-slate-200 px-5 py-2.5 dark:border-slate-800">
          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-slate-800/80">
            <button
              type="button"
              onClick={() => setTab('add')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-all ${
                tab === 'add'
                  ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-950 dark:text-indigo-300'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <CalendarPlus className="h-3.5 w-3.5" />
              Aggiungi apertura ({localEntries.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('fixed-rooms')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-all ${
                tab === 'fixed-rooms'
                  ? 'bg-white text-amber-700 shadow-xs dark:bg-slate-950 dark:text-amber-300'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <Star className="h-3.5 w-3.5" />
              Le mie aule fisse ({fixedRoomIds.length})
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4 pb-safe">
          {tab === 'add' ? (
            <>
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Mode: One-off date vs Fixed recurring */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setKind('date')}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold transition-all ${
                      kind === 'date'
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-500/20 dark:text-indigo-200'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400'
                    }`}
                  >
                    <CalendarDays className="h-4 w-4" />
                    Nel calendario (1 giorno)
                  </button>
                  <button
                    type="button"
                    onClick={() => setKind('fixed')}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold transition-all ${
                      kind === 'fixed'
                        ? 'border-amber-500 bg-amber-50 text-amber-800 dark:border-amber-400 dark:bg-amber-500/20 dark:text-amber-200'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400'
                    }`}
                  >
                    <Repeat className="h-4 w-4" />
                    Fissa ricorrente
                  </button>
                </div>

                {/* Date OR Weekdays */}
                {kind === 'date' ? (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="local-date"
                      className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                    >
                      Giorno
                    </label>
                    <input
                      id="local-date"
                      type="date"
                      value={selectedDateKey}
                      onChange={(e) => setSelectedDateKey(e.target.value)}
                      required
                      className="min-w-0 w-full max-w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <span className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Giorni della settimana
                    </span>
                    <div className="grid grid-cols-6 gap-1.5">
                      {WEEKDAY_OPTIONS.map((day) => {
                        const active = weekdays.includes(day.value);
                        return (
                          <button
                            key={day.value}
                            type="button"
                            onClick={() => toggleWeekday(day.value)}
                            className={`rounded-xl py-2 text-xs font-bold transition-all ${
                              active
                                ? 'bg-amber-500 text-white shadow-xs'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400'
                            }`}
                          >
                            {day.short}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Room selector */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="local-room"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                  >
                    Aula o Laboratorio
                  </label>
                  <select
                    id="local-room"
                    value={roomSelection}
                    onChange={(e) => setRoomSelection(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    {roomsByBuilding.map((group) => (
                      <optgroup key={group.building} label={group.building}>
                        {group.rooms.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name} ({r.category === 'laboratorio' ? 'Lab' : 'Aula'})
                          </option>
                        ))}
                      </optgroup>
                    ))}
                    <option value={CUSTOM_ROOM_VALUE}>
                      + Altra aula / sala non in elenco...
                    </option>
                  </select>
                </div>

                {/* Custom Room Extra Fields */}
                {isCustomSelected && (
                  <div className="space-y-3 rounded-2xl border border-indigo-200/80 bg-indigo-50/40 p-3.5 dark:border-indigo-500/30 dark:bg-indigo-950/20">
                    <div className="space-y-1">
                      <label
                        htmlFor="custom-room-name"
                        className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                      >
                        Nome aula / sala
                      </label>
                      <input
                        id="custom-room-name"
                        type="text"
                        value={customRoomName}
                        onChange={(e) => setCustomRoomName(e.target.value)}
                        placeholder="Es. Sala Studio 31B, Aula Seminari..."
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="space-y-1">
                        <label
                          htmlFor="custom-building"
                          className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                        >
                          Cubo / Edificio
                        </label>
                        <select
                          id="custom-building"
                          value={customBuilding}
                          onChange={(e) => setCustomBuilding(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        >
                          {KNOWN_CUBI.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="space-y-1">
                        <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                          Tipo
                        </span>
                        <div className="grid grid-cols-2 gap-1 rounded-xl bg-white p-1 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-700">
                          <button
                            type="button"
                            onClick={() => setCustomCategory('aula')}
                            className={`rounded-lg py-1 text-xs font-bold ${
                              customCategory === 'aula'
                                ? 'bg-indigo-600 text-white'
                                : 'text-slate-600 dark:text-slate-400'
                            }`}
                          >
                            Aula
                          </button>
                          <button
                            type="button"
                            onClick={() => setCustomCategory('laboratorio')}
                            className={`rounded-lg py-1 text-xs font-bold ${
                              customCategory === 'laboratorio'
                                ? 'bg-violet-600 text-white'
                                : 'text-slate-600 dark:text-slate-400'
                            }`}
                          >
                            Lab
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Time range */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="min-w-0 space-y-1">
                    <label
                      htmlFor="local-start"
                      className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                    >
                      Orario inizio
                    </label>
                    <input
                      id="local-start"
                      type="time"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      required
                      className="min-w-0 w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 font-mono-num text-sm font-semibold text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <label
                      htmlFor="local-end"
                      className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                    >
                      Orario fine
                    </label>
                    <input
                      id="local-end"
                      type="time"
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                      required
                      className="min-w-0 w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 font-mono-num text-sm font-semibold text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                </div>

                {/* Title & Teacher */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label
                      htmlFor="local-title"
                      className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                    >
                      Attività / Motivo
                    </label>
                    <input
                      id="local-title"
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder={
                        kind === 'fixed'
                          ? 'Es. Apertura fissa sala studio'
                          : 'Es. Esame, Seminario, Tutorato...'
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label
                      htmlFor="local-teacher"
                      className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                    >
                      Docente / Referente (opz.)
                    </label>
                    <input
                      id="local-teacher"
                      type="text"
                      value={teacher}
                      onChange={(e) => setTeacher(e.target.value)}
                      placeholder="Es. Prof. Rossi"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                </div>

                {formError && (
                  <div className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
                    {formError}
                  </div>
                )}

                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-indigo-700 active:scale-[0.99]"
                >
                  <Plus className="h-4 w-4" />
                  {kind === 'fixed'
                    ? 'Salva apertura fissa ricorrente'
                    : 'Aggiungi al calendario locale'}
                </button>
              </form>

              {/* Saved Local Entries List */}
              {localEntries.length > 0 && (
                <div className="space-y-2 border-t border-slate-200 pt-4 dark:border-slate-800">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Aperture aggiunte in locale ({localEntries.length})
                  </h3>
                  <div className="space-y-2">
                    {localEntries.map((entry) => (
                      <div
                        key={entry.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/90 bg-slate-50/70 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-800/50"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                                entry.kind === 'fixed'
                                  ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                                  : 'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-300'
                              }`}
                            >
                              {entry.kind === 'fixed'
                                ? formatWeekdaysShort(entry.weekdays)
                                : entry.dateKey
                                  ? formatDateKeyItalian(entry.dateKey, true)
                                  : 'Data'}
                            </span>
                            <span className="text-sm font-bold text-slate-900 dark:text-white">
                              {resolveEntryRoomName(entry)}
                            </span>
                            <BuildingBadge building={entry.building} />
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                            <span className="inline-flex items-center gap-1 font-mono-num font-semibold">
                              <Clock className="h-3 w-3" />
                              {entry.startTime}–{entry.endTime}
                            </span>
                            <span className="truncate">· {entry.title}</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveEntry(entry.id)}
                          aria-label="Rimuovi apertura locale"
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-rose-500 hover:bg-rose-100 dark:hover:bg-rose-500/20"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            /* TAB 2: PINNED FIXED ROOMS SELECTOR */
            <div className="space-y-4">
              <div className="rounded-xl bg-amber-50/90 p-3 text-xs text-amber-900 dark:bg-amber-500/15 dark:text-amber-200">
                Seleziona le aule o laboratori che segui abitualmente nel tuo turno. Potrai poi
                filtrare tutto con un solo tocco usando{' '}
                <strong>★ Le mie fisse</strong> nella barra principale.
              </div>

              {roomsByBuilding.map((group) => (
                <div key={group.building} className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
                    <Building2 className="h-3.5 w-3.5 text-indigo-500" />
                    {group.building}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {group.rooms.map((r) => {
                      const active = fixedSet.has(r.id);
                      return (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => onToggleFixedRoom(r.id)}
                          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-all active:scale-95 ${
                            active
                              ? 'border-amber-400 bg-amber-50 text-amber-900 shadow-2xs dark:border-amber-500/50 dark:bg-amber-500/20 dark:text-amber-200'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-300'
                          }`}
                        >
                          <Star
                            className={`h-3.5 w-3.5 ${
                              active ? 'fill-amber-400 text-amber-400' : 'text-slate-400'
                            }`}
                          />
                          <span>{r.shortName}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
