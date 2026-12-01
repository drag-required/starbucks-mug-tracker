import { useEffect, useState } from 'react';
import type {
  CatalogMug,
  GeocodeCandidate,
  NearMeResponse,
  NearMeTier,
} from '@starbucks-mug-tracker/shared';
import {
  AlertTriangle,
  CheckCircle2,
  Compass,
  MapPin,
  Navigation,
  Plus,
  Search,
  Sparkles,
} from 'lucide-react';
import { api } from '../api/client';

interface NearMeViewProps {
  canEdit: boolean;
  initialCoords?: { lat: number; lng: number } | null;
  onQuickAddCatalog: (item: CatalogMug) => Promise<void>;
  onAddCustomForLocation: (prefill: {
    city: string | null;
    stateCode: string | null;
    stateName: string | null;
    countryCode: string;
    countryName: string;
    latitude: number;
    longitude: number;
  }) => void;
}

const RADIUS_OPTIONS = [
  { label: '25 mi', km: 40 },
  { label: '50 mi', km: 80 },
  { label: '100 mi', km: 160 },
];

export function NearMeView({
  canEdit,
  initialCoords,
  onQuickAddCatalog,
  onAddCustomForLocation,
}: NearMeViewProps) {
  const [radiusKm, setRadiusKm] = useState(80);
  const [loadingGps, setLoadingGps] = useState(false);
  const [loadingResult, setLoadingResult] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<NearMeResponse | null>(null);
  const [lastCoords, setLastCoords] = useState<{ lat: number; lng: number } | null>(
    initialCoords ?? null,
  );

  const [query, setQuery] = useState('');
  const [candidates, setCandidates] = useState<GeocodeCandidate[]>([]);
  const [searchingPlaces, setSearchingPlaces] = useState(false);
  const [addingId, setAddingId] = useState<string | null>(null);

  const isSecureContext =
    typeof window === 'undefined' ? true : window.isSecureContext !== false;

  const runLookup = async (lat: number, lng: number, km = radiusKm) => {
    setError(null);
    setLoadingResult(true);
    setLastCoords({ lat, lng });
    try {
      const res = await api.nearMe(lat, lng, km);
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to check location.');
    } finally {
      setLoadingResult(false);
    }
  };

  useEffect(() => {
    if (initialCoords) {
      void runLookup(initialCoords.lat, initialCoords.lng, radiusKm);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialCoords]);

  const handleCheckGps = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by this browser. Use place search below.');
      return;
    }
    setError(null);
    setLoadingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLoadingGps(false);
        void runLookup(pos.coords.latitude, pos.coords.longitude, radiusKm);
      },
      (geoErr) => {
        setLoadingGps(false);
        setError(
          geoErr.message ||
            'Unable to read device GPS. Check location permissions or use manual search below.',
        );
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 },
    );
  };

  const handlePlaceSearch = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = query.trim();
    if (trimmed.length < 2) return;
    setSearchingPlaces(true);
    setError(null);
    try {
      const res = await api.searchPlaces(trimmed);
      setCandidates(res.items);
      if (res.items.length === 1) {
        setCandidates([]);
        await runLookup(res.items[0].latitude, res.items[0].longitude, radiusKm);
      } else if (res.items.length === 0) {
        setError(`No matching place found for "${trimmed}". Try a city or state name.`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search failed.');
    } finally {
      setSearchingPlaces(false);
    }
  };

  const handleQuickAdd = async (item: CatalogMug) => {
    setAddingId(item.id);
    try {
      await onQuickAddCatalog(item);
      if (lastCoords) {
        await runLookup(lastCoords.lat, lastCoords.lng, radiusKm);
      }
    } finally {
      setAddingId(null);
    }
  };

  const handleRadiusChange = (km: number) => {
    setRadiusKm(km);
    if (lastCoords) {
      void runLookup(lastCoords.lat, lastCoords.lng, km);
    }
  };

  const renderTierCard = (tier: NearMeTier, title: string, testId: string) => {
    const ownedCount = tier.owned.reduce((sum, m) => sum + m.quantity, 0);
    const hasOwned = tier.owned.length > 0;

    return (
      <div
        key={testId}
        data-testid={testId}
        className={`rounded-2xl border p-4 shadow-sm transition-colors ${
          hasOwned
            ? 'border-[#00704A]/40 bg-[#00704A]/5 dark:bg-[#00704A]/15'
            : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              {title}
            </div>
            <div className="text-lg font-bold text-[var(--text-primary)]">
              {tier.label ?? 'Not detected'}
            </div>
          </div>

          {tier.label && (
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                hasOwned
                  ? 'bg-[#00704A] text-white'
                  : 'bg-[#CBA258]/20 text-[#9c7632] dark:text-[#e6c37d]'
              }`}
            >
              {hasOwned ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  OWNED ({ownedCount})
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" />
                  NOT OWNED YET
                </>
              )}
            </span>
          )}
        </div>

        {tier.owned.length > 0 && (
          <div className="mt-3 space-y-1.5">
            {tier.owned.map((mug) => (
              <div
                key={mug.id}
                className="flex items-center justify-between rounded-xl bg-[var(--bg-surface)] px-3 py-2 text-sm border border-[#00704A]/25"
              >
                <div>
                  <span className="font-semibold text-[var(--text-primary)]">{mug.name}</span>
                  <span className="ml-2 text-xs text-[var(--text-muted)]">
                    {mug.series} • {mug.size}
                  </span>
                </div>
                <span className="text-xs font-bold text-[#00704A]">×{mug.quantity}</span>
              </div>
            ))}
          </div>
        )}

        {tier.availableCatalog.length > 0 && (
          <div className="mt-3 space-y-1.5">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
              Available in Starter Catalog
            </div>
            {tier.availableCatalog.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
              >
                <div>
                  <span className="font-medium text-[var(--text-primary)]">{item.name}</span>
                  <span className="ml-2 text-xs text-[var(--text-muted)]">{item.series}</span>
                </div>
                {canEdit && (
                  <button
                    type="button"
                    data-testid={`quick-add-${item.id}`}
                    disabled={addingId === item.id}
                    onClick={() => void handleQuickAdd(item)}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#00704A] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#005c3d] disabled:opacity-60"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {addingId === item.id ? 'Adding...' : 'I Bought This'}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      className="mx-auto max-w-3xl space-y-5 px-4 py-5 pb-24 md:pb-8"
      data-testid="near-me-view"
    >
      {/* Hero Check Card */}
      <div className="rounded-3xl bg-gradient-to-br from-[#1E3932] to-[#00704A] p-5 text-white shadow-lg">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold tracking-tight">On-the-Go Mug Check</h2>
            <p className="mt-1 text-sm text-white/85">
              Standing in a Starbucks? Check your City, State/Province, Country, and nearby mugs in
              one tap.
            </p>
          </div>
          <Compass className="h-8 w-8 shrink-0 text-[#CBA258]" />
        </div>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            data-testid="near-me-gps-btn"
            onClick={handleCheckGps}
            disabled={loadingGps || loadingResult}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#FAF7F2] px-4 py-3 text-sm font-bold text-[#1E3932] shadow hover:bg-white disabled:opacity-70"
          >
            <Navigation className={`h-4 w-4 text-[#00704A] ${loadingGps ? 'animate-pulse' : ''}`} />
            {loadingGps ? 'Locating...' : 'Check My Current Location'}
          </button>
        </div>

        {!isSecureContext && (
          <div
            data-testid="non-https-warning"
            className="mt-3 flex items-start gap-2 rounded-xl bg-black/25 px-3 py-2 text-xs text-[#FAF7F2]"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#CBA258]" />
            <span>
              Phone browsers require <strong>HTTPS</strong> for GPS (e.g., Caddy, Cloudflare
              Tunnel, or Tailscale Serve). Use the instant place search below over plain HTTP.
            </span>
          </div>
        )}

        {/* Manual City/Place Search Fallback */}
        <form onSubmit={handlePlaceSearch} className="mt-3 flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/60" />
            <input
              type="text"
              data-testid="near-me-search-input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Or search any city, airport, or state (e.g., Seattle, WA)..."
              className="w-full rounded-xl border border-white/20 bg-white/10 py-2.5 pl-9 pr-3 text-sm text-white placeholder:text-white/65 outline-none focus:border-[#CBA258] focus:bg-white/15"
            />
          </div>
          <button
            type="submit"
            data-testid="near-me-search-btn"
            disabled={searchingPlaces || query.trim().length < 2}
            className="rounded-xl bg-[#CBA258] px-4 py-2.5 text-sm font-bold text-[#1E3932] hover:bg-[#d8b16a] disabled:opacity-60"
          >
            {searchingPlaces ? '...' : 'Check'}
          </button>
        </form>

        {candidates.length > 1 && (
          <div className="mt-2 space-y-1 rounded-xl bg-black/25 p-2">
            <div className="px-2 text-[11px] font-semibold uppercase tracking-wide text-white/75">
              Select matching place:
            </div>
            {candidates.map((c, idx) => (
              <button
                key={`${c.displayName}-${idx}`}
                type="button"
                onClick={() => {
                  setCandidates([]);
                  void runLookup(c.latitude, c.longitude, radiusKm);
                }}
                className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs text-white hover:bg-white/15"
              >
                <span className="truncate">{c.displayName}</span>
                <span className="ml-2 shrink-0 text-[10px] text-[#CBA258]">{c.countryCode}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300"
        >
          {error}
        </div>
      )}

      {loadingResult && (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 text-center text-sm text-[var(--text-muted)]">
          Checking your collection for this location...
        </div>
      )}

      {result && !loadingResult && (
        <div className="space-y-4">
          {/* Detected Location Banner */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3">
            <div className="flex items-center gap-2.5">
              <MapPin className="h-5 w-5 text-[#00704A]" />
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                  Detected Location ({result.detectedLocation.source})
                </div>
                <div className="font-bold text-[var(--text-primary)]" data-testid="detected-location-name">
                  {result.detectedLocation.displayName}
                </div>
              </div>
            </div>

            {canEdit && (
              <button
                type="button"
                onClick={() =>
                  onAddCustomForLocation({
                    city: result.detectedLocation.city,
                    stateCode: result.detectedLocation.stateCode,
                    stateName: result.detectedLocation.stateName,
                    countryCode: result.detectedLocation.countryCode,
                    countryName: result.detectedLocation.countryName,
                    latitude: result.detectedLocation.latitude,
                    longitude: result.detectedLocation.longitude,
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#00704A] px-3 py-1.5 text-xs font-semibold text-[#00704A] hover:bg-[#00704A] hover:text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Custom Mug for Here
              </button>
            )}
          </div>

          {/* 3-Tier Cards */}
          <div className="grid gap-3">
            {renderTierCard(result.cityTier, 'City / Local Tier', 'tier-city')}
            {renderTierCard(result.stateTier, 'State / Province Tier', 'tier-state')}
            {renderTierCard(result.countryTier, 'Country Tier', 'tier-country')}
          </div>

          {/* Nearby Cities & Spots */}
          <div
            data-testid="nearby-spots-section"
            className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[var(--text-primary)]">
                  Nearby Cities &amp; Landmarks
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  Spots within {Math.round(result.radiusKm / 1.60934)} miles of this location
                </p>
              </div>
              <div className="flex items-center gap-1 rounded-xl bg-[var(--bg-elevated)] p-1">
                {RADIUS_OPTIONS.map((opt) => (
                  <button
                    key={opt.km}
                    type="button"
                    onClick={() => handleRadiusChange(opt.km)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                      radiusKm === opt.km
                        ? 'bg-[#00704A] text-white'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {result.nearbySpots.length === 0 ? (
              <p className="mt-3 text-xs text-[var(--text-muted)]">
                No other catalog or owned cities within this radius.
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                {result.nearbySpots.map((spot) => {
                  const hasOwned = spot.owned.length > 0;
                  return (
                    <div
                      key={`${spot.mugName}-${spot.countryCode}`}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2.5"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm text-[var(--text-primary)]">
                            {spot.mugName}
                          </span>
                          <span className="text-xs font-medium text-[var(--text-muted)]">
                            {spot.distanceMiles} mi ({spot.distanceKm} km)
                          </span>
                        </div>
                        {hasOwned && (
                          <div className="mt-0.5 text-xs font-semibold text-[#00704A]">
                            Owned: {spot.owned.map((m) => `${m.series} ×${m.quantity}`).join(', ')}
                          </div>
                        )}
                      </div>

                      {canEdit && spot.availableCatalog.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {spot.availableCatalog.slice(0, 2).map((cat) => (
                            <button
                              key={cat.id}
                              type="button"
                              disabled={addingId === cat.id}
                              onClick={() => void handleQuickAdd(cat)}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#00704A] px-2 py-1 text-xs font-semibold text-[#00704A] hover:bg-[#00704A] hover:text-white"
                            >
                              <Plus className="h-3 w-3" />
                              {cat.series}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
