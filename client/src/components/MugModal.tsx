import { useState } from 'react';
import {
  GEO_LEVELS,
  MUG_SERIES,
  MUG_SIZES,
  normalizeText,
  type CatalogMugWithOwnership,
  type CreateMugInput,
  type GeocodeCandidate,
  type GeoLevel,
  type MugSeries,
  type MugSize,
  type UpdateMugInput,
  type UserMug,
} from '@starbucks-mug-tracker/shared';
import { Minus, Plus, Search, X } from 'lucide-react';
import { api } from '../api/client';

export interface MugModalPrefill {
  city?: string | null;
  stateCode?: string | null;
  stateName?: string | null;
  countryCode?: string;
  countryName?: string;
  latitude?: number;
  longitude?: number;
}

interface MugModalProps {
  catalog: CatalogMugWithOwnership[];
  editingMug?: UserMug | null;
  prefill?: MugModalPrefill | null;
  onClose: () => void;
  onSaveNew: (input: CreateMugInput) => Promise<void>;
  onSaveEdit: (id: string, input: UpdateMugInput) => Promise<void>;
}

export function MugModal({
  catalog,
  editingMug,
  prefill,
  onClose,
  onSaveNew,
  onSaveEdit,
}: MugModalProps) {
  const isEditing = Boolean(editingMug);
  const [entryMode, setEntryMode] = useState<'catalog' | 'custom'>(
    isEditing || prefill ? 'custom' : 'catalog',
  );

  // Catalog picker state
  const [catalogSearch, setCatalogSearch] = useState('');
  const [selectedCatalog, setSelectedCatalog] = useState<CatalogMugWithOwnership | null>(null);

  // Form state
  const [name, setName] = useState(editingMug?.name ?? prefill?.city ?? '');
  const [level, setLevel] = useState<GeoLevel>(editingMug?.level ?? 'city');
  const [series, setSeries] = useState<MugSeries>(editingMug?.series ?? 'Discovery Series');
  const [size, setSize] = useState<MugSize>(editingMug?.size ?? '14oz Mug');
  const [countryCode, setCountryCode] = useState(
    editingMug?.countryCode ?? prefill?.countryCode ?? 'US',
  );
  const [countryName, setCountryName] = useState(
    editingMug?.countryName ?? prefill?.countryName ?? 'United States',
  );
  const [stateCode, setStateCode] = useState(editingMug?.stateCode ?? prefill?.stateCode ?? '');
  const [stateName, setStateName] = useState(editingMug?.stateName ?? prefill?.stateName ?? '');
  const [city, setCity] = useState(editingMug?.city ?? prefill?.city ?? '');
  const [latitude, setLatitude] = useState(
    editingMug?.latitude !== undefined
      ? String(editingMug.latitude)
      : prefill?.latitude !== undefined
        ? String(prefill.latitude)
        : '',
  );
  const [longitude, setLongitude] = useState(
    editingMug?.longitude !== undefined
      ? String(editingMug.longitude)
      : prefill?.longitude !== undefined
        ? String(prefill.longitude)
        : '',
  );
  const [quantity, setQuantity] = useState(editingMug?.quantity ?? 1);
  const [acquiredDate, setAcquiredDate] = useState(
    editingMug?.acquiredDate ?? new Date().toISOString().slice(0, 10),
  );
  const [notes, setNotes] = useState(editingMug?.notes ?? '');

  // Geocode helper state
  const [placeQuery, setPlaceQuery] = useState('');
  const [placeResults, setPlaceResults] = useState<GeocodeCandidate[]>([]);
  const [searchingPlace, setSearchingPlace] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const matchingCatalog = catalog
    .filter((c) => {
      const q = normalizeText(catalogSearch);
      if (!q) return true;
      const hay = normalizeText(
        [c.name, c.city, c.stateName, c.countryName, c.series].filter(Boolean).join(' '),
      );
      return hay.includes(q);
    })
    .slice(0, 30);

  const handleSelectCatalogItem = (item: CatalogMugWithOwnership) => {
    setSelectedCatalog(item);
    setName(item.name);
    setLevel(item.level);
    setSeries(item.series);
    setSize(item.size);
    setCountryCode(item.countryCode);
    setCountryName(item.countryName);
    setStateCode(item.stateCode ?? '');
    setStateName(item.stateName ?? '');
    setCity(item.city ?? '');
    setLatitude(String(item.latitude));
    setLongitude(String(item.longitude));
  };

  const handleLookupPlace = async () => {
    const q = placeQuery.trim();
    if (q.length < 2) return;
    setSearchingPlace(true);
    try {
      const res = await api.searchPlaces(q);
      setPlaceResults(res.items);
    } catch {
      setPlaceResults([]);
    } finally {
      setSearchingPlace(false);
    }
  };

  const applyGeocodeCandidate = (c: GeocodeCandidate) => {
    setPlaceResults([]);
    setCountryCode(c.countryCode);
    setCountryName(c.countryName);
    setStateCode(c.stateCode ?? '');
    setStateName(c.stateName ?? '');
    setCity(c.city ?? '');
    setLatitude(String(c.latitude));
    setLongitude(String(c.longitude));
    if (!name.trim()) {
      setName(c.city ?? c.stateName ?? c.countryName);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const latNum = Number(latitude);
    const lngNum = Number(longitude);
    if (!name.trim()) {
      setError('Mug name is required.');
      return;
    }
    if (!countryCode.trim() || !countryName.trim()) {
      setError('Country code and country name are required.');
      return;
    }
    if (!Number.isFinite(latNum) || !Number.isFinite(lngNum)) {
      setError('Valid latitude and longitude coordinates are required (or pick a place above).');
      return;
    }

    setSubmitting(true);
    try {
      if (isEditing && editingMug) {
        await onSaveEdit(editingMug.id, {
          name: name.trim(),
          level,
          series,
          size,
          countryCode: countryCode.trim().toUpperCase(),
          countryName: countryName.trim(),
          stateCode: stateCode.trim() || null,
          stateName: stateName.trim() || null,
          city: city.trim() || null,
          latitude: latNum,
          longitude: lngNum,
          quantity,
          acquiredDate: acquiredDate.trim() || null,
          notes: notes.trim(),
        });
      } else {
        await onSaveNew({
          catalogId: entryMode === 'catalog' && selectedCatalog ? selectedCatalog.id : null,
          name: name.trim(),
          level,
          series,
          size,
          countryCode: countryCode.trim().toUpperCase(),
          countryName: countryName.trim(),
          stateCode: stateCode.trim() || null,
          stateName: stateName.trim() || null,
          city: city.trim() || null,
          latitude: latNum,
          longitude: lngNum,
          quantity,
          acquiredDate: acquiredDate.trim() || null,
          notes: notes.trim(),
        });
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save mug.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-end justify-center bg-black/55 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      data-testid="mug-modal"
    >
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-2xl sm:rounded-3xl">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-[var(--text-primary)]">
            {isEditing ? 'Edit Mug' : 'Add Mug to Collection'}
          </h2>
          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            className="rounded-full p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!isEditing && (
          <div className="mt-3 grid grid-cols-2 gap-2 rounded-2xl bg-[var(--bg-elevated)] p-1">
            <button
              type="button"
              data-testid="modal-mode-catalog"
              onClick={() => setEntryMode('catalog')}
              className={`rounded-xl py-2 text-xs font-bold ${
                entryMode === 'catalog'
                  ? 'bg-[#00704A] text-white shadow-sm'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              Pick from Catalog
            </button>
            <button
              type="button"
              data-testid="modal-mode-custom"
              onClick={() => setEntryMode('custom')}
              className={`rounded-xl py-2 text-xs font-bold ${
                entryMode === 'custom'
                  ? 'bg-[#00704A] text-white shadow-sm'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              Custom Location
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          {entryMode === 'catalog' && !isEditing && (
            <div className="space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  type="text"
                  data-testid="modal-catalog-search"
                  value={catalogSearch}
                  onChange={(e) => setCatalogSearch(e.target.value)}
                  placeholder="Filter starter catalog (e.g., Seattle, Washington, Japan)..."
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-2 pl-9 pr-3 text-sm outline-none focus:border-[#00704A]"
                />
              </div>
              <div className="max-h-40 space-y-1 overflow-y-auto pr-1">
                {matchingCatalog.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={`modal-catalog-option-${item.id}`}
                    onClick={() => handleSelectCatalogItem(item)}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition-colors ${
                      selectedCatalog?.id === item.id
                        ? 'bg-[#00704A] text-white'
                        : 'hover:bg-[var(--bg-elevated)]'
                    }`}
                  >
                    <span className="font-semibold">
                      {item.name} — {item.series}
                    </span>
                    <span className="opacity-75">
                      {item.level} • {item.countryCode}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {entryMode === 'custom' && (
            <div className="space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
              <label className="block text-xs font-semibold text-[var(--text-muted)]">
                Auto-fill Coordinates from Place Search
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={placeQuery}
                  onChange={(e) => setPlaceQuery(e.target.value)}
                  placeholder="Search city, state, or country..."
                  className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm outline-none focus:border-[#00704A]"
                />
                <button
                  type="button"
                  onClick={() => void handleLookupPlace()}
                  disabled={searchingPlace}
                  className="rounded-xl bg-[var(--bg-elevated)] px-3 py-2 text-xs font-bold text-[var(--text-primary)] hover:border-[#00704A]"
                >
                  {searchingPlace ? '...' : 'Find'}
                </button>
              </div>
              {placeResults.length > 0 && (
                <div className="max-h-32 space-y-1 overflow-y-auto pt-1">
                  {placeResults.map((c, idx) => (
                    <button
                      key={`${c.displayName}-${idx}`}
                      type="button"
                      onClick={() => applyGeocodeCandidate(c)}
                      className="block w-full truncate rounded-lg bg-[var(--bg-surface)] px-2.5 py-1.5 text-left text-xs hover:bg-[#00704A]/10"
                    >
                      {c.displayName} ({c.countryCode})
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
                Location / Mug Name *
              </label>
              <input
                type="text"
                data-testid="mug-input-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Seattle, Washington, Japan"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm outline-none focus:border-[#00704A]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
                Geographic Level *
              </label>
              <select
                data-testid="mug-input-level"
                value={level}
                onChange={(e) => setLevel(e.target.value as GeoLevel)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm outline-none focus:border-[#00704A]"
              >
                {GEO_LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {l.charAt(0).toUpperCase() + l.slice(1)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
                Series
              </label>
              <select
                data-testid="mug-input-series"
                value={series}
                onChange={(e) => setSeries(e.target.value as MugSeries)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm outline-none focus:border-[#00704A]"
              >
                {MUG_SERIES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
                Size / Type
              </label>
              <select
                data-testid="mug-input-size"
                value={size}
                onChange={(e) => setSize(e.target.value as MugSize)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm outline-none focus:border-[#00704A]"
              >
                {MUG_SIZES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
                Country Code (ISO) *
              </label>
              <input
                type="text"
                data-testid="mug-input-country-code"
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value.toUpperCase())}
                maxLength={3}
                placeholder="US"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm outline-none focus:border-[#00704A]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
                Country Name *
              </label>
              <input
                type="text"
                data-testid="mug-input-country-name"
                value={countryName}
                onChange={(e) => setCountryName(e.target.value)}
                placeholder="United States"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm outline-none focus:border-[#00704A]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
                State / Province Code
              </label>
              <input
                type="text"
                data-testid="mug-input-state-code"
                value={stateCode}
                onChange={(e) => setStateCode(e.target.value.toUpperCase())}
                placeholder="US-WA"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm outline-none focus:border-[#00704A]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
                State / Province Name
              </label>
              <input
                type="text"
                data-testid="mug-input-state-name"
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                placeholder="Washington"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm outline-none focus:border-[#00704A]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
                Latitude *
              </label>
              <input
                type="number"
                step="any"
                data-testid="mug-input-lat"
                value={latitude}
                onChange={(e) => setLatitude(e.target.value)}
                placeholder="47.6062"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm outline-none focus:border-[#00704A]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
                Longitude *
              </label>
              <input
                type="number"
                step="any"
                data-testid="mug-input-lng"
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
                placeholder="-122.3321"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm outline-none focus:border-[#00704A]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
                Quantity
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2 hover:border-[#00704A]"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span
                  data-testid="mug-input-quantity"
                  className="w-10 text-center text-sm font-bold"
                >
                  {quantity}
                </span>
                <button
                  type="button"
                  data-testid="mug-qty-plus"
                  aria-label="Increase quantity"
                  onClick={() => setQuantity((q) => Math.min(999, q + 1))}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2 hover:border-[#00704A]"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
                Date Acquired
              </label>
              <input
                type="date"
                data-testid="mug-input-date"
                value={acquiredDate}
                onChange={(e) => setAcquiredDate(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm outline-none focus:border-[#00704A]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
              Notes
            </label>
            <textarea
              rows={2}
              data-testid="mug-input-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Trip memory, store location, gifted by..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm outline-none focus:border-[#00704A]"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-300"
            >
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-sm font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              data-testid="mug-save-btn"
              disabled={submitting}
              className="rounded-xl bg-[#00704A] px-5 py-2 text-sm font-bold text-white shadow hover:bg-[#005c3d] disabled:opacity-60"
            >
              {submitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Add to Collection'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
