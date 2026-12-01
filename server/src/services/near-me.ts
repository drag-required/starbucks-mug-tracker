import {
  DEFAULT_NEAR_ME_RADIUS_KM,
  haversineKm,
  kmToMiles,
  normalizeCountryCode,
  normalizeStateCode,
  normalizeText,
  type CatalogMug,
  type DetectedLocation,
  type NearMeResponse,
  type NearbySpot,
  type UserMug,
} from '@starbucks-mug-tracker/shared';
import type { AppDatabase } from '../db/connection.js';
import { mapCatalogRow, mapUserMugRow } from '../db/mappers.js';
import type { GeocodeService } from './geocode.js';

function matchesCity(
  item: { level: string; name: string; city: string | null; countryCode: string; latitude: number; longitude: number },
  loc: DetectedLocation,
): boolean {
  if (item.level !== 'city') return false;
  const normLocCity = normalizeText(loc.city);
  const itemCity = normalizeText(item.city ?? item.name);
  if (normLocCity) {
    return (
      itemCity === normLocCity &&
      normalizeCountryCode(item.countryCode) === normalizeCountryCode(loc.countryCode)
    );
  }
  return haversineKm(loc.latitude, loc.longitude, item.latitude, item.longitude) <= 15;
}

function matchesState(
  item: { level: string; name: string; stateCode: string | null; stateName: string | null; countryCode: string },
  loc: DetectedLocation,
): boolean {
  if (item.level !== 'state') return false;
  const locStateCode = normalizeStateCode(loc.stateCode);
  const itemStateCode = normalizeStateCode(item.stateCode);
  if (locStateCode && itemStateCode && locStateCode === itemStateCode) {
    return true;
  }
  const locStateName = normalizeText(loc.stateName);
  const itemStateName = normalizeText(item.stateName ?? item.name);
  return (
    Boolean(locStateName) &&
    itemStateName === locStateName &&
    normalizeCountryCode(item.countryCode) === normalizeCountryCode(loc.countryCode)
  );
}

function matchesCountry(
  item: { level: string; countryCode: string },
  loc: DetectedLocation,
): boolean {
  if (item.level !== 'country') return false;
  return normalizeCountryCode(item.countryCode) === normalizeCountryCode(loc.countryCode);
}

function filterUnownedCatalog(catalog: CatalogMug[], owned: UserMug[]): CatalogMug[] {
  const ownedCatalogIds = new Set(owned.map((m) => m.catalogId).filter(Boolean));
  const ownedKeys = new Set(
    owned.map((m) => `${m.level}|${normalizeText(m.name)}|${normalizeText(m.series)}`),
  );
  return catalog.filter((c) => {
    if (ownedCatalogIds.has(c.id)) return false;
    const key = `${c.level}|${normalizeText(c.name)}|${normalizeText(c.series)}`;
    return !ownedKeys.has(key);
  });
}

export async function lookupNearMe(
  db: AppDatabase,
  geocodeService: GeocodeService,
  lat: number,
  lng: number,
  radiusKm = DEFAULT_NEAR_ME_RADIUS_KM,
): Promise<NearMeResponse> {
  const detectedLocation = await geocodeService.reverse(lat, lng);
  const userMugs = db.prepare('SELECT * FROM user_mugs ORDER BY name ASC').all().map(mapUserMugRow);
  const catalogMugs = db
    .prepare('SELECT * FROM catalog_mugs ORDER BY name ASC')
    .all()
    .map(mapCatalogRow);

  const cityOwned = userMugs.filter((m) => matchesCity(m, detectedLocation));
  const cityCatalogAll = catalogMugs.filter((c) => matchesCity(c, detectedLocation));
  const cityCatalog = filterUnownedCatalog(cityCatalogAll, cityOwned);

  const stateOwned = userMugs.filter((m) => matchesState(m, detectedLocation));
  const stateCatalogAll = catalogMugs.filter((c) => matchesState(c, detectedLocation));
  const stateCatalog = filterUnownedCatalog(stateCatalogAll, stateOwned);

  const countryOwned = userMugs.filter((m) => matchesCountry(m, detectedLocation));
  const countryCatalogAll = catalogMugs.filter((c) => matchesCountry(c, detectedLocation));
  const countryCatalog = filterUnownedCatalog(countryCatalogAll, countryOwned);

  // Nearby city spots within radiusKm excluding exact city tier matches
  const cityMatchIds = new Set([...cityOwned.map((m) => m.id), ...cityCatalogAll.map((c) => c.id)]);
  const spotMap = new Map<string, NearbySpot>();

  for (const mug of userMugs) {
    if (mug.level !== 'city' || cityMatchIds.has(mug.id)) continue;
    const distKm = haversineKm(lat, lng, mug.latitude, mug.longitude);
    if (distKm > radiusKm) continue;
    const key = `${normalizeText(mug.name)}|${mug.countryCode}`;
    const existing = spotMap.get(key);
    if (existing) {
      existing.owned.push(mug);
      existing.distanceKm = Math.min(existing.distanceKm, distKm);
      existing.distanceMiles = kmToMiles(existing.distanceKm);
    } else {
      spotMap.set(key, {
        distanceKm: Number(distKm.toFixed(1)),
        distanceMiles: Number(kmToMiles(distKm).toFixed(1)),
        mugName: mug.name,
        city: mug.city ?? mug.name,
        stateCode: mug.stateCode,
        countryCode: mug.countryCode,
        owned: [mug],
        availableCatalog: [],
      });
    }
  }

  for (const cat of catalogMugs) {
    if (cat.level !== 'city' || cityMatchIds.has(cat.id)) continue;
    const distKm = haversineKm(lat, lng, cat.latitude, cat.longitude);
    if (distKm > radiusKm) continue;
    const key = `${normalizeText(cat.name)}|${cat.countryCode}`;
    const existing = spotMap.get(key);
    if (existing) {
      const alreadyOwned = existing.owned.some(
        (m) => m.catalogId === cat.id || normalizeText(m.series) === normalizeText(cat.series),
      );
      if (!alreadyOwned) {
        existing.availableCatalog.push(cat);
      }
    } else {
      spotMap.set(key, {
        distanceKm: Number(distKm.toFixed(1)),
        distanceMiles: Number(kmToMiles(distKm).toFixed(1)),
        mugName: cat.name,
        city: cat.city ?? cat.name,
        stateCode: cat.stateCode,
        countryCode: cat.countryCode,
        owned: [],
        availableCatalog: [cat],
      });
    }
  }

  const nearbySpots = [...spotMap.values()]
    .map((s) => ({
      ...s,
      distanceKm: Number(s.distanceKm.toFixed(1)),
      distanceMiles: Number(kmToMiles(s.distanceKm).toFixed(1)),
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm);

  return {
    detectedLocation,
    radiusKm,
    cityTier: {
      level: 'city',
      label: detectedLocation.city ?? cityOwned[0]?.name ?? cityCatalogAll[0]?.name ?? null,
      owned: cityOwned,
      availableCatalog: cityCatalog,
    },
    stateTier: {
      level: 'state',
      label: detectedLocation.stateName ?? detectedLocation.stateCode ?? null,
      owned: stateOwned,
      availableCatalog: stateCatalog,
    },
    countryTier: {
      level: 'country',
      label:
        detectedLocation.countryCode !== 'XX' ? detectedLocation.countryName : null,
      owned: countryOwned,
      availableCatalog: countryCatalog,
    },
    nearbySpots,
  };
}
