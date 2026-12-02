import { useCallback, useEffect, useState } from 'react';
import {
  DEFAULT_MAP_STYLE_DARK_URL,
  DEFAULT_MAP_STYLE_LIGHT_URL,
  type AppConfig,
  type AuthStatus,
  type CatalogMug,
  type CatalogMugWithOwnership,
  type CreateMugInput,
  type StatsResponse,
  type UpdateMugInput,
  type UserMug,
} from '@starbucks-mug-tracker/shared';
import {
  BarChart3,
  Coffee,
  Compass,
  Library,
  Lock,
  Map as MapIcon,
  Moon,
  Settings,
  Sun,
} from 'lucide-react';
import { api } from './api/client';
import { CollectionView } from './components/CollectionView';
import { LoginGate } from './components/LoginGate';
import { MapView } from './components/MapView';
import { MugModal, type MugModalPrefill } from './components/MugModal';
import { NearMeView } from './components/NearMeView';
import { SettingsModal } from './components/SettingsModal';
import { StatsView } from './components/StatsView';
import { useTheme } from './hooks/useTheme';

type ActiveTab = 'map' | 'near-me' | 'collection' | 'stats';

export default function App() {
  const { preference, setPreference, resolved: theme, toggleDark } = useTheme();

  const [tab, setTab] = useState<ActiveTab>('map');
  const [config, setConfig] = useState<AppConfig>({
    appTitle: 'Starbucks Mug Tracker',
    authEnabled: false,
    publicReadOnly: true,
    mapStyleLightUrl: DEFAULT_MAP_STYLE_LIGHT_URL,
    mapStyleDarkUrl: DEFAULT_MAP_STYLE_DARK_URL,
  });
  const [auth, setAuth] = useState<AuthStatus>({
    authEnabled: false,
    publicReadOnly: true,
    authenticated: true,
    canEdit: true,
  });

  const [mugs, setMugs] = useState<UserMug[]>([]);
  const [catalog, setCatalog] = useState<CatalogMugWithOwnership[]>([]);
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [booting, setBooting] = useState(true);

  const [mugModalOpen, setMugModalOpen] = useState(false);
  const [editingMug, setEditingMug] = useState<UserMug | null>(null);
  const [modalPrefill, setModalPrefill] = useState<MugModalPrefill | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [nearMeInitialCoords, setNearMeInitialCoords] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 3200);
  }, []);

  const refreshData = useCallback(async () => {
    const [mugsRes, catalogRes, statsRes] = await Promise.all([
      api.getMugs(),
      api.getCatalog(),
      api.getStats(),
    ]);
    setMugs(mugsRes.items);
    setCatalog(catalogRes.items);
    setStats(statsRes);
  }, []);

  const refreshSessionAndData = useCallback(async () => {
    const [cfg, authState] = await Promise.all([api.getConfig(), api.getAuthStatus()]);
    setConfig(cfg);
    setAuth(authState);
    document.title = cfg.appTitle;

    if (!authState.authEnabled || authState.publicReadOnly || authState.authenticated) {
      await refreshData();
    }
  }, [refreshData]);

  useEffect(() => {
    refreshSessionAndData()
      .catch(() => {
        showToast('Failed to load initial data from server.');
      })
      .finally(() => setBooting(false));
  }, [refreshSessionAndData, showToast]);

  const handleCreateMug = async (input: CreateMugInput) => {
    await api.createMug(input);
    await refreshData();
    showToast(`Added ${input.name} (${input.series})`);
  };

  const handleUpdateMug = async (id: string, input: UpdateMugInput) => {
    await api.updateMug(id, input);
    await refreshData();
    showToast('Updated mug');
  };

  const handleDeleteMug = async (mug: UserMug) => {
    await api.deleteMug(mug.id);
    await refreshData();
    showToast(`Removed ${mug.name}`);
  };

  const handleQuickAddCatalog = async (item: CatalogMug) => {
    await api.createMug({
      catalogId: item.id,
      name: item.name,
      level: item.level,
      series: item.series,
      size: item.size,
      countryCode: item.countryCode,
      countryName: item.countryName,
      stateCode: item.stateCode,
      stateName: item.stateName,
      city: item.city,
      latitude: item.latitude,
      longitude: item.longitude,
      quantity: 1,
      acquiredDate: new Date().toISOString().slice(0, 10),
    });
    await refreshData();
    showToast(`Added ${item.name} (${item.series})`);
  };

  if (booting) {
    return (
      <div className="safe-top safe-bottom flex h-[100dvh] items-center justify-center bg-[var(--bg-canvas)] text-sm text-[var(--text-muted)]">
        Brewing your mug map...
      </div>
    );
  }

  if (auth.authEnabled && !auth.publicReadOnly && !auth.authenticated) {
    return <LoginGate appTitle={config.appTitle} onSuccess={refreshSessionAndData} />;
  }

  const navItems: Array<{ id: ActiveTab; label: string; icon: typeof MapIcon }> = [
    { id: 'map', label: 'Map', icon: MapIcon },
    { id: 'near-me', label: 'Near Me', icon: Compass },
    { id: 'collection', label: 'Collection', icon: Library },
    { id: 'stats', label: 'Stats', icon: BarChart3 },
  ];

  return (
    <div className="fixed inset-0 flex h-[100dvh] w-full flex-col overflow-hidden overscroll-none bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Desktop / Top Header */}
      <header className="safe-top z-30 shrink-0 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-xs">
        <div className="flex h-14 items-center justify-between px-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#00704A] text-white shadow-xs">
              <Coffee className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-sm font-extrabold tracking-tight sm:text-base">
                {config.appTitle}
              </h1>
              <div className="hidden text-[11px] text-[var(--text-muted)] sm:block">
                {mugs.length} mugs • {stats?.countriesCount ?? 0} countries
              </div>
            </div>
          </div>

          {/* Desktop Nav */}
          <nav className="hidden items-center gap-1 md:flex" aria-label="Primary navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-testid={`nav-${item.id}`}
                  onClick={() => setTab(item.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${
                    active
                      ? 'bg-[#00704A] text-white'
                      : 'text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            {auth.authEnabled && !auth.authenticated && (
              <button
                type="button"
                data-testid="readonly-unlock-btn"
                onClick={() => setSettingsOpen(true)}
                className="inline-flex items-center gap-1 rounded-xl border border-[#CBA258] bg-[#CBA258]/15 px-2.5 py-1.5 text-xs font-bold text-[#9c7632] dark:text-[#e6c37d]"
              >
                <Lock className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Read-Only • Unlock</span>
              </button>
            )}

            <button
              type="button"
              data-testid="theme-toggle-btn"
              aria-label="Toggle dark mode"
              onClick={toggleDark}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2 text-[var(--text-muted)] hover:border-[#00704A] hover:text-[var(--text-primary)]"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              data-testid="settings-btn"
              aria-label="Open settings and backup"
              onClick={() => setSettingsOpen(true)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2 text-[var(--text-muted)] hover:border-[#00704A] hover:text-[var(--text-primary)]"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main
        className={`relative min-h-0 flex-1 overflow-x-hidden ${
          tab === 'map'
            ? 'overflow-hidden touch-none'
            : 'overflow-y-auto overscroll-contain'
        }`}
      >
        {tab === 'map' && (
          <MapView
            mugs={mugs}
            catalog={catalog}
            config={config}
            theme={theme}
            canEdit={auth.canEdit}
            onEditMug={(m) => {
              setEditingMug(m);
              setModalPrefill(null);
              setMugModalOpen(true);
            }}
            onQuickAddCatalog={handleQuickAddCatalog}
            onOpenAddModal={() => {
              setEditingMug(null);
              setModalPrefill(null);
              setMugModalOpen(true);
            }}
            onJumpToNearMe={(lat, lng) => {
              setNearMeInitialCoords({ lat, lng });
              setTab('near-me');
            }}
          />
        )}

        {tab === 'near-me' && (
          <NearMeView
            canEdit={auth.canEdit}
            initialCoords={nearMeInitialCoords}
            onQuickAddCatalog={handleQuickAddCatalog}
            onAddCustomForLocation={(prefill) => {
              setEditingMug(null);
              setModalPrefill(prefill);
              setMugModalOpen(true);
            }}
          />
        )}

        {tab === 'collection' && (
          <CollectionView
            mugs={mugs}
            catalog={catalog}
            canEdit={auth.canEdit}
            onAddNew={() => {
              setEditingMug(null);
              setModalPrefill(null);
              setMugModalOpen(true);
            }}
            onEditMug={(m) => {
              setEditingMug(m);
              setModalPrefill(null);
              setMugModalOpen(true);
            }}
            onDeleteMug={handleDeleteMug}
            onQuickAddCatalog={handleQuickAddCatalog}
          />
        )}

        {tab === 'stats' && <StatsView stats={stats} />}
      </main>

      {/* Mobile Bottom Nav */}
      <nav
        aria-label="Mobile navigation"
        data-testid="mobile-bottom-nav"
        className="safe-bottom z-30 shrink-0 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur md:hidden"
      >
        <div className="flex h-16 items-center justify-around px-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            const isNearMe = item.id === 'near-me';
            return (
              <button
                key={item.id}
                type="button"
                data-testid={`mobile-nav-${item.id}`}
                onClick={() => setTab(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-xl px-3 py-1.5 text-[11px] font-bold ${
                  isNearMe
                    ? active
                      ? 'bg-[#00704A] text-white shadow'
                      : 'bg-[#00704A]/15 text-[#00704A]'
                    : active
                      ? 'text-[#00704A]'
                      : 'text-[var(--text-muted)]'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modals */}
      {mugModalOpen && (
        <MugModal
          catalog={catalog}
          editingMug={editingMug}
          prefill={modalPrefill}
          onClose={() => setMugModalOpen(false)}
          onSaveNew={handleCreateMug}
          onSaveEdit={handleUpdateMug}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          themePreference={preference}
          onChangeTheme={setPreference}
          auth={auth}
          onAuthChanged={refreshSessionAndData}
          onImportDone={refreshData}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          data-testid="toast-banner"
          className="fixed bottom-20 right-4 z-[1100] rounded-2xl bg-[#1E3932] px-4 py-2.5 text-xs font-semibold text-white shadow-xl md:bottom-5"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
