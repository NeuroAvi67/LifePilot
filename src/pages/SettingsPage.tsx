import { useRef, useState } from 'react';
import { Download, Moon, RotateCcw, Sun, Trash2, Upload } from 'lucide-react';
import type { AppPreferences, LifepilotState, UserProfile } from '../types/lifepilot';
import { isSupabaseConfigured } from '../services/supabaseClient';
import { ConfirmDialog } from '../components/ConfirmDialog';

interface SettingsPageProps {
  state: LifepilotState;
  onUpdateProfile: (patch: Partial<Pick<UserProfile, 'fullName' | 'email' | 'focusArea'>>) => void;
  onUpdatePreferences: (patch: Partial<AppPreferences>) => void;
  onExportBackup: () => void;
  onImportBackup: (rawJson: string) => boolean;
  onLoadSampleData: () => void;
  onClearAllData: () => void;
}

export function SettingsPage({
  state,
  onUpdateProfile,
  onUpdatePreferences,
  onExportBackup,
  onImportBackup,
  onLoadSampleData,
  onClearAllData,
}: SettingsPageProps) {
  const [fullName, setFullName] = useState(state.user.fullName);
  const [email, setEmail] = useState(state.user.email);
  const [focusArea, setFocusArea] = useState(state.user.focusArea);
  const [confirmClear, setConfirmClear] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleProfileSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      fullName: fullName.trim() || state.user.fullName,
      email: email.trim() || state.user.email,
      focusArea: focusArea.trim(),
    });
  };

  const handleImportChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    onImportBackup(text);
    e.target.value = '';
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--lp-text)]">Settings</h1>
        <p className="text-sm text-[var(--lp-text-muted)]">
          Manage profile details, theme appearance, decision defaults, and local/cloud data.
        </p>
      </div>

      {/* Account Profile */}
      <section className="rounded-xl lp-surface p-6">
        <h2 className="text-base font-semibold text-[var(--lp-text)]">Account profile</h2>
        <p className="text-xs text-[var(--lp-text-muted)] mt-0.5">
          Stored locally in this browser unless Supabase authentication is configured.
        </p>
        <form onSubmit={handleProfileSave} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="set-name" className="block text-xs font-medium text-[var(--lp-text)] mb-1.5">
                Full name
              </label>
              <input
                id="set-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface-elevated)] px-3.5 py-2 text-sm text-[var(--lp-text)] lp-focus"
              />
            </div>
            <div>
              <label htmlFor="set-email" className="block text-xs font-medium text-[var(--lp-text)] mb-1.5">
                Email address
              </label>
              <input
                id="set-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface-elevated)] px-3.5 py-2 text-sm text-[var(--lp-text)] lp-focus"
              />
            </div>
          </div>
          <div>
            <label htmlFor="set-focus" className="block text-xs font-medium text-[var(--lp-text)] mb-1.5">
              Primary focus area
            </label>
            <input
              id="set-focus"
              type="text"
              value={focusArea}
              onChange={(e) => setFocusArea(e.target.value)}
              className="w-full rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface-elevated)] px-3.5 py-2 text-sm text-[var(--lp-text)] lp-focus"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg lp-gradient-brand px-4 py-2 text-sm font-medium text-white hover:opacity-95"
          >
            Save Profile
          </button>
        </form>
      </section>

      {/* Appearance & Preferences */}
      <section className="rounded-xl lp-surface p-6 space-y-5">
        <div>
          <h2 className="text-base font-semibold text-[var(--lp-text)]">Theme & preferences</h2>
          <p className="text-xs text-[var(--lp-text-muted)] mt-0.5">
            Customize appearance and default Decision Lab criteria presets.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[var(--lp-border)]">
          <div>
            <div className="text-sm font-medium text-[var(--lp-text)]">Color theme</div>
            <div className="text-xs text-[var(--lp-text-muted)]">
              Switch between deep navy dark mode and clean light mode.
            </div>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[var(--lp-surface-elevated)] border border-[var(--lp-border)]">
            <button
              type="button"
              onClick={() => onUpdatePreferences({ theme: 'dark' })}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                state.preferences.theme === 'dark'
                  ? 'bg-blue-600 text-white'
                  : 'text-[var(--lp-text-muted)] hover:text-[var(--lp-text)]'
              }`}
            >
              <Moon className="h-3.5 w-3.5" />
              <span>Dark</span>
            </button>
            <button
              type="button"
              onClick={() => onUpdatePreferences({ theme: 'light' })}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                state.preferences.theme === 'light'
                  ? 'bg-blue-600 text-white'
                  : 'text-[var(--lp-text-muted)] hover:text-[var(--lp-text)]'
              }`}
            >
              <Sun className="h-3.5 w-3.5" />
              <span>Light</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[var(--lp-border)]">
          <div>
            <label htmlFor="pref-preset" className="text-sm font-medium text-[var(--lp-text)] block">
              Default criteria preset
            </label>
            <div className="text-xs text-[var(--lp-text-muted)]">
              Applied automatically whenever you create a new problem.
            </div>
          </div>
          <select
            id="pref-preset"
            value={state.preferences.defaultCriteriaPreset}
            onChange={(e) =>
              onUpdatePreferences({
                defaultCriteriaPreset: e.target.value as AppPreferences['defaultCriteriaPreset'],
              })
            }
            className="rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface-elevated)] px-3 py-2 text-xs font-medium text-[var(--lp-text)]"
          >
            <option value="balanced">Balanced (Impact / Cost / Effort)</option>
            <option value="budget-focused">Budget-focused</option>
            <option value="speed-focused">Speed-focused</option>
          </select>
        </div>

        <div className="flex items-center justify-between gap-4 pt-3 border-t border-[var(--lp-border)]">
          <div>
            <div className="text-sm font-medium text-[var(--lp-text)]">
              Confirm destructive actions
            </div>
            <div className="text-xs text-[var(--lp-text-muted)]">
              Show a confirmation dialog before deleting problems, solutions, or plans.
            </div>
          </div>
          <input
            type="checkbox"
            aria-label="Confirm destructive actions"
            checked={state.preferences.confirmDeletes}
            onChange={(e) => onUpdatePreferences({ confirmDeletes: e.target.checked })}
            className="h-4 w-4 accent-blue-600"
          />
        </div>
      </section>

      {/* Cloud & Data Management */}
      <section className="rounded-xl lp-surface p-6 space-y-5">
        <div>
          <h2 className="text-base font-semibold text-[var(--lp-text)]">
            Data management & cloud sync
          </h2>
          <p className="text-xs text-[var(--lp-text-muted)] mt-0.5 leading-relaxed">
            Storage mode:{' '}
            <span className="font-medium text-[var(--lp-text)]">
              {isSupabaseConfigured
                ? 'Supabase environment detected'
                : 'Browser local storage (offline-ready)'}
            </span>
            . PostgreSQL migrations, RLS policies, and setup instructions are included in{' '}
            <span className="font-mono text-[11px]">supabase/migrations/</span> and{' '}
            <span className="font-mono text-[11px]">SETUP.md</span>.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 pt-2">
          <button
            type="button"
            onClick={onExportBackup}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface-elevated)] px-3.5 py-2 text-xs font-medium text-[var(--lp-text)] hover:opacity-90"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export JSON Backup</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface-elevated)] px-3.5 py-2 text-xs font-medium text-[var(--lp-text)] hover:opacity-90"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Import JSON Backup</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={handleImportChange}
          />

          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--lp-border)] px-3.5 py-2 text-xs font-medium text-[var(--lp-text)] hover:bg-[var(--lp-surface-elevated)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Load Sample Data</span>
          </button>

          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 px-3.5 py-2 text-xs font-medium text-rose-500 hover:bg-rose-500/10"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Clear All Data</span>
          </button>
        </div>
      </section>

      <ConfirmDialog
        open={confirmReset}
        title="Load sample workspace?"
        description="This replaces your current browser records with the editable LIFEPILOT example scenarios."
        confirmLabel="Load Samples"
        destructive={false}
        onConfirm={onLoadSampleData}
        onCancel={() => setConfirmReset(false)}
      />

      <ConfirmDialog
        open={confirmClear}
        title="Clear all workspace data?"
        description="This permanently removes all problems, solutions, decisions, plans, tasks, and outcomes stored in this browser. Export a JSON backup first if you want to keep them."
        confirmLabel="Clear Everything"
        onConfirm={onClearAllData}
        onCancel={() => setConfirmClear(false)}
      />
    </div>
  );
}
