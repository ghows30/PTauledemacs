import { useEffect } from 'react';
import {
  Download,
  ExternalLink,
  Monitor,
  Moon,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { DEMACS_CALENDARS } from '../services/cinecaApi';
import type { ShiftSettings } from '../types';

interface SettingsModalProps {
  open: boolean;
  settings: ShiftSettings;
  canInstall: boolean;
  isInstalled: boolean;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<ShiftSettings>) => void;
  onInstallPwa: () => void;
  onClearCache: () => void;
}

export function SettingsModal({
  open,
  settings,
  canInstall,
  isInstalled,
  onClose,
  onUpdateSettings,
  onInstallPwa,
  onClearCache,
}: SettingsModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Impostazioni"
    >
      <div
        className="flex max-h-[88vh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl dark:bg-slate-900 dark:ring-1 dark:ring-slate-800"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Impostazioni
            </h2>
            <p className="text-xs text-slate-400">DEMACS · Università della Calabria</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Chiudi impostazioni"
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4 pb-safe">
          {canInstall && (
            <div className="flex items-center justify-between gap-3 rounded-2xl bg-slate-900 p-4 text-white dark:bg-indigo-600">
              <div>
                <div className="text-sm font-bold">Installa come App</div>
                <div className="text-xs opacity-80">
                  Accesso immediato dalla schermata Home.
                </div>
              </div>
              <button
                type="button"
                onClick={onInstallPwa}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-bold text-slate-900"
              >
                <Download className="h-3.5 w-3.5" />
                Installa
              </button>
            </div>
          )}

          {!canInstall && !isInstalled && (
            <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
              Su iPhone (Safari): <em>Condividi → Aggiungi a schermata Home</em>. Su Android
              (Chrome): <em>Menu → Installa app</em>.
            </div>
          )}

          {/* Cancelled Events Toggle */}
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-sm font-semibold text-slate-900 dark:text-white">
                Mostra lezioni annullate
              </div>
              <div className="text-xs text-slate-400">
                Visualizza barrate eventuali lezioni sospese su Cineca.
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.showCancelled}
              onClick={() => onUpdateSettings({ showCancelled: !settings.showCancelled })}
              className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors ${
                settings.showCancelled ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`mt-0.5 inline-block h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
                  settings.showCancelled ? 'translate-x-5.5' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>

          {/* Theme */}
          <div className="space-y-2">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Aspetto
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'system', label: 'Sistema', icon: Monitor },
                  { id: 'light', label: 'Chiaro', icon: Sun },
                  { id: 'dark', label: 'Scuro', icon: Moon },
                ] as const
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => onUpdateSettings({ theme: id })}
                  className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition-all ${
                    settings.theme === id
                      ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Official Sources */}
          <div className="space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Calendari ufficiali Cineca UP
            </div>
            <div className="space-y-1.5">
              {DEMACS_CALENDARS.map((cal) => (
                <a
                  key={cal.id}
                  href={cal.publicUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <span>{cal.label}</span>
                  <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
                </a>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              onClearCache();
              onClose();
            }}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-slate-800 dark:text-rose-400 dark:hover:bg-rose-950/30"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Svuota cache offline
          </button>
        </div>
      </div>
    </div>
  );
}
