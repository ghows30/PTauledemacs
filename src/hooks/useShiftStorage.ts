import { useCallback, useEffect, useState } from 'react';
import type { LocalEntry, ShiftSettings } from '../types';

const SETTINGS_KEY = 'demacs_pt_settings_v1';
const FIXED_ROOMS_KEY = 'demacs_pt_fixed_rooms_v1';
const LOCAL_ENTRIES_KEY = 'demacs_pt_local_entries_v1';
const NOTES_PREFIX = 'demacs_pt_notes_v1_';

export const DEFAULT_SETTINGS: ShiftSettings = {
  openLeadMinutes: 15,
  midGapCloseMinutes: 0,
  theme: 'system',
  showCancelled: true,
};

function readSettings(): ShiftSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<ShiftSettings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function readFixedRoomIds(): string[] {
  try {
    const raw = localStorage.getItem(FIXED_ROOMS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function readLocalEntries(): LocalEntry[] {
  try {
    const raw = localStorage.getItem(LOCAL_ENTRIES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as LocalEntry[]) : [];
  } catch {
    return [];
  }
}

function readRoomNotes(dateKey: string): Record<string, string> {
  try {
    const raw = localStorage.getItem(`${NOTES_PREFIX}${dateKey}`);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, string>;
  } catch {
    return {};
  }
}

export function useShiftSettings() {
  const [settings, setSettingsState] = useState<ShiftSettings>(readSettings);

  const updateSettings = useCallback((patch: Partial<ShiftSettings>) => {
    setSettingsState((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia('(prefers-color-scheme: dark)');

    const applyTheme = () => {
      const shouldDark =
        settings.theme === 'dark' || (settings.theme === 'system' && media.matches);
      root.classList.toggle('dark', shouldDark);
    };

    applyTheme();
    media.addEventListener('change', applyTheme);
    return () => media.removeEventListener('change', applyTheme);
  }, [settings.theme]);

  return { settings, updateSettings };
}

export function useLocalShiftData(dateKey: string) {
  const [fixedRoomIds, setFixedRoomIds] = useState<string[]>(readFixedRoomIds);
  const [localEntries, setLocalEntries] = useState<LocalEntry[]>(readLocalEntries);
  const [roomNotes, setRoomNotes] = useState<Record<string, string>>(() => readRoomNotes(dateKey));

  useEffect(() => {
    setRoomNotes(readRoomNotes(dateKey));
  }, [dateKey]);

  const toggleFixedRoom = useCallback((roomId: string) => {
    setFixedRoomIds((prev) => {
      const exists = prev.includes(roomId);
      const next = exists ? prev.filter((id) => id !== roomId) : [...prev, roomId];
      try {
        localStorage.setItem(FIXED_ROOMS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const addLocalEntry = useCallback((entry: Omit<LocalEntry, 'id' | 'createdAt'>) => {
    const newEntry: LocalEntry = {
      ...entry,
      id: `local_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
    };
    setLocalEntries((prev) => {
      const next = [newEntry, ...prev];
      try {
        localStorage.setItem(LOCAL_ENTRIES_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
    return newEntry;
  }, []);

  const removeLocalEntry = useCallback((entryId: string) => {
    setLocalEntries((prev) => {
      const next = prev.filter((e) => e.id !== entryId);
      try {
        localStorage.setItem(LOCAL_ENTRIES_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const setRoomNote = useCallback(
    (roomId: string, note: string) => {
      setRoomNotes((prev) => {
        const next = { ...prev };
        if (note.trim().length === 0) {
          delete next[roomId];
        } else {
          next[roomId] = note;
        }
        try {
          localStorage.setItem(`${NOTES_PREFIX}${dateKey}`, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    },
    [dateKey]
  );

  return {
    fixedRoomIds,
    localEntries,
    roomNotes,
    toggleFixedRoom,
    addLocalEntry,
    removeLocalEntry,
    setRoomNote,
  };
}
