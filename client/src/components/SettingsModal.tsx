import { useRef, useState } from 'react';
import type { AuthStatus, ImportMode, ImportResult } from '@starbucks-mug-tracker/shared';
import { Download, Lock, LogOut, Moon, Sun, Monitor, Upload, X } from 'lucide-react';
import { api } from '../api/client';
import type { ThemePreference } from '../hooks/useTheme';

interface SettingsModalProps {
  themePreference: ThemePreference;
  onChangeTheme: (pref: ThemePreference) => void;
  auth: AuthStatus;
  onAuthChanged: () => Promise<void>;
  onImportDone: () => Promise<void>;
  onClose: () => void;
}

export function SettingsModal({
  themePreference,
  onChangeTheme,
  auth,
  onAuthChanged,
  onImportDone,
  onClose,
}: SettingsModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importMode, setImportMode] = useState<ImportMode>('merge');
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    setImportResult(null);
    setImporting(true);
    try {
      const text = await file.text();
      const format = file.name.toLowerCase().endsWith('.csv') ? 'csv' : 'json';
      const result = await api.importData(format, text, importMode);
      setImportResult(result);
      await onImportDone();
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Import failed.');
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      await api.login(password);
      setPassword('');
      await onAuthChanged();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    setAuthLoading(true);
    try {
      await api.logout();
      await onAuthChanged();
    } finally {
      setAuthLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-end justify-center bg-black/55 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      data-testid="settings-modal"
    >
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-2xl sm:rounded-3xl">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[var(--text-primary)]">Settings &amp; Backup</h2>
          <button
            type="button"
            aria-label="Close settings"
            onClick={onClose}
            className="rounded-full p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Appearance */}
        <div className="mt-4 space-y-2">
          <div className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Appearance
          </div>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'light' as const, label: 'Light', icon: Sun },
              { id: 'dark' as const, label: 'Dark', icon: Moon },
              { id: 'system' as const, label: 'System', icon: Monitor },
            ].map((opt) => {
              const Icon = opt.icon;
              return (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`theme-opt-${opt.id}`}
                  onClick={() => onChangeTheme(opt.id)}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-semibold ${
                    themePreference === opt.id
                      ? 'border-[#00704A] bg-[#00704A]/10 text-[#00704A]'
                      : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Export / Import */}
        <div className="mt-5 space-y-3 border-t border-[var(--border-subtle)] pt-4">
          <div className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Export Collection
          </div>
          <div className="grid grid-cols-2 gap-2">
            <a
              href="/api/export/json"
              download
              data-testid="export-json-btn"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[#00704A]"
            >
              <Download className="h-3.5 w-3.5 text-[#00704A]" />
              Export JSON
            </a>
            <a
              href="/api/export/csv"
              download
              data-testid="export-csv-btn"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[#00704A]"
            >
              <Download className="h-3.5 w-3.5 text-[#00704A]" />
              Export CSV
            </a>
          </div>

          {auth.canEdit && (
            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Import JSON / CSV
                </span>
                <select
                  aria-label="Import mode"
                  data-testid="import-mode-select"
                  value={importMode}
                  onChange={(e) => setImportMode(e.target.value as ImportMode)}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 text-xs"
                >
                  <option value="merge">Merge (skip duplicates)</option>
                  <option value="replace">Replace entire shelf</option>
                </select>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept=".json,.csv,application/json,text/csv"
                data-testid="import-file-input"
                onChange={handleFileImport}
                className="hidden"
              />
              <button
                type="button"
                data-testid="import-upload-btn"
                disabled={importing}
                onClick={() => fileInputRef.current?.click()}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#00704A] bg-[#00704A]/5 px-4 py-2.5 text-xs font-semibold text-[#00704A] hover:bg-[#00704A]/10"
              >
                <Upload className="h-4 w-4" />
                {importing ? 'Importing...' : 'Choose .json or .csv File'}
              </button>

              {importResult && (
                <div
                  data-testid="import-result-banner"
                  className="rounded-xl bg-[#00704A]/10 px-3 py-2 text-xs text-[#00704A]"
                >
                  Imported: <strong>{importResult.added}</strong> added,{' '}
                  <strong>{importResult.skipped}</strong> skipped ({importResult.totalAfter} total).
                </div>
              )}

              {importError && (
                <div className="rounded-xl bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-300">
                  {importError}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Admin Auth */}
        {auth.authEnabled && (
          <div className="mt-5 space-y-2 border-t border-[var(--border-subtle)] pt-4">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              <Lock className="h-3.5 w-3.5" />
              Admin Access
            </div>

            {auth.authenticated ? (
              <div className="flex items-center justify-between rounded-xl bg-[#00704A]/10 px-3 py-2.5 text-xs">
                <span className="font-semibold text-[#00704A]">Signed in (edit unlocked)</span>
                <button
                  type="button"
                  data-testid="logout-btn"
                  disabled={authLoading}
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1 font-bold text-red-600 hover:underline dark:text-red-400"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </button>
              </div>
            ) : (
              <form onSubmit={handleLogin} className="space-y-2">
                <div className="flex gap-2">
                  <input
                    type="password"
                    data-testid="settings-password-input"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Admin password"
                    className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm outline-none focus:border-[#00704A]"
                  />
                  <button
                    type="submit"
                    data-testid="settings-login-btn"
                    disabled={authLoading || !password}
                    className="rounded-xl bg-[#00704A] px-4 py-2 text-xs font-bold text-white hover:bg-[#005c3d] disabled:opacity-60"
                  >
                    Unlock
                  </button>
                </div>
                {authError && <p className="text-xs text-red-600 dark:text-red-300">{authError}</p>}
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
