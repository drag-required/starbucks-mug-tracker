import { describe, expect, it } from 'vitest';
import {
  haversineKm,
  kmToMiles,
  normalizeCountryCode,
  normalizeStateCode,
  normalizeText,
} from '../geo.js';

describe('geo helpers', () => {
  it('computes haversine distance accurately between Seattle and Bellevue', () => {
    const dist = haversineKm(47.6062, -122.3321, 47.6101, -122.2015);
    expect(dist).toBeGreaterThan(8);
    expect(dist).toBeLessThan(12);
  });

  it('returns 0 for identical coordinates', () => {
    expect(haversineKm(35.6762, 139.6503, 35.6762, 139.6503)).toBe(0);
  });

  it('converts km to miles', () => {
    expect(kmToMiles(80)).toBeCloseTo(49.71, 1);
  });

  it('normalizes text stripping accents and punctuation', () => {
    expect(normalizeText('Québec City!')).toBe('quebec city');
    expect(normalizeText('  New   York-City ')).toBe('new york city');
    expect(normalizeText(null)).toBe('');
  });

  it('normalizes country and state codes', () => {
    expect(normalizeCountryCode(' us ')).toBe('US');
    expect(normalizeStateCode(' us-wa ')).toBe('US-WA');
    expect(normalizeStateCode('   ')).toBeNull();
    expect(normalizeStateCode(undefined)).toBeNull();
  });
});
