import {
  US_STATES_COUNT,
  type BreakdownItem,
  type CountryRankItem,
  type SeriesProgressItem,
  type StatsResponse,
  type TimelinePoint,
} from '@starbucks-mug-tracker/shared';
import type { AppDatabase } from '../db/connection.js';
import { mapCatalogRow, mapUserMugRow } from '../db/mappers.js';

function buildBreakdown(
  items: Array<{ key: string; quantity: number }>,
): BreakdownItem[] {
  const map = new Map<string, { uniqueMugs: number; totalQuantity: number }>();
  for (const item of items) {
    const existing = map.get(item.key) ?? { uniqueMugs: 0, totalQuantity: 0 };
    existing.uniqueMugs += 1;
    existing.totalQuantity += item.quantity;
    map.set(item.key, existing);
  }
  return [...map.entries()]
    .map(([label, counts]) => ({ label, ...counts }))
    .sort((a, b) => b.uniqueMugs - a.uniqueMugs || a.label.localeCompare(b.label));
}

export function computeStats(db: AppDatabase): StatsResponse {
  const userMugs = db.prepare('SELECT * FROM user_mugs').all().map(mapUserMugRow);
  const catalogMugs = db.prepare('SELECT * FROM catalog_mugs').all().map(mapCatalogRow);

  const totalQuantity = userMugs.reduce((sum, m) => sum + m.quantity, 0);

  const distinctCountries = new Set(userMugs.map((m) => m.countryCode));
  const distinctUsStates = new Set(
    userMugs
      .filter(
        (m) =>
          m.level === 'state' &&
          m.countryCode === 'US' &&
          m.stateCode &&
          m.stateCode !== 'US-DC',
      )
      .map((m) => m.stateCode as string),
  );
  const distinctNonUsStates = new Set(
    userMugs
      .filter((m) => m.level === 'state' && m.countryCode !== 'US')
      .map((m) => m.stateCode ?? `${m.countryCode}:${m.stateName ?? m.name}`),
  );
  const distinctCities = new Set(
    userMugs
      .filter((m) => m.level === 'city')
      .map((m) => `${m.countryCode}:${(m.city ?? m.name).toLowerCase()}`),
  );

  const countryMap = new Map<string, CountryRankItem>();
  for (const mug of userMugs) {
    const existing = countryMap.get(mug.countryCode) ?? {
      countryCode: mug.countryCode,
      countryName: mug.countryName,
      uniqueMugs: 0,
      totalQuantity: 0,
    };
    existing.uniqueMugs += 1;
    existing.totalQuantity += mug.quantity;
    countryMap.set(mug.countryCode, existing);
  }
  const topCountries = [...countryMap.values()].sort(
    (a, b) => b.uniqueMugs - a.uniqueMugs || a.countryName.localeCompare(b.countryName),
  );

  const ownedCatalogIds = new Set(
    userMugs.map((m) => m.catalogId).filter((id): id is string => Boolean(id)),
  );
  const seriesTotalMap = new Map<string, number>();
  const seriesOwnedMap = new Map<string, number>();
  for (const cat of catalogMugs) {
    seriesTotalMap.set(cat.series, (seriesTotalMap.get(cat.series) ?? 0) + 1);
    if (ownedCatalogIds.has(cat.id)) {
      seriesOwnedMap.set(cat.series, (seriesOwnedMap.get(cat.series) ?? 0) + 1);
    }
  }
  const catalogBySeries: SeriesProgressItem[] = [...seriesTotalMap.entries()]
    .map(([series, totalCatalogCount]) => ({
      series,
      ownedCatalogCount: seriesOwnedMap.get(series) ?? 0,
      totalCatalogCount,
    }))
    .sort((a, b) => b.totalCatalogCount - a.totalCatalogCount);

  const timelineMap = new Map<string, { count: number; quantity: number }>();
  for (const mug of userMugs) {
    const dateStr = mug.acquiredDate || mug.createdAt.slice(0, 10);
    const month = dateStr.slice(0, 7);
    if (!/^\d{4}-\d{2}$/.test(month)) continue;
    const existing = timelineMap.get(month) ?? { count: 0, quantity: 0 };
    existing.count += 1;
    existing.quantity += mug.quantity;
    timelineMap.set(month, existing);
  }
  const timeline: TimelinePoint[] = [...timelineMap.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, counts]) => ({ month, ...counts }));

  return {
    uniqueMugs: userMugs.length,
    totalQuantity,
    countriesCount: distinctCountries.size,
    usStatesCount: distinctUsStates.size,
    usStatesTotal: US_STATES_COUNT,
    nonUsStatesCount: distinctNonUsStates.size,
    citiesCount: distinctCities.size,
    byLevel: buildBreakdown(userMugs.map((m) => ({ key: m.level, quantity: m.quantity }))),
    bySeries: buildBreakdown(userMugs.map((m) => ({ key: m.series, quantity: m.quantity }))),
    bySize: buildBreakdown(userMugs.map((m) => ({ key: m.size, quantity: m.quantity }))),
    topCountries,
    catalogProgress: {
      ownedCatalogCount: catalogMugs.filter((c) => ownedCatalogIds.has(c.id)).length,
      totalCatalogCount: catalogMugs.length,
      bySeries: catalogBySeries,
    },
    timeline,
  };
}
