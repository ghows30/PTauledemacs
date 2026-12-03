import { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  GanttChart,
  LayoutGrid,
  Moon,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Share2,
  Star,
  Sun,
  WifiOff,
  X,
} from 'lucide-react';
import { ChronoScheduleView } from './components/ChronoScheduleView';
import { ManageLocalModal } from './components/ManageLocalModal';
import { RoomDetailSheet } from './components/RoomDetailSheet';
import { RoomsScheduleView } from './components/RoomsScheduleView';
import { SettingsModal } from './components/SettingsModal';
import { TimelineGridView } from './components/TimelineGridView';
import { usePwaInstall } from './hooks/usePwaInstall';
import { useSchedule } from './hooks/useSchedule';
import { useLocalShiftData, useShiftSettings } from './hooks/useShiftStorage';
import { clearScheduleCache } from './services/cinecaApi';
import type { LocalEntry, RoomCategory } from './types';
import {
  addDaysToDateKey,
  formatDateKeyItalian,
  getRomeDateKey,
  getRomeMinutesOfDay,
  getRomeTimeString,
} from './utils/date';
import { mergeScheduleWithLocalEntries } from './utils/localEntries';
import {
  buildConsultationSummaryText,
  computeRoomDaySummaries,
} from './utils/scheduler';

type ActiveTab = 'rooms' | 'chrono' | 'grid';
type CategoryFilter = 'all' | RoomCategory;

export default function App() {
  const [dateKey, setDateKey] = useState<string>(() => getRomeDateKey());
  const [activeTab, setActiveTab] = useState<ActiveTab>('rooms');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [buildingFilter, setBuildingFilter] = useState<string>('ALL');
  const [onlyFixed, setOnlyFixed] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [localModalState, setLocalModalState] = useState<{
    open: boolean;
    tab: 'add' | 'fixed-rooms';
    roomId: string | null;
  }>({ open: false, tab: 'add', roomId: null });
  const [toast, setToast] = useState<string | null>(null);
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);

  const showToast = (msg: string) => setToast(msg);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const { settings, updateSettings } = useShiftSettings();
  const {
    fixedRoomIds,
    localEntries,
    roomNotes,
    toggleFixedRoom,
    addLocalEntry,
    removeLocalEntry,
    setRoomNote,
  } = useLocalShiftData(dateKey);
  const schedule = useSchedule(dateKey);
  const pwa = usePwaInstall();

  const todayKey = getRomeDateKey(now);
  const isToday = dateKey === todayKey;
  const nowMinutes = getRomeMinutesOfDay(now);
  const nowTimeLabel = getRomeTimeString(now);

  const isDarkActive =
    settings.theme === 'dark' ||
    (settings.theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const toggleQuickTheme = () => {
    updateSettings({ theme: isDarkActive ? 'light' : 'dark' });
  };

  // Merge Cineca schedule with local calendar & recurring fixed entries
  const {
    rooms: mergedRooms,
    events: mergedEvents,
    activeLocalRoomIds,
  } = useMemo(
    () => mergeScheduleWithLocalEntries(schedule.rooms, schedule.events, localEntries, dateKey),
    [schedule.rooms, schedule.events, localEntries, dateKey]
  );

  const effectiveFixedRoomIds = useMemo(() => {
    const s = new Set<string>(fixedRoomIds);
    for (const id of activeLocalRoomIds) s.add(id);
    return s;
  }, [fixedRoomIds, activeLocalRoomIds]);

  const pinnedRoomIdSet = useMemo(() => new Set(fixedRoomIds), [fixedRoomIds]);

  useEffect(() => {
    if (onlyFixed && effectiveFixedRoomIds.size === 0) {
      setOnlyFixed(false);
    }
  }, [onlyFixed, effectiveFixedRoomIds.size]);

  const buildings = useMemo(() => {
    const set = new Set<string>();
    for (const r of mergedRooms) {
      if (r.building) set.add(r.building);
    }
    return [...set].sort((a, b) => a.localeCompare(b, 'it', { numeric: true }));
  }, [mergedRooms]);

  useEffect(() => {
    if (buildingFilter !== 'ALL' && buildings.length > 0 && !buildings.includes(buildingFilter)) {
      setBuildingFilter('ALL');
    }
  }, [buildings, buildingFilter]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const { filteredRooms, filteredEvents } = useMemo(() => {
    const baseRooms = mergedRooms.filter((r) => {
      if (onlyFixed && !effectiveFixedRoomIds.has(r.id)) return false;
      if (categoryFilter !== 'all' && r.category !== categoryFilter) return false;
      if (buildingFilter !== 'ALL' && r.building !== buildingFilter) return false;
      return true;
    });

    const baseRoomIds = new Set(baseRooms.map((r) => r.id));
    const baseEvents = mergedEvents.filter((e) => baseRoomIds.has(e.roomId));

    if (!normalizedQuery) {
      return { filteredRooms: baseRooms, filteredEvents: baseEvents };
    }

    const matchingRoomIdsDirect = new Set(
      baseRooms
        .filter(
          (r) =>
            r.name.toLowerCase().includes(normalizedQuery) ||
            r.shortName.toLowerCase().includes(normalizedQuery) ||
            r.building.toLowerCase().includes(normalizedQuery) ||
            r.code.toLowerCase().includes(normalizedQuery)
        )
        .map((r) => r.id)
    );

    const matchingEvents = baseEvents.filter((e) => {
      if (matchingRoomIdsDirect.has(e.roomId)) return true;
      if (e.title.toLowerCase().includes(normalizedQuery)) return true;
      if (e.teachers.some((t) => t.toLowerCase().includes(normalizedQuery))) return true;
      if (e.courses.some((c) => c.toLowerCase().includes(normalizedQuery))) return true;
      if (e.activityType.toLowerCase().includes(normalizedQuery)) return true;
      return false;
    });

    const roomIdsWithMatchingEvents = new Set(matchingEvents.map((e) => e.roomId));
    const matchingRooms = baseRooms.filter(
      (r) => matchingRoomIdsDirect.has(r.id) || roomIdsWithMatchingEvents.has(r.id)
    );

    return { filteredRooms: matchingRooms, filteredEvents: matchingEvents };
  }, [
    mergedRooms,
    mergedEvents,
    onlyFixed,
    effectiveFixedRoomIds,
    categoryFilter,
    buildingFilter,
    normalizedQuery,
  ]);

  const allSummaries = useMemo(
    () => computeRoomDaySummaries(mergedRooms, mergedEvents, isToday, nowMinutes),
    [mergedRooms, mergedEvents, isToday, nowMinutes]
  );

  const filteredSummaries = useMemo(() => {
    const allowedRoomIds = new Set(filteredRooms.map((r) => r.id));
    return allSummaries.filter((s) => allowedRoomIds.has(s.room.id));
  }, [allSummaries, filteredRooms]);

  const selectedRoomSummary = useMemo(
    () => (selectedRoomId ? allSummaries.find((s) => s.room.id === selectedRoomId) ?? null : null),
    [allSummaries, selectedRoomId]
  );

  const quickStats = useMemo(() => {
    const activeRooms = filteredSummaries.filter((s) => s.activeEvents.length > 0).length;
    const inClassNow = filteredSummaries.filter(
      (s) => s.liveStatus === 'in-class' || s.liveStatus === 'closing-soon'
    ).length;
    const lessonsCount = filteredEvents.filter((e) => !e.isCancelled).length;
    return { activeRooms, inClassNow, lessonsCount };
  }, [filteredSummaries, filteredEvents]);

  const handleShareSummary = async () => {
    const text = buildConsultationSummaryText(
      dateKey,
      filteredSummaries,
      roomNotes,
      buildingFilter,
      onlyFixed
    );
    try {
      if (navigator.share) {
        await navigator.share({
          title: `Orario DEMACS — ${formatDateKeyItalian(dateKey, true)}`,
          text,
        });
        return;
      }
    } catch {
      // cancelled or unsupported
    }
    try {
      await navigator.clipboard.writeText(text);
      showToast('Orario copiato negli appunti');
    } catch {
      showToast('Impossibile copiare automaticamente');
    }
  };

  const handleAddLocalEntry = (entry: Omit<LocalEntry, 'id' | 'createdAt'>) => {
    addLocalEntry(entry);
    showToast(entry.kind === 'fixed' ? 'Aula fissa salvata' : 'Aggiunta al calendario');
  };

  const handleRemoveLocalEntry = (entryId: string) => {
    removeLocalEntry(entryId);
    showToast('Voce locale rimossa');
  };

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-clip bg-[#F6F7F9] pb-24 text-slate-900 sm:pb-12 dark:bg-[#0B0F17] dark:text-slate-100">
      {/* Minimal Sticky Top Bar */}
      <header className="pt-safe sticky top-0 z-30 border-b border-slate-200/75 bg-white/85 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0B0F17]/85">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-3 py-2.5 sm:px-4">
          {/* Left: Clean Brand + Time */}
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white dark:bg-indigo-600">
              <CalendarDays className="h-4 w-4" />
            </div>
            <div className="min-w-0 leading-tight">
              <h1 className="truncate text-sm font-bold tracking-tight text-slate-900 sm:text-[15px] dark:text-white">
                DEMACS Aule
              </h1>
              <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                <span
                  className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                    schedule.isOnline ? 'bg-emerald-500' : 'bg-amber-500'
                  }`}
                />
                <span className="font-mono-num">{nowTimeLabel}</span>
                {schedule.fromCache && <span className="truncate">· cache</span>}
              </div>
            </div>
          </div>

          {/* Center (Desktop): Clean Date Stepper */}
          <div className="hidden items-center gap-1.5 sm:flex">
            <div className="flex items-center rounded-xl border border-slate-200/90 bg-slate-50/80 p-0.5 dark:border-slate-800 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setDateKey((d) => addDaysToDateKey(d, -1))}
                aria-label="Giorno precedente"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-white hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <label className="relative cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-white dark:text-slate-200 dark:hover:bg-slate-800">
                <span>{formatDateKeyItalian(dateKey, true)}</span>
                <input
                  type="date"
                  value={dateKey}
                  onChange={(e) => {
                    if (e.target.value) setDateKey(e.target.value);
                  }}
                  aria-label="Seleziona data"
                  className="absolute inset-0 cursor-pointer opacity-0"
                />
              </label>

              <button
                type="button"
                onClick={() => setDateKey((d) => addDaysToDateKey(d, 1))}
                aria-label="Giorno successivo"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-white hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            {!isToday && (
              <button
                type="button"
                onClick={() => setDateKey(todayKey)}
                className="rounded-lg bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-500/20 dark:text-indigo-300"
              >
                Oggi
              </button>
            )}
          </div>

          {/* Right: Fast Action Icons (compact on mobile so nothing clips) */}
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => setLocalModalState({ open: true, tab: 'add', roomId: null })}
              title="Aggiungi aula al calendario o gestisci fisse"
              aria-label="Aggiungi aula o fissa"
              className="inline-flex h-8 w-8 items-center justify-center gap-1 rounded-xl bg-slate-900 text-xs font-semibold text-white transition-colors hover:bg-slate-800 active:scale-95 sm:w-auto sm:px-2.5 dark:bg-indigo-600 dark:hover:bg-indigo-500"
            >
              <Plus className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
              <span className="hidden sm:inline">Aggiungi</span>
            </button>

            <button
              type="button"
              onClick={handleShareSummary}
              title="Copia o condividi orario"
              aria-label="Condividi orario"
              className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <Share2 className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={schedule.refresh}
              disabled={schedule.refreshing}
              title="Aggiorna da Cineca"
              aria-label="Aggiorna orari"
              className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <RefreshCw className={`h-4 w-4 ${schedule.refreshing ? 'animate-spin' : ''}`} />
            </button>

            <button
              type="button"
              onClick={toggleQuickTheme}
              title="Cambia tema"
              aria-label="Cambia tema"
              className="hidden h-8 w-8 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 sm:flex dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              {isDarkActive ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              title="Impostazioni e fonti"
              aria-label="Impostazioni"
              className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Mobile-only compact date bar */}
        <div className="flex items-center justify-between border-t border-slate-100 px-3 py-1.5 sm:hidden dark:border-slate-800/70">
          <button
            type="button"
            onClick={() => setDateKey((d) => addDaysToDateKey(d, -1))}
            aria-label="Giorno precedente"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 active:bg-slate-100 dark:text-slate-400"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <div className="flex min-w-0 items-center gap-2">
            <label className="relative cursor-pointer truncate text-xs font-bold text-slate-900 dark:text-white">
              <span>{formatDateKeyItalian(dateKey, false)}</span>
              <input
                type="date"
                value={dateKey}
                onChange={(e) => {
                  if (e.target.value) setDateKey(e.target.value);
                }}
                aria-label="Seleziona data"
                className="absolute inset-0 cursor-pointer opacity-0"
              />
            </label>
            {!isToday && (
              <button
                type="button"
                onClick={() => setDateKey(todayKey)}
                className="shrink-0 rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300"
              >
                Oggi
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setDateKey((d) => addDaysToDateKey(d, 1))}
            aria-label="Giorno successivo"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 active:bg-slate-100 dark:text-slate-400"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-5xl space-y-3.5 px-3 pt-3.5 sm:space-y-4 sm:px-4 sm:pt-4">
        {/* Offline / Error Banner */}
        {(!schedule.isOnline || schedule.error) && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-200">
            <div className="flex items-center gap-2">
              <WifiOff className="h-4 w-4 shrink-0" />
              <span>{schedule.error || 'Modalità offline: visualizzazione dati in cache.'}</span>
            </div>
            <button
              type="button"
              onClick={schedule.refresh}
              className="shrink-0 font-bold underline"
            >
              Riprova
            </button>
          </div>
        )}

        {/* Row 1: Search + Desktop View Switcher */}
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-md">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cerca aula, docente o materia..."
              className="w-full rounded-xl border border-slate-200/90 bg-white py-2 pr-8 pl-10 text-sm text-slate-900 placeholder:text-slate-400 shadow-[0_1px_2px_rgba(0,0,0,0.02)] focus:border-slate-400 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-white dark:focus:border-slate-600"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Pulisci ricerca"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Desktop View Tabs */}
          <div className="hidden items-center rounded-xl border border-slate-200/80 bg-white p-1 shadow-[0_1px_2px_rgba(0,0,0,0.02)] sm:inline-flex dark:border-slate-800 dark:bg-slate-900">
            {(
              [
                { id: 'rooms', label: 'Per Aula', icon: LayoutGrid },
                { id: 'chrono', label: 'Per Orario', icon: Clock },
                { id: 'grid', label: 'Griglia', icon: GanttChart },
              ] as const
            ).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                  activeTab === id
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Row 2: Single Ultra-Clean Horizontal Filter Pill Strip */}
        <div className="no-scrollbar -mx-3 flex items-center gap-1.5 overflow-x-auto px-3 pb-0.5 sm:mx-0 sm:px-0">
          {/* Category pills */}
          {(
            [
              { id: 'all', label: 'Tutte' },
              { id: 'aula', label: 'Aule' },
              { id: 'laboratorio', label: 'Lab' },
            ] as const
          ).map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(cat.id)}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                categoryFilter === cat.id
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                  : 'bg-white text-slate-600 ring-1 ring-slate-200/90 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-800 dark:hover:bg-slate-800'
              }`}
            >
              {cat.label}
            </button>
          ))}

          {/* Fixed rooms quick toggle */}
          <button
            type="button"
            onClick={() => {
              if (effectiveFixedRoomIds.size === 0) {
                setLocalModalState({ open: true, tab: 'fixed-rooms', roomId: null });
              } else {
                setOnlyFixed((v) => !v);
              }
            }}
            className={`inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
              onlyFixed
                ? 'bg-amber-500 text-white'
                : effectiveFixedRoomIds.size > 0
                  ? 'bg-amber-50 text-amber-800 ring-1 ring-amber-200 hover:bg-amber-100 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30'
                  : 'bg-white text-slate-600 ring-1 ring-slate-200/90 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-800'
            }`}
          >
            <Star
              className={`h-3 w-3 ${onlyFixed || effectiveFixedRoomIds.size > 0 ? 'fill-current' : ''}`}
            />
            Fisse{effectiveFixedRoomIds.size > 0 ? ` (${effectiveFixedRoomIds.size})` : ''}
          </button>

          {buildings.length > 0 && (
            <>
              <span className="mx-1 h-4 w-px shrink-0 bg-slate-200 dark:bg-slate-800" />
              <button
                type="button"
                onClick={() => setBuildingFilter('ALL')}
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  buildingFilter === 'ALL'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-white text-slate-600 ring-1 ring-slate-200/90 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-800'
                }`}
              >
                Tutti i Cubi
              </button>
              {buildings.map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setBuildingFilter(b)}
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                    buildingFilter === b
                      ? 'bg-indigo-600 text-white'
                      : 'bg-white text-slate-600 ring-1 ring-slate-200/90 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-800'
                  }`}
                >
                  {b}
                </button>
              ))}
            </>
          )}
        </div>

        {/* Subtle 1-line summary meta */}
        {!schedule.loading && mergedRooms.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-slate-500 dark:text-slate-400">
            <div>
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {quickStats.activeRooms}
              </span>{' '}
              {quickStats.activeRooms === 1 ? 'aula attiva' : 'aule attive'} ·{' '}
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {quickStats.lessonsCount}
              </span>{' '}
              {quickStats.lessonsCount === 1 ? 'lezione' : 'lezioni'}
              {isToday && quickStats.inClassNow > 0 && (
                <>
                  {' · '}
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                    {quickStats.inClassNow} in corso ora
                  </span>
                </>
              )}
            </div>
            {localEntries.length > 0 && (
              <button
                type="button"
                onClick={() => setLocalModalState({ open: true, tab: 'add', roomId: null })}
                className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
              >
                Gestisci locali ({localEntries.length})
              </button>
            )}
          </div>
        )}

        {/* Loading Skeleton */}
        {schedule.loading && mergedRooms.length === 0 ? (
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-36 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800/60"
              />
            ))}
          </div>
        ) : (
          <>
            {activeTab === 'rooms' && (
              <RoomsScheduleView
                summaries={filteredSummaries}
                fixedRoomIds={pinnedRoomIdSet}
                isToday={isToday}
                nowMinutes={nowMinutes}
                showCancelled={settings.showCancelled}
                onToggleFixedRoom={toggleFixedRoom}
                onSelectRoom={setSelectedRoomId}
                onRemoveLocalEntry={handleRemoveLocalEntry}
                onOpenAddModal={() =>
                  setLocalModalState({ open: true, tab: 'add', roomId: null })
                }
              />
            )}

            {activeTab === 'chrono' && (
              <ChronoScheduleView
                events={filteredEvents}
                fixedRoomIds={effectiveFixedRoomIds}
                isToday={isToday}
                nowMinutes={nowMinutes}
                showCancelled={settings.showCancelled}
                onSelectRoom={setSelectedRoomId}
                onRemoveLocalEntry={handleRemoveLocalEntry}
              />
            )}

            {activeTab === 'grid' && (
              <TimelineGridView
                rooms={filteredRooms}
                events={filteredEvents}
                fixedRoomIds={effectiveFixedRoomIds}
                isToday={isToday}
                nowMinutes={nowMinutes}
                showCancelled={settings.showCancelled}
                onSelectRoom={setSelectedRoomId}
              />
            )}
          </>
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Navigazione mobile"
        className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/80 bg-white/95 px-3 pt-1.5 backdrop-blur-md sm:hidden dark:border-slate-800 dark:bg-[#0B0F17]/95"
      >
        <div className="mx-auto grid max-w-md grid-cols-3 gap-1">
          {(
            [
              { id: 'rooms', label: 'Per Aula', icon: LayoutGrid },
              { id: 'chrono', label: 'Per Orario', icon: Clock },
              { id: 'grid', label: 'Griglia', icon: GanttChart },
            ] as const
          ).map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-semibold transition-colors ${
                  active
                    ? 'text-slate-900 dark:text-white'
                    : 'text-slate-400 dark:text-slate-500'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Room Detail Sheet */}
      <RoomDetailSheet
        summary={selectedRoomSummary}
        roomNote={selectedRoomId ? roomNotes[selectedRoomId] ?? '' : ''}
        isFixedRoom={selectedRoomId ? pinnedRoomIdSet.has(selectedRoomId) : false}
        isToday={isToday}
        nowMinutes={nowMinutes}
        onClose={() => setSelectedRoomId(null)}
        onToggleFixedRoom={toggleFixedRoom}
        onAddEntryForRoom={(roomId) => {
          setSelectedRoomId(null);
          setLocalModalState({ open: true, tab: 'add', roomId });
        }}
        onRemoveLocalEntry={handleRemoveLocalEntry}
        onChangeRoomNote={setRoomNote}
      />

      {/* Local Calendar & Fixed Rooms Modal */}
      <ManageLocalModal
        open={localModalState.open}
        initialTab={localModalState.tab}
        initialRoomId={localModalState.roomId}
        currentDateKey={dateKey}
        cinecaRooms={schedule.rooms}
        fixedRoomIds={fixedRoomIds}
        localEntries={localEntries}
        onClose={() => setLocalModalState((s) => ({ ...s, open: false }))}
        onToggleFixedRoom={toggleFixedRoom}
        onAddEntry={handleAddLocalEntry}
        onRemoveEntry={handleRemoveLocalEntry}
      />

      {/* Streamlined Settings Modal */}
      <SettingsModal
        open={settingsOpen}
        settings={settings}
        canInstall={pwa.canInstall}
        isInstalled={pwa.isInstalled}
        onClose={() => setSettingsOpen(false)}
        onUpdateSettings={updateSettings}
        onInstallPwa={() => void pwa.promptInstall()}
        onClearCache={() => {
          clearScheduleCache();
          schedule.refresh();
          showToast('Cache aggiornata');
        }}
      />

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 sm:bottom-6">
          <div className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-lg dark:bg-white dark:text-slate-950">
            <Check className="h-3.5 w-3.5 text-emerald-400 dark:text-emerald-600" />
            {toast}
          </div>
        </div>
      )}
    </div>
  );
}
