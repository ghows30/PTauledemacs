import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchDailySchedule, getCachedSchedule } from '../services/cinecaApi';
import type { LessonEvent, Room } from '../types';

export interface ScheduleState {
  rooms: Room[];
  events: LessonEvent[];
  fetchedAt: string | null;
  loading: boolean;
  refreshing: boolean;
  fromCache: boolean;
  error: string | null;
  isOnline: boolean;
}

export function useSchedule(dateKey: string) {
  const [state, setState] = useState<ScheduleState>(() => {
    const cached = getCachedSchedule(dateKey);
    return {
      rooms: cached?.rooms ?? [],
      events: cached?.events ?? [],
      fetchedAt: cached?.fetchedAt ?? null,
      loading: !cached,
      refreshing: false,
      fromCache: Boolean(cached),
      error: null,
      isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
    };
  });

  const activeRequestRef = useRef(0);

  const load = useCallback(
    async (isManualRefresh = false) => {
      const requestId = ++activeRequestRef.current;
      const cached = getCachedSchedule(dateKey);

      setState((prev) => ({
        ...prev,
        rooms: cached?.rooms ?? (prev.rooms.length > 0 && isManualRefresh ? prev.rooms : []),
        events: cached?.events ?? (isManualRefresh ? prev.events : []),
        fetchedAt: cached?.fetchedAt ?? (isManualRefresh ? prev.fetchedAt : null),
        loading: !cached && !isManualRefresh,
        refreshing: Boolean(cached) || isManualRefresh,
        fromCache: Boolean(cached),
        error: null,
      }));

      try {
        const fresh = await fetchDailySchedule(dateKey);
        if (requestId !== activeRequestRef.current) return;
        setState({
          rooms: fresh.rooms,
          events: fresh.events,
          fetchedAt: fresh.fetchedAt,
          loading: false,
          refreshing: false,
          fromCache: false,
          error: null,
          isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
        });
      } catch (err) {
        if (requestId !== activeRequestRef.current) return;
        const message =
          err instanceof Error
            ? err.name === 'AbortError'
              ? 'Timeout connessione verso Cineca UP'
              : err.message
            : 'Errore nel caricamento da Cineca UP';

        setState((prev) => ({
          ...prev,
          loading: false,
          refreshing: false,
          fromCache: Boolean(cached),
          error: cached
            ? `Connessione non disponibile (${message}). Visualizzazione dati in cache.`
            : `Impossibile caricare gli orari (${message}). Verifica la connessione e riprova.`,
          isOnline: typeof navigator !== 'undefined' ? navigator.onLine : false,
        }));
      }
    },
    [dateKey]
  );

  // Load whenever dateKey changes
  useEffect(() => {
    void load(false);
  }, [load]);

  // Auto-refresh every 10 minutes when tab is visible
  useEffect(() => {
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible' && navigator.onLine) {
        void load(true);
      }
    }, 10 * 60 * 1000);
    return () => clearInterval(interval);
  }, [load]);

  // Track online/offline browser events
  useEffect(() => {
    const handleOnline = () => {
      setState((prev) => ({ ...prev, isOnline: true }));
      void load(true);
    };
    const handleOffline = () => {
      setState((prev) => ({ ...prev, isOnline: false }));
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [load]);

  const refresh = useCallback(() => {
    void load(true);
  }, [load]);

  return { ...state, refresh };
}
