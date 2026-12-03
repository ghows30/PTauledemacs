import { Building2, FlaskConical, DoorOpen } from 'lucide-react';
import type { LiveRoomStatus, RoomCategory } from '../types';

export function CategoryBadge({ category }: { category: RoomCategory }) {
  if (category === 'laboratorio') {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-violet-100 px-1.5 py-0.5 text-[11px] font-semibold text-violet-700 dark:bg-violet-500/20 dark:text-violet-300">
        <FlaskConical className="h-3 w-3" />
        Lab
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-sky-100 px-1.5 py-0.5 text-[11px] font-semibold text-sky-700 dark:bg-sky-500/20 dark:text-sky-300">
      <DoorOpen className="h-3 w-3" />
      Aula
    </span>
  );
}

export function BuildingBadge({ building }: { building: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
      <Building2 className="h-3 w-3 text-slate-400 dark:text-slate-500" />
      {building}
    </span>
  );
}

export function ActivityBadge({ code, label }: { code: string; label: string }) {
  const upper = code.toUpperCase();
  let cls = 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300';
  if (upper === 'FIX') {
    cls = 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300';
  } else if (upper === 'LOC') {
    cls = 'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-300';
  } else if (upper === 'EX' || upper === 'PRF') {
    cls = 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300';
  } else if (upper === 'LAB') {
    cls = 'bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300';
  } else if (upper === 'ESE') {
    cls = 'bg-cyan-100 text-cyan-800 dark:bg-cyan-500/20 dark:text-cyan-300';
  } else if (upper === 'SEM') {
    cls = 'bg-fuchsia-100 text-fuchsia-700 dark:bg-fuchsia-500/20 dark:text-fuchsia-300';
  }
  return (
    <span className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[11px] font-medium ${cls}`}>
      {label}
    </span>
  );
}

export function LiveStatusPill({
  status,
  minutesToNextChange,
  isToday,
}: {
  status: LiveRoomStatus;
  minutesToNextChange: number | null;
  isToday: boolean;
}) {
  if (!isToday) {
    if (status === 'free') {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
          <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
          Libera
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
        <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
        Programmata
      </span>
    );
  }

  switch (status) {
    case 'in-class':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
          In lezione
        </span>
      );
    case 'opening-soon':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
          <span className="h-2 w-2 animate-pulse rounded-full bg-amber-500" />
          Apre tra {minutesToNextChange ?? 0}m
        </span>
      );
    case 'closing-soon':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-800 dark:bg-rose-500/20 dark:text-rose-300">
          <span className="h-2 w-2 animate-pulse rounded-full bg-rose-500" />
          Chiude tra {minutesToNextChange ?? 0}m
        </span>
      );
    case 'break':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 px-2.5 py-0.5 text-xs font-semibold text-sky-800 dark:bg-sky-500/20 dark:text-sky-300">
          <span className="h-1.5 w-1.5 rounded-full bg-sky-500" />
          In pausa
        </span>
      );
    case 'upcoming':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
          <span className="h-1.5 w-1.5 rounded-full bg-indigo-400" />
          Più tardi
        </span>
      );
    case 'finished':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-400">
          <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
          Finita
        </span>
      );
    case 'free':
    default:
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
          <span className="h-1.5 w-1.5 rounded-full bg-slate-300 dark:bg-slate-600" />
          Libera oggi
        </span>
      );
  }
}
