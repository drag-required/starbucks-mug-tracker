import type { CatalogMug, GeoLevel, MugSeries } from '@starbucks-mug-tracker/shared';

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function makeCatalogItem(
  level: GeoLevel,
  series: MugSeries,
  name: string,
  countryCode: string,
  countryName: string,
  stateCode: string | null,
  stateName: string | null,
  city: string | null,
  latitude: number,
  longitude: number,
  releaseYear: number | null = null,
): CatalogMug {
  const id = `${level}-${slugify(countryCode)}-${slugify(stateCode ?? '')}-${slugify(name)}-${slugify(series)}`
    .replace(/--+/g, '-');
  return {
    id,
    name,
    level,
    series,
    size: '14oz Mug',
    countryCode,
    countryName,
    stateCode,
    stateName,
    city,
    latitude,
    longitude,
    releaseYear,
  };
}

// [stateCode, stateName, lat, lng]
const US_STATES: Array<[string, string, number, number]> = [
  ['US-AL', 'Alabama', 32.806671, -86.79113],
  ['US-AK', 'Alaska', 61.370716, -152.404419],
  ['US-AZ', 'Arizona', 33.729759, -111.431221],
  ['US-AR', 'Arkansas', 34.969704, -92.373123],
  ['US-CA', 'California', 36.116203, -119.681564],
  ['US-CO', 'Colorado', 39.059811, -105.311104],
  ['US-CT', 'Connecticut', 41.597782, -72.755371],
  ['US-DE', 'Delaware', 39.318523, -75.507141],
  ['US-DC', 'District of Columbia', 38.907192, -77.036871],
  ['US-FL', 'Florida', 27.766279, -81.686783],
  ['US-GA', 'Georgia', 33.040619, -83.643074],
  ['US-HI', 'Hawaii', 21.094318, -157.498337],
  ['US-ID', 'Idaho', 44.240459, -114.478828],
  ['US-IL', 'Illinois', 40.349457, -88.986137],
  ['US-IN', 'Indiana', 39.849426, -86.258278],
  ['US-IA', 'Iowa', 42.011539, -93.210526],
  ['US-KS', 'Kansas', 38.5266, -96.726486],
  ['US-KY', 'Kentucky', 37.66814, -84.670067],
  ['US-LA', 'Louisiana', 31.169546, -91.867805],
  ['US-ME', 'Maine', 44.693947, -69.381927],
  ['US-MD', 'Maryland', 39.063946, -76.802101],
  ['US-MA', 'Massachusetts', 42.230171, -71.530106],
  ['US-MI', 'Michigan', 43.326618, -84.536095],
  ['US-MN', 'Minnesota', 45.694454, -93.900192],
  ['US-MS', 'Mississippi', 32.741646, -89.678696],
  ['US-MO', 'Missouri', 38.456085, -92.288368],
  ['US-MT', 'Montana', 46.921925, -110.454353],
  ['US-NE', 'Nebraska', 41.12537, -98.268082],
  ['US-NV', 'Nevada', 38.313515, -117.055374],
  ['US-NH', 'New Hampshire', 43.452492, -71.563896],
  ['US-NJ', 'New Jersey', 40.298904, -74.521011],
  ['US-NM', 'New Mexico', 34.840515, -106.248482],
  ['US-NY', 'New York', 42.165726, -74.948051],
  ['US-NC', 'North Carolina', 35.630066, -79.806419],
  ['US-ND', 'North Dakota', 47.528912, -99.784012],
  ['US-OH', 'Ohio', 40.388783, -82.764915],
  ['US-OK', 'Oklahoma', 35.565342, -96.928917],
  ['US-OR', 'Oregon', 44.572021, -122.070938],
  ['US-PA', 'Pennsylvania', 40.590752, -77.209755],
  ['US-RI', 'Rhode Island', 41.680893, -71.51178],
  ['US-SC', 'South Carolina', 33.856892, -80.945007],
  ['US-SD', 'South Dakota', 44.299782, -99.438828],
  ['US-TN', 'Tennessee', 35.747845, -86.692345],
  ['US-TX', 'Texas', 31.054487, -97.563461],
  ['US-UT', 'Utah', 40.150032, -111.862434],
  ['US-VT', 'Vermont', 44.045876, -72.710686],
  ['US-VA', 'Virginia', 37.769337, -78.169968],
  ['US-WA', 'Washington', 47.400902, -121.490494],
  ['US-WV', 'West Virginia', 38.491226, -80.954453],
  ['US-WI', 'Wisconsin', 44.268543, -89.616508],
  ['US-WY', 'Wyoming', 42.755966, -107.30249],
];

// [name, stateCode, stateName, lat, lng, seriesList]
const US_CITIES_AND_LANDMARKS: Array<[string, string, string, number, number, MugSeries[]]> = [
  ['Seattle', 'US-WA', 'Washington', 47.6062, -122.3321, ['Discovery Series', 'Been There', 'You Are Here']],
  ['Pike Place', 'US-WA', 'Washington', 47.6097, -122.3422, ['Discovery Series', 'Been There']],
  ['Bellevue', 'US-WA', 'Washington', 47.6101, -122.2015, ['Been There']],
  ['Tacoma', 'US-WA', 'Washington', 47.2529, -122.4443, ['Been There']],
  ['Spokane', 'US-WA', 'Washington', 47.6588, -117.426, ['Been There']],
  ['New York City', 'US-NY', 'New York', 40.7128, -74.006, ['Discovery Series', 'Been There', 'You Are Here']],
  ['Times Square', 'US-NY', 'New York', 40.758, -73.9855, ['Discovery Series', 'Been There']],
  ['Brooklyn', 'US-NY', 'New York', 40.6782, -73.9442, ['Been There']],
  ['Los Angeles', 'US-CA', 'California', 34.0522, -118.2437, ['Discovery Series', 'Been There', 'You Are Here']],
  ['San Francisco', 'US-CA', 'California', 37.7749, -122.4194, ['Discovery Series', 'Been There', 'You Are Here']],
  ['San Diego', 'US-CA', 'California', 32.7157, -117.1611, ['Discovery Series', 'Been There']],
  ['Disneyland Park', 'US-CA', 'California', 33.8121, -117.919, ['Discovery Series', 'Been There']],
  ['Yosemite', 'US-CA', 'California', 37.8651, -119.5383, ['Been There']],
  ['Lake Tahoe', 'US-CA', 'California', 39.0968, -120.0324, ['Been There']],
  ['Chicago', 'US-IL', 'Illinois', 41.8781, -87.6298, ['Discovery Series', 'Been There', 'You Are Here']],
  ['Las Vegas', 'US-NV', 'Nevada', 36.1699, -115.1398, ['Discovery Series', 'Been There', 'You Are Here']],
  ['Miami', 'US-FL', 'Florida', 25.7617, -80.1918, ['Discovery Series', 'Been There']],
  ['Orlando', 'US-FL', 'Florida', 28.5383, -81.3792, ['Discovery Series', 'Been There']],
  ['Tampa', 'US-FL', 'Florida', 27.9506, -82.4572, ['Been There']],
  ['Walt Disney World', 'US-FL', 'Florida', 28.3772, -81.5707, ['Discovery Series', 'Been There']],
  ['Austin', 'US-TX', 'Texas', 30.2672, -97.7431, ['Discovery Series', 'Been There']],
  ['Dallas', 'US-TX', 'Texas', 32.7767, -96.797, ['Discovery Series', 'Been There']],
  ['Houston', 'US-TX', 'Texas', 29.7604, -95.3698, ['Discovery Series', 'Been There']],
  ['San Antonio', 'US-TX', 'Texas', 29.4241, -98.4936, ['Been There']],
  ['Boston', 'US-MA', 'Massachusetts', 42.3601, -71.0589, ['Discovery Series', 'Been There']],
  ['Denver', 'US-CO', 'Colorado', 39.7392, -104.9903, ['Discovery Series', 'Been There']],
  ['Honolulu', 'US-HI', 'Hawaii', 21.3069, -157.8583, ['Discovery Series', 'Been There']],
  ['Waikiki', 'US-HI', 'Hawaii', 21.2793, -157.8292, ['Discovery Series', 'Been There']],
  ['Maui', 'US-HI', 'Hawaii', 20.7984, -156.3319, ['Been There']],
  ['Nashville', 'US-TN', 'Tennessee', 36.1627, -86.7816, ['Discovery Series', 'Been There']],
  ['New Orleans', 'US-LA', 'Louisiana', 29.9511, -90.0715, ['Discovery Series', 'Been There']],
  ['Portland', 'US-OR', 'Oregon', 45.5152, -122.6784, ['Discovery Series', 'Been There']],
  ['Phoenix', 'US-AZ', 'Arizona', 33.4484, -112.074, ['Discovery Series', 'Been There']],
  ['Grand Canyon', 'US-AZ', 'Arizona', 36.1069, -112.1129, ['Been There']],
  ['Atlanta', 'US-GA', 'Georgia', 33.749, -84.388, ['Discovery Series', 'Been There']],
  ['Savannah', 'US-GA', 'Georgia', 32.0809, -81.0912, ['Been There']],
  ['Philadelphia', 'US-PA', 'Pennsylvania', 39.9526, -75.1652, ['Discovery Series', 'Been There']],
  ['Pittsburgh', 'US-PA', 'Pennsylvania', 40.4406, -79.9959, ['Been There']],
  ['Washington D.C.', 'US-DC', 'District of Columbia', 38.9072, -77.0369, ['Discovery Series', 'Been There']],
  ['Minneapolis', 'US-MN', 'Minnesota', 44.9778, -93.265, ['Been There']],
  ['Detroit', 'US-MI', 'Michigan', 42.3314, -83.0458, ['Been There']],
  ['Salt Lake City', 'US-UT', 'Utah', 40.7608, -111.891, ['Been There']],
  ['Charlotte', 'US-NC', 'North Carolina', 35.2271, -80.8431, ['Been There']],
  ['Charleston', 'US-SC', 'South Carolina', 32.7765, -79.9311, ['Been There']],
  ['Anchorage', 'US-AK', 'Alaska', 61.2181, -149.9003, ['Been There']],
  ['Yellowstone', 'US-WY', 'Wyoming', 44.428, -110.5885, ['Been There']],
  ['Baltimore', 'US-MD', 'Maryland', 39.2904, -76.6122, ['Been There']],
  ['Cleveland', 'US-OH', 'Ohio', 41.4993, -81.6944, ['Been There']],
  ['Cincinnati', 'US-OH', 'Ohio', 39.1031, -84.512, ['Been There']],
  ['Indianapolis', 'US-IN', 'Indiana', 39.7684, -86.1581, ['Been There']],
  ['St. Louis', 'US-MO', 'Missouri', 38.627, -90.1994, ['Been There']],
  ['Kansas City', 'US-MO', 'Missouri', 39.0997, -94.5786, ['Been There']],
  ['Milwaukee', 'US-WI', 'Wisconsin', 43.0389, -87.9065, ['Been There']],
  ['Santa Fe', 'US-NM', 'New Mexico', 35.687, -105.9378, ['Been There']],
  ['Boise', 'US-ID', 'Idaho', 43.615, -116.2023, ['Been There']],
  ['Raleigh', 'US-NC', 'North Carolina', 35.7796, -78.6382, ['Been There']],
];

// [countryCode, countryName, lat, lng, seriesList]
const COUNTRIES: Array<[string, string, number, number, MugSeries[]]> = [
  ['US', 'United States', 39.8283, -98.5795, ['Discovery Series', 'Been There']],
  ['CA', 'Canada', 56.1304, -106.3468, ['Discovery Series', 'Been There']],
  ['MX', 'Mexico', 23.6345, -102.5528, ['Discovery Series', 'Been There']],
  ['GB', 'United Kingdom', 54.0, -2.5, ['Discovery Series', 'Been There']],
  ['FR', 'France', 46.2276, 2.2137, ['Discovery Series', 'Been There']],
  ['DE', 'Germany', 51.1657, 10.4515, ['Discovery Series', 'Been There']],
  ['IT', 'Italy', 41.8719, 12.5674, ['Discovery Series', 'Been There']],
  ['ES', 'Spain', 40.4637, -3.7492, ['Discovery Series', 'Been There']],
  ['PT', 'Portugal', 39.3999, -8.2245, ['Been There']],
  ['NL', 'Netherlands', 52.1326, 5.2913, ['Discovery Series', 'Been There']],
  ['BE', 'Belgium', 50.5039, 4.4699, ['Been There']],
  ['CH', 'Switzerland', 46.8182, 8.2275, ['Been There']],
  ['AT', 'Austria', 47.5162, 14.5501, ['Been There']],
  ['IE', 'Ireland', 53.1424, -7.6921, ['Been There']],
  ['GR', 'Greece', 39.0742, 21.8243, ['Been There']],
  ['CZ', 'Czechia', 49.8175, 15.473, ['Been There']],
  ['PL', 'Poland', 51.9194, 19.1451, ['Been There']],
  ['TR', 'Turkey', 38.9637, 35.2433, ['Been There']],
  ['JP', 'Japan', 36.2048, 138.2529, ['Discovery Series', 'Been There']],
  ['KR', 'South Korea', 35.9078, 127.7669, ['Discovery Series', 'Been There']],
  ['TW', 'Taiwan', 23.6978, 120.9605, ['Discovery Series', 'Been There']],
  ['SG', 'Singapore', 1.3521, 103.8198, ['Discovery Series', 'Been There']],
  ['TH', 'Thailand', 15.87, 100.9925, ['Discovery Series', 'Been There']],
  ['VN', 'Vietnam', 14.0583, 108.2772, ['Been There']],
  ['MY', 'Malaysia', 4.2105, 101.9758, ['Been There']],
  ['ID', 'Indonesia', -0.7893, 113.9213, ['Been There']],
  ['PH', 'Philippines', 12.8797, 121.774, ['Been There']],
  ['IN', 'India', 20.5937, 78.9629, ['Been There']],
  ['AE', 'United Arab Emirates', 23.4241, 53.8478, ['Been There']],
  ['AU', 'Australia', -25.2744, 133.7751, ['Discovery Series', 'Been There']],
  ['NZ', 'New Zealand', -40.9006, 174.886, ['Been There']],
  ['BR', 'Brazil', -14.235, -51.9253, ['Been There']],
  ['AR', 'Argentina', -38.4161, -63.6167, ['Been There']],
  ['CL', 'Chile', -35.6751, -71.543, ['Been There']],
  ['CO', 'Colombia', 4.5709, -74.2973, ['Been There']],
  ['PE', 'Peru', -9.19, -75.0152, ['Been There']],
  ['CR', 'Costa Rica', 9.7489, -83.7534, ['Been There']],
  ['PR', 'Puerto Rico', 18.2208, -66.5901, ['Been There']],
  ['BS', 'Bahamas', 25.0343, -77.3963, ['Been There']],
  ['AW', 'Aruba', 12.5211, -69.9683, ['Been There']],
];

// [stateCode, stateName, countryCode, countryName, lat, lng, seriesList]
const NON_US_STATES_AND_REGIONS: Array<
  [string, string, string, string, number, number, MugSeries[]]
> = [
  ['CA-BC', 'British Columbia', 'CA', 'Canada', 53.7267, -127.6476, ['Discovery Series', 'Been There']],
  ['CA-ON', 'Ontario', 'CA', 'Canada', 51.2538, -85.3232, ['Discovery Series', 'Been There']],
  ['CA-QC', 'Quebec', 'CA', 'Canada', 52.9399, -73.5491, ['Discovery Series', 'Been There']],
  ['CA-AB', 'Alberta', 'CA', 'Canada', 53.9333, -116.5765, ['Discovery Series', 'Been There']],
  ['CA-NS', 'Nova Scotia', 'CA', 'Canada', 44.682, -63.7443, ['Been There']],
  ['CA-MB', 'Manitoba', 'CA', 'Canada', 53.7609, -98.8139, ['Been There']],
  ['CA-SK', 'Saskatchewan', 'CA', 'Canada', 52.9399, -106.4509, ['Been There']],
  ['CA-NB', 'New Brunswick', 'CA', 'Canada', 46.5653, -66.4619, ['Been There']],
  ['CA-NL', 'Newfoundland and Labrador', 'CA', 'Canada', 53.1355, -57.6604, ['Been There']],
  ['CA-PE', 'Prince Edward Island', 'CA', 'Canada', 46.5107, -63.4168, ['Been There']],
  ['GB-ENG', 'England', 'GB', 'United Kingdom', 52.3555, -1.1743, ['Been There']],
  ['GB-SCT', 'Scotland', 'GB', 'United Kingdom', 56.4907, -4.2026, ['Been There']],
  ['GB-WLS', 'Wales', 'GB', 'United Kingdom', 52.1307, -3.7837, ['Been There']],
  ['JP-01', 'Hokkaido', 'JP', 'Japan', 43.2203, 142.8635, ['Been There']],
  ['JP-47', 'Okinawa', 'JP', 'Japan', 26.2124, 127.6809, ['Been There']],
];

// [city, countryCode, countryName, stateCode, stateName, lat, lng, seriesList]
const INTERNATIONAL_CITIES: Array<
  [string, string, string, string | null, string | null, number, number, MugSeries[]]
> = [
  ['Vancouver', 'CA', 'Canada', 'CA-BC', 'British Columbia', 49.2827, -123.1207, ['Discovery Series', 'Been There']],
  ['Victoria', 'CA', 'Canada', 'CA-BC', 'British Columbia', 48.4284, -123.3656, ['Been There']],
  ['Toronto', 'CA', 'Canada', 'CA-ON', 'Ontario', 43.6532, -79.3832, ['Discovery Series', 'Been There']],
  ['Montreal', 'CA', 'Canada', 'CA-QC', 'Quebec', 45.5017, -73.5673, ['Discovery Series', 'Been There']],
  ['Calgary', 'CA', 'Canada', 'CA-AB', 'Alberta', 51.0447, -114.0719, ['Been There']],
  ['Banff', 'CA', 'Canada', 'CA-AB', 'Alberta', 51.1784, -115.5708, ['Been There']],
  ['Niagara Falls', 'CA', 'Canada', 'CA-ON', 'Ontario', 43.0896, -79.0849, ['Been There']],
  ['London', 'GB', 'United Kingdom', 'GB-ENG', 'England', 51.5072, -0.1276, ['Discovery Series', 'Been There', 'You Are Here']],
  ['Edinburgh', 'GB', 'United Kingdom', 'GB-SCT', 'Scotland', 55.9533, -3.1883, ['Been There']],
  ['Paris', 'FR', 'France', null, null, 48.8566, 2.3522, ['Discovery Series', 'Been There', 'You Are Here']],
  ['Nice', 'FR', 'France', null, null, 43.7102, 7.262, ['Been There']],
  ['Rome', 'IT', 'Italy', null, null, 41.9028, 12.4964, ['Discovery Series', 'Been There']],
  ['Milan', 'IT', 'Italy', null, null, 45.4642, 9.19, ['Been There']],
  ['Venice', 'IT', 'Italy', null, null, 45.4408, 12.3155, ['Been There']],
  ['Florence', 'IT', 'Italy', null, null, 43.7696, 11.2558, ['Been There']],
  ['Berlin', 'DE', 'Germany', null, null, 52.52, 13.405, ['Discovery Series', 'Been There']],
  ['Munich', 'DE', 'Germany', null, null, 48.1351, 11.582, ['Been There']],
  ['Frankfurt', 'DE', 'Germany', null, null, 50.1109, 8.6821, ['Been There']],
  ['Madrid', 'ES', 'Spain', null, null, 40.4168, -3.7038, ['Discovery Series', 'Been There']],
  ['Barcelona', 'ES', 'Spain', null, null, 41.3874, 2.1686, ['Discovery Series', 'Been There']],
  ['Lisbon', 'PT', 'Portugal', null, null, 38.7223, -9.1393, ['Been There']],
  ['Amsterdam', 'NL', 'Netherlands', null, null, 52.3676, 4.9041, ['Discovery Series', 'Been There']],
  ['Brussels', 'BE', 'Belgium', null, null, 50.8503, 4.3517, ['Been There']],
  ['Zurich', 'CH', 'Switzerland', null, null, 47.3769, 8.5417, ['Been There']],
  ['Vienna', 'AT', 'Austria', null, null, 48.2082, 16.3738, ['Been There']],
  ['Dublin', 'IE', 'Ireland', null, null, 53.3498, -6.2603, ['Been There']],
  ['Athens', 'GR', 'Greece', null, null, 37.9838, 23.7275, ['Been There']],
  ['Prague', 'CZ', 'Czechia', null, null, 50.0755, 14.4378, ['Been There']],
  ['Istanbul', 'TR', 'Turkey', null, null, 41.0082, 28.9784, ['Been There']],
  ['Tokyo', 'JP', 'Japan', null, null, 35.6762, 139.6503, ['Discovery Series', 'Been There', 'You Are Here']],
  ['Kyoto', 'JP', 'Japan', null, null, 35.0116, 135.7681, ['Discovery Series', 'Been There']],
  ['Osaka', 'JP', 'Japan', null, null, 34.6937, 135.5023, ['Been There']],
  ['Yokohama', 'JP', 'Japan', null, null, 35.4437, 139.638, ['Been There']],
  ['Seoul', 'KR', 'South Korea', null, null, 37.5665, 126.978, ['Discovery Series', 'Been There']],
  ['Busan', 'KR', 'South Korea', null, null, 35.1796, 129.0756, ['Been There']],
  ['Taipei', 'TW', 'Taiwan', null, null, 25.033, 121.5654, ['Been There']],
  ['Bangkok', 'TH', 'Thailand', null, null, 13.7563, 100.5018, ['Been There']],
  ['Dubai', 'AE', 'United Arab Emirates', null, null, 25.2048, 55.2708, ['Been There']],
  ['Mexico City', 'MX', 'Mexico', null, null, 19.4326, -99.1332, ['Discovery Series', 'Been There']],
  ['Cancun', 'MX', 'Mexico', null, null, 21.1619, -86.8515, ['Been There']],
  ['Cabo San Lucas', 'MX', 'Mexico', null, null, 22.8905, -109.9167, ['Been There']],
  ['Sydney', 'AU', 'Australia', null, null, -33.8688, 151.2093, ['Discovery Series', 'Been There']],
  ['Melbourne', 'AU', 'Australia', null, null, -37.8136, 144.9631, ['Been There']],
  ['Rio de Janeiro', 'BR', 'Brazil', null, null, -22.9068, -43.1729, ['Been There']],
  ['San Juan', 'PR', 'Puerto Rico', null, null, 18.4655, -66.1057, ['Been There']],
];

function buildStarterCatalog(): CatalogMug[] {
  const items: CatalogMug[] = [];

  for (const [stateCode, stateName, lat, lng] of US_STATES) {
    items.push(
      makeCatalogItem('state', 'Been There', stateName, 'US', 'United States', stateCode, stateName, null, lat, lng, 2018),
      makeCatalogItem('state', 'Discovery Series', stateName, 'US', 'United States', stateCode, stateName, null, lat, lng, 2024),
    );
  }

  for (const [city, stateCode, stateName, lat, lng, seriesList] of US_CITIES_AND_LANDMARKS) {
    for (const series of seriesList) {
      items.push(
        makeCatalogItem('city', series, city, 'US', 'United States', stateCode, stateName, city, lat, lng),
      );
    }
  }

  for (const [countryCode, countryName, lat, lng, seriesList] of COUNTRIES) {
    for (const series of seriesList) {
      items.push(
        makeCatalogItem('country', series, countryName, countryCode, countryName, null, null, null, lat, lng),
      );
    }
  }

  for (const [stateCode, stateName, countryCode, countryName, lat, lng, seriesList] of NON_US_STATES_AND_REGIONS) {
    for (const series of seriesList) {
      items.push(
        makeCatalogItem('state', series, stateName, countryCode, countryName, stateCode, stateName, null, lat, lng),
      );
    }
  }

  for (const [city, countryCode, countryName, stateCode, stateName, lat, lng, seriesList] of INTERNATIONAL_CITIES) {
    for (const series of seriesList) {
      items.push(
        makeCatalogItem('city', series, city, countryCode, countryName, stateCode, stateName, city, lat, lng),
      );
    }
  }

  return items;
}

export const STARTER_CATALOG: CatalogMug[] = buildStarterCatalog();
