import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import worldTopology from 'world-atlas/countries-110m.json';
import usStatesTopology from 'us-atlas/states-10m.json';
import subdivisionsData from '../data/subdivisions.geo.json';

export const US_FIPS_TO_STATE_CODE: Record<string, string> = {
  '01': 'US-AL',
  '02': 'US-AK',
  '04': 'US-AZ',
  '05': 'US-AR',
  '06': 'US-CA',
  '08': 'US-CO',
  '09': 'US-CT',
  '10': 'US-DE',
  '11': 'US-DC',
  '12': 'US-FL',
  '13': 'US-GA',
  '15': 'US-HI',
  '16': 'US-ID',
  '17': 'US-IL',
  '18': 'US-IN',
  '19': 'US-IA',
  '20': 'US-KS',
  '21': 'US-KY',
  '22': 'US-LA',
  '23': 'US-ME',
  '24': 'US-MD',
  '25': 'US-MA',
  '26': 'US-MI',
  '27': 'US-MN',
  '28': 'US-MS',
  '29': 'US-MO',
  '30': 'US-MT',
  '31': 'US-NE',
  '32': 'US-NV',
  '33': 'US-NH',
  '34': 'US-NJ',
  '35': 'US-NM',
  '36': 'US-NY',
  '37': 'US-NC',
  '38': 'US-ND',
  '39': 'US-OH',
  '40': 'US-OK',
  '41': 'US-OR',
  '42': 'US-PA',
  '44': 'US-RI',
  '45': 'US-SC',
  '46': 'US-SD',
  '47': 'US-TN',
  '48': 'US-TX',
  '49': 'US-UT',
  '50': 'US-VT',
  '51': 'US-VA',
  '53': 'US-WA',
  '54': 'US-WV',
  '55': 'US-WI',
  '56': 'US-WY',
  '72': 'PR',
};

export const ISO_NUMERIC_TO_ALPHA2: Record<string, string> = {
  '004': 'AF', '008': 'AL', '010': 'AQ', '012': 'DZ', '016': 'AS', '020': 'AD',
  '024': 'AO', '028': 'AG', '031': 'AZ', '032': 'AR', '036': 'AU', '040': 'AT',
  '044': 'BS', '048': 'BH', '050': 'BD', '051': 'AM', '052': 'BB', '056': 'BE',
  '060': 'BM', '064': 'BT', '068': 'BO', '070': 'BA', '072': 'BW', '076': 'BR',
  '084': 'BZ', '090': 'SB', '096': 'BN', '100': 'BG', '104': 'MM', '108': 'BI',
  '112': 'BY', '116': 'KH', '120': 'CM', '124': 'CA', '132': 'CV', '140': 'CF',
  '144': 'LK', '148': 'TD', '152': 'CL', '156': 'CN', '158': 'TW', '170': 'CO',
  '174': 'KM', '178': 'CG', '180': 'CD', '188': 'CR', '191': 'HR', '192': 'CU',
  '196': 'CY', '203': 'CZ', '204': 'BJ', '208': 'DK', '212': 'DM', '214': 'DO',
  '218': 'EC', '222': 'SV', '226': 'GQ', '231': 'ET', '232': 'ER', '233': 'EE',
  '238': 'FK', '242': 'FJ', '246': 'FI', '250': 'FR', '260': 'TF', '262': 'DJ',
  '266': 'GA', '268': 'GE', '270': 'GM', '275': 'PS', '276': 'DE', '288': 'GH',
  '296': 'KI', '300': 'GR', '304': 'GL', '308': 'GD', '320': 'GT', '324': 'GN',
  '328': 'GY', '332': 'HT', '340': 'HN', '348': 'HU', '352': 'IS', '356': 'IN',
  '360': 'ID', '364': 'IR', '368': 'IQ', '372': 'IE', '376': 'IL', '380': 'IT',
  '384': 'CI', '388': 'JM', '392': 'JP', '398': 'KZ', '400': 'JO', '404': 'KE',
  '408': 'KP', '410': 'KR', '414': 'KW', '417': 'KG', '418': 'LA', '422': 'LB',
  '426': 'LS', '428': 'LV', '430': 'LR', '434': 'LY', '440': 'LT', '442': 'LU',
  '450': 'MG', '454': 'MW', '458': 'MY', '462': 'MV', '466': 'ML', '478': 'MR',
  '484': 'MX', '496': 'MN', '498': 'MD', '499': 'ME', '504': 'MA', '508': 'MZ',
  '512': 'OM', '516': 'NA', '524': 'NP', '528': 'NL', '533': 'AW', '540': 'NC',
  '548': 'VU', '554': 'NZ', '558': 'NI', '562': 'NE', '566': 'NG', '578': 'NO',
  '586': 'PK', '591': 'PA', '598': 'PG', '600': 'PY', '604': 'PE', '608': 'PH',
  '616': 'PL', '620': 'PT', '624': 'GW', '626': 'TL', '630': 'PR', '634': 'QA',
  '642': 'RO', '643': 'RU', '646': 'RW', '682': 'SA', '686': 'SN', '688': 'RS',
  '694': 'SL', '702': 'SG', '703': 'SK', '704': 'VN', '705': 'SI', '706': 'SO',
  '710': 'ZA', '716': 'ZW', '724': 'ES', '728': 'SS', '729': 'SD', '732': 'EH',
  '740': 'SR', '748': 'SZ', '752': 'SE', '756': 'CH', '760': 'SY', '762': 'TJ',
  '764': 'TH', '768': 'TG', '780': 'TT', '784': 'AE', '788': 'TN', '792': 'TR',
  '795': 'TM', '800': 'UG', '804': 'UA', '807': 'MK', '818': 'EG', '826': 'GB',
  '834': 'TZ', '840': 'US', '854': 'BF', '858': 'UY', '860': 'UZ', '862': 'VE',
  '887': 'YE', '894': 'ZM',
};

let cachedCountries: GeoJSON.FeatureCollection | null = null;
let cachedCountryCodes: Set<string> | null = null;
let cachedUsStates: GeoJSON.FeatureCollection | null = null;
let cachedSubdivisions: GeoJSON.FeatureCollection | null = null;
let cachedStateCodes: Set<string> | null = null;

export function getCountriesGeoJson(): GeoJSON.FeatureCollection {
  if (cachedCountries) return cachedCountries;
  const topo = worldTopology as unknown as Topology<{
    countries: GeometryCollection<{ name?: string }>;
  }>;
  const fc = feature(topo, topo.objects.countries) as GeoJSON.FeatureCollection;
  fc.features = fc.features
    .filter((f) => String(f.id ?? '') !== '010') // Exclude Antarctica for cleaner map projection
    .map((f) => {
      const numericId = String(f.id ?? '').padStart(3, '0');
      const alpha2 = ISO_NUMERIC_TO_ALPHA2[numericId] ?? '';
      return {
        ...f,
        properties: {
          ...(f.properties ?? {}),
          countryCode: alpha2,
        },
      };
    });
  cachedCountries = fc;
  return fc;
}

export function getUsStatesGeoJson(): GeoJSON.FeatureCollection {
  if (cachedUsStates) return cachedUsStates;
  const topo = usStatesTopology as unknown as Topology<{
    states: GeometryCollection<{ name?: string }>;
  }>;
  const fc = feature(topo, topo.objects.states) as GeoJSON.FeatureCollection;
  fc.features = fc.features.map((f) => {
    const fips = String(f.id ?? '').padStart(2, '0');
    const stateCode = US_FIPS_TO_STATE_CODE[fips] ?? '';
    return {
      ...f,
      properties: {
        ...(f.properties ?? {}),
        stateCode,
      },
    };
  });
  cachedUsStates = fc;
  return fc;
}

export function getSubdivisionsGeoJson(): GeoJSON.FeatureCollection {
  if (cachedSubdivisions) return cachedSubdivisions;
  const us = getUsStatesGeoJson();
  const extra = subdivisionsData as unknown as GeoJSON.FeatureCollection;
  cachedSubdivisions = {
    type: 'FeatureCollection',
    features: [...us.features, ...extra.features],
  };
  return cachedSubdivisions;
}

export function getAvailableCountryCodes(): Set<string> {
  if (cachedCountryCodes) return cachedCountryCodes;
  const codes = new Set<string>();
  for (const f of getCountriesGeoJson().features) {
    const code = String(f.properties?.countryCode ?? '');
    if (code) codes.add(code);
  }
  cachedCountryCodes = codes;
  return codes;
}

export function getAvailableStateCodes(): Set<string> {
  if (cachedStateCodes) return cachedStateCodes;
  const codes = new Set<string>();
  for (const f of getSubdivisionsGeoJson().features) {
    const code = String(f.properties?.stateCode ?? '');
    if (code) codes.add(code);
  }
  cachedStateCodes = codes;
  return codes;
}
