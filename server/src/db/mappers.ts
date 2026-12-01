import {
  GEO_LEVELS,
  MUG_SERIES,
  MUG_SIZES,
  normalizeCountryCode,
  normalizeStateCode,
  type CatalogMug,
  type CreateMugInput,
  type GeoLevel,
  type MugSeries,
  type MugSize,
  type UpdateMugInput,
  type UserMug,
} from '@starbucks-mug-tracker/shared';
import { toPlain } from './connection.js';

export interface CatalogRow {
  id: string;
  name: string;
  level: string;
  series: string;
  size: string;
  country_code: string;
  country_name: string;
  state_code: string | null;
  state_name: string | null;
  city: string | null;
  latitude: number;
  longitude: number;
  release_year: number | null;
}

export interface UserMugRow {
  id: string;
  catalog_id: string | null;
  name: string;
  level: string;
  series: string;
  size: string;
  country_code: string;
  country_name: string;
  state_code: string | null;
  state_name: string | null;
  city: string | null;
  latitude: number;
  longitude: number;
  quantity: number;
  acquired_date: string | null;
  notes: string;
  created_at: string;
  updated_at: string;
}

export function mapCatalogRow(raw: unknown): CatalogMug {
  const row = toPlain<CatalogRow>(raw);
  if (!row) throw new Error('Invalid catalog row');
  return {
    id: row.id,
    name: row.name,
    level: row.level as GeoLevel,
    series: row.series as MugSeries,
    size: row.size as MugSize,
    countryCode: row.country_code,
    countryName: row.country_name,
    stateCode: row.state_code,
    stateName: row.state_name,
    city: row.city,
    latitude: row.latitude,
    longitude: row.longitude,
    releaseYear: row.release_year,
  };
}

export function mapUserMugRow(raw: unknown): UserMug {
  const row = toPlain<UserMugRow>(raw);
  if (!row) throw new Error('Invalid user mug row');
  return {
    id: row.id,
    catalogId: row.catalog_id,
    name: row.name,
    level: row.level as GeoLevel,
    series: row.series as MugSeries,
    size: row.size as MugSize,
    countryCode: row.country_code,
    countryName: row.country_name,
    stateCode: row.state_code,
    stateName: row.state_name,
    city: row.city,
    latitude: row.latitude,
    longitude: row.longitude,
    quantity: row.quantity,
    acquiredDate: row.acquired_date,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function isValidLatLng(lat: unknown, lng: unknown): boolean {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

export function validateCreateMug(body: unknown): { ok: true; data: CreateMugInput } | { ok: false; error: string } {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'Request body must be a JSON object.' };
  }
  const b = body as Record<string, unknown>;
  const name = typeof b.name === 'string' ? b.name.trim() : '';
  if (!name) return { ok: false, error: 'Mug name is required.' };

  const level = b.level as GeoLevel;
  if (!GEO_LEVELS.includes(level)) {
    return { ok: false, error: `level must be one of: ${GEO_LEVELS.join(', ')}` };
  }

  const series = (typeof b.series === 'string' && b.series.trim() ? b.series.trim() : 'Discovery Series') as MugSeries;
  if (!MUG_SERIES.includes(series)) {
    return { ok: false, error: `series must be one of: ${MUG_SERIES.join(', ')}` };
  }

  const size = (typeof b.size === 'string' && b.size.trim() ? b.size.trim() : '14oz Mug') as MugSize;
  if (!MUG_SIZES.includes(size)) {
    return { ok: false, error: `size must be one of: ${MUG_SIZES.join(', ')}` };
  }

  const countryCode = normalizeCountryCode(typeof b.countryCode === 'string' ? b.countryCode : '');
  const countryName = typeof b.countryName === 'string' ? b.countryName.trim() : '';
  if (!countryCode || countryCode.length < 2 || countryCode.length > 3) {
    return { ok: false, error: 'Valid ISO countryCode is required (e.g., US, JP).' };
  }
  if (!countryName) {
    return { ok: false, error: 'countryName is required.' };
  }

  const latitude = Number(b.latitude);
  const longitude = Number(b.longitude);
  if (!isValidLatLng(latitude, longitude)) {
    return { ok: false, error: 'Valid latitude (-90..90) and longitude (-180..180) are required.' };
  }

  const quantity = b.quantity === undefined ? 1 : Number(b.quantity);
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 999) {
    return { ok: false, error: 'quantity must be an integer between 1 and 999.' };
  }

  const acquiredDate =
    typeof b.acquiredDate === 'string' && b.acquiredDate.trim() ? b.acquiredDate.trim() : null;
  if (acquiredDate && !/^\d{4}-\d{2}-\d{2}$/.test(acquiredDate)) {
    return { ok: false, error: 'acquiredDate must be YYYY-MM-DD.' };
  }

  return {
    ok: true,
    data: {
      catalogId: typeof b.catalogId === 'string' && b.catalogId.trim() ? b.catalogId.trim() : null,
      name,
      level,
      series,
      size,
      countryCode,
      countryName,
      stateCode: normalizeStateCode(typeof b.stateCode === 'string' ? b.stateCode : null),
      stateName: typeof b.stateName === 'string' && b.stateName.trim() ? b.stateName.trim() : null,
      city: typeof b.city === 'string' && b.city.trim() ? b.city.trim() : null,
      latitude,
      longitude,
      quantity,
      acquiredDate,
      notes: typeof b.notes === 'string' ? b.notes.trim() : '',
    },
  };
}

export function validateUpdateMug(body: unknown): { ok: true; data: UpdateMugInput } | { ok: false; error: string } {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'Request body must be a JSON object.' };
  }
  const b = body as Record<string, unknown>;
  const data: UpdateMugInput = {};

  if (b.name !== undefined) {
    if (typeof b.name !== 'string' || !b.name.trim()) return { ok: false, error: 'name cannot be empty.' };
    data.name = b.name.trim();
  }
  if (b.level !== undefined) {
    if (!GEO_LEVELS.includes(b.level as GeoLevel)) {
      return { ok: false, error: `level must be one of: ${GEO_LEVELS.join(', ')}` };
    }
    data.level = b.level as GeoLevel;
  }
  if (b.series !== undefined) {
    if (!MUG_SERIES.includes(b.series as MugSeries)) {
      return { ok: false, error: `series must be one of: ${MUG_SERIES.join(', ')}` };
    }
    data.series = b.series as MugSeries;
  }
  if (b.size !== undefined) {
    if (!MUG_SIZES.includes(b.size as MugSize)) {
      return { ok: false, error: `size must be one of: ${MUG_SIZES.join(', ')}` };
    }
    data.size = b.size as MugSize;
  }
  if (b.countryCode !== undefined) {
    const cc = normalizeCountryCode(typeof b.countryCode === 'string' ? b.countryCode : '');
    if (!cc || cc.length < 2 || cc.length > 3) return { ok: false, error: 'Invalid countryCode.' };
    data.countryCode = cc;
  }
  if (b.countryName !== undefined) {
    if (typeof b.countryName !== 'string' || !b.countryName.trim()) {
      return { ok: false, error: 'countryName cannot be empty.' };
    }
    data.countryName = b.countryName.trim();
  }
  if (b.stateCode !== undefined) {
    data.stateCode = normalizeStateCode(typeof b.stateCode === 'string' ? b.stateCode : null);
  }
  if (b.stateName !== undefined) {
    data.stateName = typeof b.stateName === 'string' && b.stateName.trim() ? b.stateName.trim() : null;
  }
  if (b.city !== undefined) {
    data.city = typeof b.city === 'string' && b.city.trim() ? b.city.trim() : null;
  }
  if (b.latitude !== undefined || b.longitude !== undefined) {
    const lat = Number(b.latitude);
    const lng = Number(b.longitude);
    if (!isValidLatLng(lat, lng)) return { ok: false, error: 'Invalid latitude or longitude.' };
    data.latitude = lat;
    data.longitude = lng;
  }
  if (b.quantity !== undefined) {
    const qty = Number(b.quantity);
    if (!Number.isInteger(qty) || qty < 1 || qty > 999) {
      return { ok: false, error: 'quantity must be an integer between 1 and 999.' };
    }
    data.quantity = qty;
  }
  if (b.acquiredDate !== undefined) {
    const d = typeof b.acquiredDate === 'string' && b.acquiredDate.trim() ? b.acquiredDate.trim() : null;
    if (d && !/^\d{4}-\d{2}-\d{2}$/.test(d)) return { ok: false, error: 'acquiredDate must be YYYY-MM-DD.' };
    data.acquiredDate = d;
  }
  if (b.notes !== undefined) {
    data.notes = typeof b.notes === 'string' ? b.notes.trim() : '';
  }

  return { ok: true, data };
}
