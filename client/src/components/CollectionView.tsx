import { useMemo, useState } from 'react';
import {
  GEO_LEVELS,
  MUG_SERIES,
  MUG_SIZES,
  normalizeText,
  type CatalogMugWithOwnership,
  type GeoLevel,
  type UserMug,
} from '@starbucks-mug-tracker/shared';
import { Check, Coffee, Edit3, Globe, MapPin, Plus, Search, Trash2 } from 'lucide-react';

interface CollectionViewProps {
  mugs: UserMug[];
  catalog: CatalogMugWithOwnership[];
  canEdit: boolean;
  onAddNew: () => void;
  onEditMug: (mug: UserMug) => void;
  onDeleteMug: (mug: UserMug) => Promise<void>;
  onQuickAddCatalog: (item: CatalogMugWithOwnership) => Promise<void>;
}

export function CollectionView({
  mugs,
  catalog,
  canEdit,
  onAddNew,
  onEditMug,
  onDeleteMug,
  onQuickAddCatalog,
}: CollectionViewProps) {
  const [subTab, setSubTab] = useState<'owned' | 'catalog'>('owned');
  const [search, setSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState<string>('');
  const [seriesFilter, setSeriesFilter] = useState<string>('');
  const [sizeFilter, setSizeFilter] = useState<string>('');
  const [sortBy, setSortBy] = useState<'recent' | 'name' | 'country'>('recent');
  const [addingCatalogId, setAddingCatalogId] = useState<string | null>(null);

  const normQuery = normalizeText(search);

  const filteredMugs = useMemo(() => {
    const list = mugs.filter((m) => {
      if (levelFilter && m.level !== levelFilter) return false;
      if (seriesFilter && m.series !== seriesFilter) return false;
      if (sizeFilter && m.size !== sizeFilter) return false;
      if (normQuery) {
        const hay = normalizeText(
          [m.name, m.city, m.stateName, m.stateCode, m.countryName, m.countryCode, m.series, m.notes]
            .filter(Boolean)
            .join(' '),
        );
        if (!hay.includes(normQuery)) return false;
      }
      return true;
    });

    if (sortBy === 'name') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    if (sortBy === 'country') {
      return [...list].sort(
        (a, b) => a.countryName.localeCompare(b.countryName) || a.name.localeCompare(b.name),
      );
    }
    return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [mugs, levelFilter, seriesFilter, sizeFilter, normQuery, sortBy]);

  const filteredCatalog = useMemo(() => {
    return catalog.filter((c) => {
      if (levelFilter && c.level !== levelFilter) return false;
      if (seriesFilter && c.series !== seriesFilter) return false;
      if (normQuery) {
        const hay = normalizeText(
          [c.name, c.city, c.stateName, c.stateCode, c.countryName, c.countryCode, c.series]
            .filter(Boolean)
            .join(' '),
        );
        if (!hay.includes(normQuery)) return false;
      }
      return true;
    });
  }, [catalog, levelFilter, seriesFilter, normQuery]);

  const levelBadge = (level: GeoLevel) => {
    if (level === 'country') return 'bg-[#00704A]/15 text-[#00704A]';
    if (level === 'state') return 'bg-[#2D8A68]/15 text-[#2D8A68]';
    return 'bg-[#CBA258]/20 text-[#9c7632] dark:text-[#e6c37d]';
  };

  const handleQuickAdd = async (item: CatalogMugWithOwnership) => {
    setAddingCatalogId(item.id);
    try {
      await onQuickAddCatalog(item);
    } finally {
      setAddingCatalogId(null);
    }
  };

  return (
    <div
      className="mx-auto max-w-5xl space-y-4 px-4 py-5 pb-24 md:pb-8"
      data-testid="collection-view"
    >
      {/* Header & Sub-tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1">
          <button
            type="button"
            data-testid="tab-my-collection"
            onClick={() => setSubTab('owned')}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
              subTab === 'owned'
                ? 'bg-[#00704A] text-white'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            My Collection ({mugs.length})
          </button>
          <button
            type="button"
            data-testid="tab-browse-catalog"
            onClick={() => setSubTab('catalog')}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
              subTab === 'catalog'
                ? 'bg-[#00704A] text-white'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            Browse Catalog ({catalog.length})
          </button>
        </div>

        {canEdit && (
          <button
            type="button"
            data-testid="collection-add-btn"
            onClick={onAddNew}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#00704A] px-4 py-2.5 text-sm font-semibold text-white shadow hover:bg-[#005c3d]"
          >
            <Plus className="h-4 w-4" />
            Add Mug
          </button>
        )}
      </div>

      {/* Filters Bar */}
      <div className="grid gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            data-testid="collection-search-input"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search city, state, country, notes..."
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-2 pl-9 pr-3 text-sm text-[var(--text-primary)] outline-none focus:border-[#00704A]"
          />
        </div>

        <select
          aria-label="Filter by level"
          data-testid="collection-level-filter"
          value={levelFilter}
          onChange={(e) => setLevelFilter(e.target.value)}
          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[#00704A]"
        >
          <option value="">All Levels</option>
          {GEO_LEVELS.map((l) => (
            <option key={l} value={l}>
              {l.charAt(0).toUpperCase() + l.slice(1)}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by series"
          data-testid="collection-series-filter"
          value={seriesFilter}
          onChange={(e) => setSeriesFilter(e.target.value)}
          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[#00704A]"
        >
          <option value="">All Series</option>
          {MUG_SERIES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        {subTab === 'owned' ? (
          <div className="flex gap-2">
            <select
              aria-label="Filter by size"
              value={sizeFilter}
              onChange={(e) => setSizeFilter(e.target.value)}
              className="w-1/2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[#00704A]"
            >
              <option value="">All Sizes</option>
              {MUG_SIZES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <select
              aria-label="Sort mugs"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'recent' | 'name' | 'country')}
              className="w-1/2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[#00704A]"
            >
              <option value="recent">Newest</option>
              <option value="name">Name</option>
              <option value="country">Country</option>
            </select>
          </div>
        ) : (
          <div className="flex items-center justify-end text-xs text-[var(--text-muted)]">
            Showing {filteredCatalog.length} catalog mugs
          </div>
        )}
      </div>

      {/* Owned List */}
      {subTab === 'owned' && (
        <>
          {filteredMugs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center">
              <Coffee className="mx-auto h-10 w-10 text-[#00704A]/70" />
              <h3 className="mt-3 text-base font-bold text-[var(--text-primary)]">
                {mugs.length === 0 ? 'Your mug shelf is empty' : 'No mugs match your filters'}
              </h3>
              <p className="mt-1 text-sm text-[var(--text-muted)]">
                {mugs.length === 0
                  ? 'Add your first mug from the Starter Catalog or create a custom location.'
                  : 'Try clearing your search or series filter.'}
              </p>
              {mugs.length === 0 && canEdit && (
                <div className="mt-4 flex justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSubTab('catalog')}
                    className="rounded-xl border border-[#00704A] px-4 py-2 text-sm font-semibold text-[#00704A] hover:bg-[#00704A]/10"
                  >
                    Browse Catalog
                  </button>
                  <button
                    type="button"
                    onClick={onAddNew}
                    className="rounded-xl bg-[#00704A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#005c3d]"
                  >
                    Add Custom Mug
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {filteredMugs.map((mug) => (
                <div
                  key={mug.id}
                  data-testid={`mug-card-${mug.id}`}
                  className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-sm"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${levelBadge(
                            mug.level,
                          )}`}
                        >
                          {mug.level}
                        </span>
                        <h3 className="mt-1.5 text-base font-bold text-[var(--text-primary)]">
                          {mug.name}
                        </h3>
                      </div>
                      <span className="rounded-xl bg-[var(--bg-elevated)] px-2.5 py-1 text-xs font-bold text-[var(--text-primary)]">
                        ×{mug.quantity}
                      </span>
                    </div>

                    <div className="mt-1 flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                      {mug.level === 'country' ? (
                        <Globe className="h-3.5 w-3.5 shrink-0" />
                      ) : (
                        <MapPin className="h-3.5 w-3.5 shrink-0" />
                      )}
                      <span>
                        {[mug.stateName, mug.countryName].filter(Boolean).join(', ')}
                      </span>
                    </div>

                    <div className="mt-2.5 flex flex-wrap gap-1.5 text-xs">
                      <span className="rounded-lg bg-[var(--bg-elevated)] px-2 py-0.5 font-medium text-[var(--text-primary)]">
                        {mug.series}
                      </span>
                      <span className="rounded-lg bg-[var(--bg-elevated)] px-2 py-0.5 text-[var(--text-muted)]">
                        {mug.size}
                      </span>
                      {mug.acquiredDate && (
                        <span className="rounded-lg bg-[var(--bg-elevated)] px-2 py-0.5 text-[var(--text-muted)]">
                          {mug.acquiredDate}
                        </span>
                      )}
                    </div>

                    {mug.notes && (
                      <p className="mt-2 text-xs italic text-[var(--text-muted)]">
                        &ldquo;{mug.notes}&rdquo;
                      </p>
                    )}
                  </div>

                  {canEdit && (
                    <div className="mt-3 flex items-center justify-end gap-2 border-t border-[var(--border-subtle)] pt-2.5">
                      <button
                        type="button"
                        data-testid={`edit-mug-${mug.id}`}
                        onClick={() => onEditMug(mug)}
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        data-testid={`delete-mug-${mug.id}`}
                        onClick={() => void onDeleteMug(mug)}
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-red-600 hover:bg-red-500/10 dark:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Catalog List */}
      {subTab === 'catalog' && (
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredCatalog.map((item) => (
            <div
              key={item.id}
              data-testid={`catalog-card-${item.id}`}
              className={`flex items-center justify-between gap-2 rounded-2xl border p-3.5 ${
                item.ownedCount > 0
                  ? 'border-[#00704A]/40 bg-[#00704A]/5 dark:bg-[#00704A]/15'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${levelBadge(
                      item.level,
                    )}`}
                  >
                    {item.level}
                  </span>
                  <span className="truncate text-[11px] font-medium text-[var(--text-muted)]">
                    {item.series}
                  </span>
                </div>
                <div className="mt-1 truncate font-bold text-sm text-[var(--text-primary)]">
                  {item.name}
                </div>
                <div className="truncate text-xs text-[var(--text-muted)]">
                  {[item.stateName, item.countryName].filter(Boolean).join(', ')}
                </div>
              </div>

              <div className="shrink-0">
                {item.ownedCount > 0 ? (
                  <span className="inline-flex items-center gap-1 rounded-xl bg-[#00704A] px-2.5 py-1.5 text-xs font-bold text-white">
                    <Check className="h-3.5 w-3.5" />
                    Owned ({item.ownedCount})
                  </span>
                ) : canEdit ? (
                  <button
                    type="button"
                    data-testid={`catalog-add-${item.id}`}
                    disabled={addingCatalogId === item.id}
                    onClick={() => void handleQuickAdd(item)}
                    className="inline-flex items-center gap-1 rounded-xl border border-[#00704A] px-3 py-1.5 text-xs font-semibold text-[#00704A] hover:bg-[#00704A] hover:text-white disabled:opacity-60"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add
                  </button>
                ) : (
                  <span className="text-xs text-[var(--text-muted)]">Unowned</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
