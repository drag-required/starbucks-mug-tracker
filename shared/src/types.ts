import type { GEO_LEVELS, MUG_SERIES, MUG_SIZES } from './constants.js';

export type GeoLevel = (typeof GEO_LEVELS)[number];
export type MugSeries = (typeof MUG_SERIES)[number];
export type MugSize = (typeof MUG_SIZES)[number];

export interface CatalogMug {
  id: string;
  name: string;
  level: GeoLevel;
  series: MugSeries;
  size: MugSize;
  countryCode: string;
  countryName: string;
  stateCode: string | null;
  stateName: string | null;
  city: string | null;
  latitude: number;
  longitude: number;
  releaseYear: number | null;
}

export interface CatalogMugWithOwnership extends CatalogMug {
  ownedCount: number;
}

export interface UserMug {
  id: string;
  catalogId: string | null;
  name: string;
  level: GeoLevel;
  series: MugSeries;
  size: MugSize;
  countryCode: string;
  countryName: string;
  stateCode: string | null;
  stateName: string | null;
  city: string | null;
  latitude: number;
  longitude: number;
  quantity: number;
  acquiredDate: string | null;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateMugInput {
  catalogId?: string | null;
  name: string;
  level: GeoLevel;
  series: MugSeries;
  size: MugSize;
  countryCode: string;
  countryName: string;
  stateCode?: string | null;
  stateName?: string | null;
  city?: string | null;
  latitude: number;
  longitude: number;
  quantity?: number;
  acquiredDate?: string | null;
  notes?: string;
}

export interface UpdateMugInput {
  name?: string;
  level?: GeoLevel;
  series?: MugSeries;
  size?: MugSize;
  countryCode?: string;
  countryName?: string;
  stateCode?: string | null;
  stateName?: string | null;
  city?: string | null;
  latitude?: number;
  longitude?: number;
  quantity?: number;
  acquiredDate?: string | null;
  notes?: string;
}

export interface DetectedLocation {
  latitude: number;
  longitude: number;
  city: string | null;
  stateCode: string | null;
  stateName: string | null;
  countryCode: string;
  countryName: string;
  displayName: string;
  source: 'nominatim' | 'cache' | 'offline-fallback';
}

export interface NearMeTier {
  level: GeoLevel;
  label: string | null;
  owned: UserMug[];
  availableCatalog: CatalogMug[];
}

export interface NearbySpot {
  distanceKm: number;
  distanceMiles: number;
  mugName: string;
  city: string | null;
  stateCode: string | null;
  countryCode: string;
  owned: UserMug[];
  availableCatalog: CatalogMug[];
}

export interface NearMeResponse {
  detectedLocation: DetectedLocation;
  radiusKm: number;
  cityTier: NearMeTier;
  stateTier: NearMeTier;
  countryTier: NearMeTier;
  nearbySpots: NearbySpot[];
}

export interface GeocodeCandidate {
  displayName: string;
  city: string | null;
  stateCode: string | null;
  stateName: string | null;
  countryCode: string;
  countryName: string;
  latitude: number;
  longitude: number;
  source: 'nominatim' | 'cache' | 'local';
}

export interface BreakdownItem {
  label: string;
  uniqueMugs: number;
  totalQuantity: number;
}

export interface CountryRankItem {
  countryCode: string;
  countryName: string;
  uniqueMugs: number;
  totalQuantity: number;
}

export interface TimelinePoint {
  month: string;
  count: number;
  quantity: number;
}

export interface SeriesProgressItem {
  series: string;
  ownedCatalogCount: number;
  totalCatalogCount: number;
}

export interface StatsResponse {
  uniqueMugs: number;
  totalQuantity: number;
  countriesCount: number;
  usStatesCount: number;
  usStatesTotal: number;
  nonUsStatesCount: number;
  citiesCount: number;
  byLevel: BreakdownItem[];
  bySeries: BreakdownItem[];
  bySize: BreakdownItem[];
  topCountries: CountryRankItem[];
  catalogProgress: {
    ownedCatalogCount: number;
    totalCatalogCount: number;
    bySeries: SeriesProgressItem[];
  };
  timeline: TimelinePoint[];
}

export interface AppConfig {
  appTitle: string;
  authEnabled: boolean;
  publicReadOnly: boolean;
  mapStyleLightUrl: string;
  mapStyleDarkUrl: string;
}

export interface AuthStatus {
  authEnabled: boolean;
  publicReadOnly: boolean;
  authenticated: boolean;
  canEdit: boolean;
}

export type ImportMode = 'merge' | 'replace';

export interface ImportResult {
  mode: ImportMode;
  added: number;
  skipped: number;
  totalAfter: number;
}
