import type { StatsResponse } from '@starbucks-mug-tracker/shared';
import { Award, Coffee, Flag, Globe, MapPin, TrendingUp } from 'lucide-react';

interface StatsViewProps {
  stats: StatsResponse | null;
}

export function StatsView({ stats }: StatsViewProps) {
  if (!stats) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8 text-center text-sm text-[var(--text-muted)]">
        Loading collection stats...
      </div>
    );
  }

  const maxTimeline = Math.max(1, ...stats.timeline.map((t) => t.count));
  const catalogPct =
    stats.catalogProgress.totalCatalogCount > 0
      ? Math.round(
          (stats.catalogProgress.ownedCatalogCount / stats.catalogProgress.totalCatalogCount) * 100,
        )
      : 0;

  return (
    <div
      className="mx-auto max-w-4xl space-y-5 px-4 py-5 pb-24 md:pb-8"
      data-testid="stats-view"
    >
      {/* Top KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div
          data-testid="kpi-total-mugs"
          className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-sm"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)]">
            <span>Total Mugs</span>
            <Coffee className="h-4 w-4 text-[#00704A]" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-[var(--text-primary)]">
            {stats.uniqueMugs}
          </div>
          <div className="mt-0.5 text-xs text-[var(--text-muted)]">
            {stats.totalQuantity} total items incl. duplicates
          </div>
        </div>

        <div
          data-testid="kpi-countries"
          className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-sm"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)]">
            <span>Countries</span>
            <Globe className="h-4 w-4 text-[#00704A]" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-[var(--text-primary)]">
            {stats.countriesCount}
          </div>
          <div className="mt-0.5 text-xs text-[var(--text-muted)]">Across all mug levels</div>
        </div>

        <div
          data-testid="kpi-us-states"
          className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-sm"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)]">
            <span>US States</span>
            <Flag className="h-4 w-4 text-[#2D8A68]" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-[var(--text-primary)]">
            {stats.usStatesCount} / {stats.usStatesTotal}
          </div>
          <div className="mt-0.5 text-xs text-[var(--text-muted)]">
            +{stats.nonUsStatesCount} non-US provinces
          </div>
        </div>

        <div
          data-testid="kpi-cities"
          className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-sm"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)]">
            <span>Cities &amp; Spots</span>
            <MapPin className="h-4 w-4 text-[#CBA258]" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-[var(--text-primary)]">
            {stats.citiesCount}
          </div>
          <div className="mt-0.5 text-xs text-[var(--text-muted)]">Unique city/POI mugs</div>
        </div>
      </div>

      {/* Series & Size Breakdown */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-sm">
          <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
            <Award className="h-4 w-4 text-[#00704A]" />
            Collection by Series
          </div>
          {stats.bySeries.length === 0 ? (
            <p className="mt-3 text-xs text-[var(--text-muted)]">No mugs recorded yet.</p>
          ) : (
            <div className="mt-3 space-y-2.5">
              {stats.bySeries.map((item) => {
                const pct =
                  stats.uniqueMugs > 0
                    ? Math.round((item.uniqueMugs / stats.uniqueMugs) * 100)
                    : 0;
                return (
                  <div key={item.label}>
                    <div className="flex justify-between text-xs font-medium">
                      <span>{item.label}</span>
                      <span className="text-[var(--text-muted)]">
                        {item.uniqueMugs} ({pct}%)
                      </span>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                      <div
                        className="h-full rounded-full bg-[#00704A]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
              <Coffee className="h-4 w-4 text-[#CBA258]" />
              Starter Catalog Progress
            </div>
            <span className="text-xs font-bold text-[#00704A]">{catalogPct}%</span>
          </div>
          <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-[var(--bg-elevated)]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#00704A] to-[#CBA258]"
              style={{ width: `${catalogPct}%` }}
            />
          </div>
          <p className="mt-1.5 text-xs text-[var(--text-muted)]">
            {stats.catalogProgress.ownedCatalogCount} of{' '}
            {stats.catalogProgress.totalCatalogCount} starter catalog mugs collected
          </p>

          <div className="mt-4 space-y-2">
            {stats.catalogProgress.bySeries.map((s) => {
              const pct =
                s.totalCatalogCount > 0
                  ? Math.round((s.ownedCatalogCount / s.totalCatalogCount) * 100)
                  : 0;
              return (
                <div key={s.series} className="flex items-center justify-between text-xs">
                  <span className="font-medium">{s.series}</span>
                  <span className="text-[var(--text-muted)]">
                    {s.ownedCatalogCount} / {s.totalCatalogCount} ({pct}%)
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Top Countries & Size Breakdown */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-sm">
          <h3 className="text-sm font-bold text-[var(--text-primary)]">Top Countries</h3>
          {stats.topCountries.length === 0 ? (
            <p className="mt-3 text-xs text-[var(--text-muted)]">No countries collected yet.</p>
          ) : (
            <div className="mt-3 space-y-2">
              {stats.topCountries.slice(0, 8).map((c) => (
                <div
                  key={c.countryCode}
                  className="flex items-center justify-between rounded-xl bg-[var(--bg-canvas)] px-3 py-2 text-xs"
                >
                  <span className="font-semibold">
                    {c.countryName} ({c.countryCode})
                  </span>
                  <span className="font-bold text-[#00704A]">{c.uniqueMugs} mugs</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-sm">
          <h3 className="text-sm font-bold text-[var(--text-primary)]">By Size &amp; Type</h3>
          {stats.bySize.length === 0 ? (
            <p className="mt-3 text-xs text-[var(--text-muted)]">No sizes recorded yet.</p>
          ) : (
            <div className="mt-3 space-y-2">
              {stats.bySize.map((s) => (
                <div
                  key={s.label}
                  className="flex items-center justify-between rounded-xl bg-[var(--bg-canvas)] px-3 py-2 text-xs"
                >
                  <span className="font-semibold">{s.label}</span>
                  <span className="font-bold text-[var(--text-primary)]">
                    {s.uniqueMugs} ({s.totalQuantity} qty)
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Acquisition Timeline */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-sm">
        <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
          <TrendingUp className="h-4 w-4 text-[#00704A]" />
          Acquisition Timeline
        </div>
        {stats.timeline.length === 0 ? (
          <p className="mt-3 text-xs text-[var(--text-muted)]">
            Add mugs with acquisition dates to see your monthly collection timeline.
          </p>
        ) : (
          <div className="mt-4 flex h-36 items-end gap-2 overflow-x-auto pb-1">
            {stats.timeline.map((point) => {
              const heightPct = Math.max(12, Math.round((point.count / maxTimeline) * 100));
              return (
                <div
                  key={point.month}
                  className="flex min-w-[44px] flex-1 flex-col items-center gap-1"
                >
                  <span className="text-[10px] font-bold text-[var(--text-primary)]">
                    {point.count}
                  </span>
                  <div className="flex h-24 w-full items-end justify-center">
                    <div
                      className="w-6 rounded-t-lg bg-[#00704A]"
                      style={{ height: `${heightPct}%` }}
                      title={`${point.month}: ${point.count} mugs`}
                    />
                  </div>
                  <span className="text-[10px] text-[var(--text-muted)]">{point.month}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
