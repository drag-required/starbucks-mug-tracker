import { describe, expect, it } from 'vitest';
import {
  getAvailableCountryCodes,
  getAvailableStateCodes,
  getSubdivisionsGeoJson,
} from '../utils/geoBoundaries';

describe('geoBoundaries subdivisions & countries', () => {
  it('includes US states, UK constituent nations, Canadian provinces, and Australian states', () => {
    const sub = getSubdivisionsGeoJson();
    const stateCodes = getAvailableStateCodes();

    for (const expected of [
      'US-WA',
      'US-CA',
      'GB-ENG',
      'GB-SCT',
      'GB-WLS',
      'GB-NIR',
      'CA-BC',
      'CA-AB',
      'CA-ON',
      'CA-QC',
      'AU-NSW',
    ]) {
      expect(stateCodes.has(expected)).toBe(true);
    }

    expect(sub.features.length).toBeGreaterThanOrEqual(75);
  });

  it('includes world country polygons for major countries', () => {
    const countryCodes = getAvailableCountryCodes();
    for (const cc of ['US', 'CN', 'PE', 'TW', 'GB', 'CA', 'JP']) {
      expect(countryCodes.has(cc)).toBe(true);
    }
  });
});
