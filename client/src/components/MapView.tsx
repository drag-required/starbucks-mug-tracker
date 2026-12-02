import { useEffect, useMemo, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import {
  MUG_SERIES,
  MUG_SIZES,
  type AppConfig,
  type CatalogMugWithOwnership,
  type UserMug,
} from '@starbucks-mug-tracker/shared';
import { Crosshair, Eye, Layers, Plus } from 'lucide-react';
import {
  getAvailableCountryCodes,
  getAvailableStateCodes,
  getCountriesGeoJson,
  getSubdivisionsGeoJson,
} from '../utils/geoBoundaries';

interface MapViewProps {
  mugs: UserMug[];
  catalog: CatalogMugWithOwnership[];
  config: AppConfig;
  theme: 'light' | 'dark';
  canEdit: boolean;
  onEditMug: (mug: UserMug) => void;
  onQuickAddCatalog: (item: CatalogMugWithOwnership) => Promise<void>;
  onOpenAddModal: () => void;
  onJumpToNearMe: (lat: number, lng: number) => void;
}

const SOURCE_COUNTRIES = 'smt-owned-countries';
const SOURCE_SMALL_COUNTRIES = 'smt-owned-small-countries';
const SOURCE_US_STATES = 'smt-owned-subdivisions';
const SOURCE_NON_US_STATES = 'smt-owned-fallback-states';
const SOURCE_CITIES = 'smt-owned-cities';
const SOURCE_UNOWNED = 'smt-unowned-catalog';

const LAYER_COUNTRIES_FILL = 'smt-countries-fill';
const LAYER_COUNTRIES_LINE = 'smt-countries-line';
const LAYER_SMALL_COUNTRIES_CIRCLE = 'smt-small-countries-circle';
const LAYER_SMALL_COUNTRIES_LABEL = 'smt-small-countries-label';
const LAYER_US_STATES_FILL = 'smt-subdivisions-fill';
const LAYER_US_STATES_LINE = 'smt-subdivisions-line';
const LAYER_NON_US_STATES_CIRCLE = 'smt-fallback-states-circle';
const LAYER_NON_US_STATES_LABEL = 'smt-fallback-states-label';
const LAYER_CITIES_CLUSTERS = 'smt-cities-clusters';
const LAYER_CITIES_CLUSTER_COUNT = 'smt-cities-cluster-count';
const LAYER_CITIES_POINTS = 'smt-cities-points';
const LAYER_CITIES_POINT_COUNT = 'smt-cities-point-count';
const LAYER_UNOWNED_CLUSTERS = 'smt-unowned-clusters';
const LAYER_UNOWNED_POINTS = 'smt-unowned-points';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function emptyFc(): GeoJSON.FeatureCollection {
  return { type: 'FeatureCollection', features: [] };
}

export function MapView({
  mugs,
  catalog,
  config,
  theme,
  canEdit,
  onEditMug,
  onQuickAddCatalog,
  onOpenAddModal,
  onJumpToNearMe,
}: MapViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const popupRef = useRef<maplibregl.Popup | null>(null);
  const activeStyleUrlRef = useRef<string>('');

  const [showCountries, setShowCountries] = useState(true);
  const [showStates, setShowStates] = useState(true);
  const [showCities, setShowCities] = useState(true);
  const [showUnowned, setShowUnowned] = useState(false);
  const [seriesFilter, setSeriesFilter] = useState<string>('');
  const [sizeFilter, setSizeFilter] = useState<string>('');
  const [layersPanelOpen, setLayersPanelOpen] = useState(false);
  const [locating, setLocating] = useState(false);

  const filteredMugs = useMemo(
    () =>
      mugs.filter((m) => {
        if (seriesFilter && m.series !== seriesFilter) return false;
        if (sizeFilter && m.size !== sizeFilter) return false;
        return true;
      }),
    [mugs, seriesFilter, sizeFilter],
  );

  const latestRef = useRef({
    filteredMugs,
    catalog,
    theme,
    canEdit,
    showCountries,
    showStates,
    showCities,
    showUnowned,
    seriesFilter,
    sizeFilter,
    onEditMug,
    onQuickAddCatalog,
  });
  latestRef.current = {
    filteredMugs,
    catalog,
    theme,
    canEdit,
    showCountries,
    showStates,
    showCities,
    showUnowned,
    seriesFilter,
    sizeFilter,
    onEditMug,
    onQuickAddCatalog,
  };

  // Precompute GeoJSON payloads & mug lookup maps
  const geoData = useMemo(() => {
    const availableCountryCodes = getAvailableCountryCodes();
    const availableStateCodes = getAvailableStateCodes();

    const countryMugsByCode = new Map<string, UserMug[]>();
    const smallCountryMugs: UserMug[] = [];
    const usStateMugsByCode = new Map<string, UserMug[]>();
    const nonUsStateMugs: UserMug[] = [];
    const cityGroups = new Map<string, UserMug[]>();

    for (const mug of filteredMugs) {
      if (mug.level === 'country') {
        const list = countryMugsByCode.get(mug.countryCode) ?? [];
        list.push(mug);
        countryMugsByCode.set(mug.countryCode, list);
        if (!availableCountryCodes.has(mug.countryCode)) {
          smallCountryMugs.push(mug);
        }
      } else if (mug.level === 'state') {
        if (mug.stateCode && availableStateCodes.has(mug.stateCode)) {
          const list = usStateMugsByCode.get(mug.stateCode) ?? [];
          list.push(mug);
          usStateMugsByCode.set(mug.stateCode, list);
        } else {
          nonUsStateMugs.push(mug);
        }
      } else if (mug.level === 'city') {
        const key = `${mug.name.toLowerCase()}|${mug.countryCode}`;
        const list = cityGroups.get(key) ?? [];
        list.push(mug);
        cityGroups.set(key, list);
      }
    }

    const allCountries = getCountriesGeoJson();
    const countriesFc: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: allCountries.features.filter((f) =>
        countryMugsByCode.has(String(f.properties?.countryCode ?? '')),
      ),
    };

    const smallCountriesByCode = new Map<string, UserMug[]>();
    for (const mug of smallCountryMugs) {
      const list = smallCountriesByCode.get(mug.countryCode) ?? [];
      list.push(mug);
      smallCountriesByCode.set(mug.countryCode, list);
    }
    const smallCountriesFc: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: [...smallCountriesByCode.entries()].map(([countryCode, list]) => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [list[0].longitude, list[0].latitude] },
        properties: {
          countryCode,
          name: list[0].countryName,
        },
      })),
    };

    const allSubdivisions = getSubdivisionsGeoJson();
    const usStatesFc: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: allSubdivisions.features.filter((f) =>
        usStateMugsByCode.has(String(f.properties?.stateCode ?? '')),
      ),
    };

    const nonUsStatesFc: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: nonUsStateMugs.map((m) => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [m.longitude, m.latitude] },
        properties: {
          mugId: m.id,
          label: m.stateName ?? m.name,
        },
      })),
    };

    const citiesFc: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: [...cityGroups.entries()].map(([key, group]) => {
        const first = group[0];
        const qty = group.reduce((sum, m) => sum + m.quantity, 0);
        return {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [first.longitude, first.latitude] },
          properties: {
            groupKey: key,
            name: first.name,
            qty,
            qtyLabel: qty > 1 ? String(qty) : '',
          },
        };
      }),
    };

    const unownedItems = catalog.filter((c) => {
      if (c.ownedCount > 0) return false;
      if (seriesFilter && c.series !== seriesFilter) return false;
      if (sizeFilter && c.size !== sizeFilter) return false;
      return true;
    });
    const unownedById = new Map(unownedItems.map((c) => [c.id, c]));
    const unownedFc: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: unownedItems.map((c) => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [c.longitude, c.latitude] },
        properties: {
          catalogId: c.id,
          name: c.name,
        },
      })),
    };

    return {
      countryMugsByCode,
      usStateMugsByCode,
      nonUsStateMugsById: new Map(nonUsStateMugs.map((m) => [m.id, m])),
      cityGroups,
      unownedById,
      countriesFc,
      smallCountriesFc,
      usStatesFc,
      nonUsStatesFc,
      citiesFc,
      unownedFc,
    };
  }, [filteredMugs, catalog, seriesFilter, sizeFilter]);

  const geoDataRef = useRef(geoData);
  geoDataRef.current = geoData;

  const ensureAndSyncLayers = (map: maplibregl.Map) => {
    const state = latestRef.current;
    const data = geoDataRef.current;
    const hasGlyphs = Boolean(map.getStyle()?.glyphs);

    if (!map.getSource(SOURCE_COUNTRIES)) {
      map.addSource(SOURCE_COUNTRIES, { type: 'geojson', data: emptyFc() });
      map.addLayer({
        id: LAYER_COUNTRIES_FILL,
        type: 'fill',
        source: SOURCE_COUNTRIES,
        paint: {
          'fill-color': '#00704A',
          'fill-opacity': state.theme === 'dark' ? 0.42 : 0.32,
        },
      });
      map.addLayer({
        id: LAYER_COUNTRIES_LINE,
        type: 'line',
        source: SOURCE_COUNTRIES,
        paint: {
          'line-color': '#1E3932',
          'line-width': 1.5,
        },
      });
    }

    if (!map.getSource(SOURCE_SMALL_COUNTRIES)) {
      map.addSource(SOURCE_SMALL_COUNTRIES, { type: 'geojson', data: emptyFc() });
      map.addLayer({
        id: LAYER_SMALL_COUNTRIES_CIRCLE,
        type: 'circle',
        source: SOURCE_SMALL_COUNTRIES,
        paint: {
          'circle-color': '#00704A',
          'circle-radius': 9,
          'circle-stroke-color': '#FAF7F2',
          'circle-stroke-width': 2,
        },
      });
      if (hasGlyphs) {
        map.addLayer({
          id: LAYER_SMALL_COUNTRIES_LABEL,
          type: 'symbol',
          source: SOURCE_SMALL_COUNTRIES,
          layout: {
            'text-field': ['get', 'name'],
            'text-size': 11,
            'text-offset': [0, 1.35],
            'text-anchor': 'top',
          },
          paint: {
            'text-color': state.theme === 'dark' ? '#f5f0e8' : '#1E3932',
            'text-halo-color': state.theme === 'dark' ? '#12100e' : '#faf7f2',
            'text-halo-width': 1.5,
          },
        });
      }
    }

    if (!map.getSource(SOURCE_US_STATES)) {
      map.addSource(SOURCE_US_STATES, { type: 'geojson', data: emptyFc() });
      map.addLayer({
        id: LAYER_US_STATES_FILL,
        type: 'fill',
        source: SOURCE_US_STATES,
        paint: {
          'fill-color': '#2D8A68',
          'fill-opacity': state.theme === 'dark' ? 0.56 : 0.48,
        },
      });
      map.addLayer({
        id: LAYER_US_STATES_LINE,
        type: 'line',
        source: SOURCE_US_STATES,
        paint: {
          'line-color': '#FAF7F2',
          'line-width': 1.4,
        },
      });
    }

    if (!map.getSource(SOURCE_NON_US_STATES)) {
      map.addSource(SOURCE_NON_US_STATES, { type: 'geojson', data: emptyFc() });
      map.addLayer({
        id: LAYER_NON_US_STATES_CIRCLE,
        type: 'circle',
        source: SOURCE_NON_US_STATES,
        paint: {
          'circle-color': '#2D8A68',
          'circle-radius': 8,
          'circle-stroke-color': '#FAF7F2',
          'circle-stroke-width': 2,
        },
      });
      if (hasGlyphs) {
        map.addLayer({
          id: LAYER_NON_US_STATES_LABEL,
          type: 'symbol',
          source: SOURCE_NON_US_STATES,
          layout: {
            'text-field': ['get', 'label'],
            'text-size': 11,
            'text-offset': [0, 1.35],
            'text-anchor': 'top',
          },
          paint: {
            'text-color': state.theme === 'dark' ? '#f5f0e8' : '#1E3932',
            'text-halo-color': state.theme === 'dark' ? '#12100e' : '#faf7f2',
            'text-halo-width': 1.5,
          },
        });
      }
    }

    if (!map.getSource(SOURCE_UNOWNED)) {
      map.addSource(SOURCE_UNOWNED, {
        type: 'geojson',
        data: emptyFc(),
        cluster: true,
        clusterMaxZoom: 10,
        clusterRadius: 42,
      });
      map.addLayer({
        id: LAYER_UNOWNED_CLUSTERS,
        type: 'circle',
        source: SOURCE_UNOWNED,
        filter: ['has', 'point_count'],
        paint: {
          'circle-color': '#78716c',
          'circle-radius': 14,
          'circle-stroke-color': '#FAF7F2',
          'circle-stroke-width': 1.5,
          'circle-opacity': 0.8,
        },
      });
      map.addLayer({
        id: LAYER_UNOWNED_POINTS,
        type: 'circle',
        source: SOURCE_UNOWNED,
        filter: ['!', ['has', 'point_count']],
        paint: {
          'circle-color': '#78716c',
          'circle-radius': 6,
          'circle-stroke-color': '#FAF7F2',
          'circle-stroke-width': 1.5,
          'circle-opacity': 0.85,
        },
      });
    }

    if (!map.getSource(SOURCE_CITIES)) {
      map.addSource(SOURCE_CITIES, {
        type: 'geojson',
        data: emptyFc(),
        cluster: true,
        clusterMaxZoom: 12,
        clusterRadius: 42,
      });
      map.addLayer({
        id: LAYER_CITIES_CLUSTERS,
        type: 'circle',
        source: SOURCE_CITIES,
        filter: ['has', 'point_count'],
        paint: {
          'circle-color': '#00704A',
          'circle-radius': ['step', ['get', 'point_count'], 16, 10, 20, 25, 24],
          'circle-stroke-color': '#FAF7F2',
          'circle-stroke-width': 2.5,
        },
      });
      if (hasGlyphs) {
        map.addLayer({
          id: LAYER_CITIES_CLUSTER_COUNT,
          type: 'symbol',
          source: SOURCE_CITIES,
          filter: ['has', 'point_count'],
          layout: {
            'text-field': ['get', 'point_count_abbreviated'],
            'text-size': 12,
          },
          paint: {
            'text-color': '#FFFFFF',
          },
        });
      }
      map.addLayer({
        id: LAYER_CITIES_POINTS,
        type: 'circle',
        source: SOURCE_CITIES,
        filter: ['!', ['has', 'point_count']],
        paint: {
          'circle-color': '#CBA258',
          'circle-radius': 8,
          'circle-stroke-color': '#1E3932',
          'circle-stroke-width': 2.2,
        },
      });
      if (hasGlyphs) {
        map.addLayer({
          id: LAYER_CITIES_POINT_COUNT,
          type: 'symbol',
          source: SOURCE_CITIES,
          filter: ['!', ['has', 'point_count']],
          layout: {
            'text-field': ['get', 'qtyLabel'],
            'text-size': 10,
            'text-offset': [0, -1.25],
          },
          paint: {
            'text-color': state.theme === 'dark' ? '#f5f0e8' : '#1E3932',
            'text-halo-color': state.theme === 'dark' ? '#12100e' : '#faf7f2',
            'text-halo-width': 1.5,
          },
        });
      }
    }

    (map.getSource(SOURCE_COUNTRIES) as maplibregl.GeoJSONSource).setData(data.countriesFc);
    (map.getSource(SOURCE_SMALL_COUNTRIES) as maplibregl.GeoJSONSource).setData(
      data.smallCountriesFc,
    );
    (map.getSource(SOURCE_US_STATES) as maplibregl.GeoJSONSource).setData(data.usStatesFc);
    (map.getSource(SOURCE_NON_US_STATES) as maplibregl.GeoJSONSource).setData(data.nonUsStatesFc);
    (map.getSource(SOURCE_CITIES) as maplibregl.GeoJSONSource).setData(data.citiesFc);
    (map.getSource(SOURCE_UNOWNED) as maplibregl.GeoJSONSource).setData(data.unownedFc);

    const setVis = (layerId: string, visible: boolean) => {
      if (map.getLayer(layerId)) {
        map.setLayoutProperty(layerId, 'visibility', visible ? 'visible' : 'none');
      }
    };

    setVis(LAYER_COUNTRIES_FILL, state.showCountries);
    setVis(LAYER_COUNTRIES_LINE, state.showCountries);
    setVis(LAYER_SMALL_COUNTRIES_CIRCLE, state.showCountries);
    setVis(LAYER_SMALL_COUNTRIES_LABEL, state.showCountries);
    setVis(LAYER_US_STATES_FILL, state.showStates);
    setVis(LAYER_US_STATES_LINE, state.showStates);
    setVis(LAYER_NON_US_STATES_CIRCLE, state.showStates);
    setVis(LAYER_NON_US_STATES_LABEL, state.showStates);
    setVis(LAYER_CITIES_CLUSTERS, state.showCities);
    setVis(LAYER_CITIES_CLUSTER_COUNT, state.showCities);
    setVis(LAYER_CITIES_POINTS, state.showCities);
    setVis(LAYER_CITIES_POINT_COUNT, state.showCities);
    setVis(LAYER_UNOWNED_CLUSTERS, state.showUnowned);
    setVis(LAYER_UNOWNED_POINTS, state.showUnowned);
  };

  // Initialize MapLibre GL map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialStyle =
      theme === 'dark' ? config.mapStyleDarkUrl : config.mapStyleLightUrl;
    activeStyleUrlRef.current = initialStyle;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: initialStyle,
      center: [-20, 32],
      zoom: 1.8,
      minZoom: 1,
      maxZoom: 18,
      attributionControl: { compact: true },
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right');

    map.on('style.load', () => {
      ensureAndSyncLayers(map);
    });

    const interactiveLayers = [
      LAYER_CITIES_POINTS,
      LAYER_CITIES_CLUSTERS,
      LAYER_UNOWNED_POINTS,
      LAYER_UNOWNED_CLUSTERS,
      LAYER_NON_US_STATES_CIRCLE,
      LAYER_SMALL_COUNTRIES_CIRCLE,
      LAYER_US_STATES_FILL,
      LAYER_COUNTRIES_FILL,
    ];

    map.on('mousemove', (e) => {
      const existingLayers = interactiveLayers.filter((id) => Boolean(map.getLayer(id)));
      if (existingLayers.length === 0) return;
      const hits = map.queryRenderedFeatures(e.point, { layers: existingLayers });
      map.getCanvas().style.cursor = hits.length > 0 ? 'pointer' : '';
    });

    map.on('click', async (e) => {
      const existingLayers = interactiveLayers.filter((id) => Boolean(map.getLayer(id)));
      if (existingLayers.length === 0) return;
      const features = map.queryRenderedFeatures(e.point, { layers: existingLayers });
      if (features.length === 0) return;

      const top = features[0];
      const layerId = top.layer.id;
      const props = top.properties ?? {};
      const data = geoDataRef.current;
      const state = latestRef.current;

      // Cluster expansion click
      if (layerId === LAYER_CITIES_CLUSTERS || layerId === LAYER_UNOWNED_CLUSTERS) {
        const sourceId = layerId === LAYER_CITIES_CLUSTERS ? SOURCE_CITIES : SOURCE_UNOWNED;
        const clusterId = Number(props.cluster_id);
        const source = map.getSource(sourceId) as maplibregl.GeoJSONSource | undefined;
        if (source && Number.isFinite(clusterId) && top.geometry.type === 'Point') {
          try {
            const zoom = await source.getClusterExpansionZoom(clusterId);
            map.easeTo({
              center: top.geometry.coordinates as [number, number],
              zoom,
            });
          } catch {
            // Ignore cluster expansion errors
          }
        }
        return;
      }

      popupRef.current?.remove();

      if (layerId === LAYER_CITIES_POINTS) {
        const group = data.cityGroups.get(String(props.groupKey ?? ''));
        if (!group || group.length === 0) return;
        const first = group[0];
        const coords =
          top.geometry.type === 'Point'
            ? (top.geometry.coordinates as [number, number])
            : ([e.lngLat.lng, e.lngLat.lat] as [number, number]);

        const el = document.createElement('div');
        el.setAttribute('data-testid', 'map-popup');
        el.style.minWidth = '185px';
        const subtitle = [first.stateName, first.countryName].filter(Boolean).join(', ');
        el.innerHTML = `
          <div style="font-weight:700;font-size:14px;color:#00704A;">${escapeHtml(first.name)}</div>
          <div style="font-size:11px;opacity:0.75;margin-bottom:6px;">${escapeHtml(subtitle)}</div>
        `;
        for (const m of group) {
          const row = document.createElement('div');
          row.style.cssText =
            'display:flex;align-items:center;justify-content:space-between;gap:8px;padding:4px 0;border-top:1px solid rgba(128,128,128,0.2);font-size:12px;';
          const info = document.createElement('span');
          info.textContent = `${m.series} (${m.size}) ×${m.quantity}`;
          row.appendChild(info);
          if (state.canEdit) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.textContent = 'Edit';
            btn.style.cssText =
              'color:#00704A;font-weight:600;cursor:pointer;background:none;border:none;padding:0;font-size:12px;';
            btn.addEventListener('click', () => {
              popupRef.current?.remove();
              state.onEditMug(m);
            });
            row.appendChild(btn);
          }
          el.appendChild(row);
        }

        popupRef.current = new maplibregl.Popup({ closeButton: true, maxWidth: '280px' })
          .setLngLat(coords)
          .setDOMContent(el)
          .addTo(map);
        return;
      }

      if (layerId === LAYER_UNOWNED_POINTS) {
        const item = data.unownedById.get(String(props.catalogId ?? ''));
        if (!item) return;
        const coords =
          top.geometry.type === 'Point'
            ? (top.geometry.coordinates as [number, number])
            : ([e.lngLat.lng, e.lngLat.lat] as [number, number]);

        const el = document.createElement('div');
        el.setAttribute('data-testid', 'map-popup');
        el.style.minWidth = '175px';
        const sub = [item.stateName, item.countryName].filter(Boolean).join(', ');
        el.innerHTML = `
          <div style="font-weight:700;font-size:13px;">${escapeHtml(item.name)}</div>
          <div style="font-size:11px;opacity:0.75;">${escapeHtml(item.series)} • ${escapeHtml(sub)}</div>
        `;
        if (state.canEdit) {
          const addBtn = document.createElement('button');
          addBtn.type = 'button';
          addBtn.textContent = '+ I Bought This';
          addBtn.style.cssText =
            'margin-top:8px;width:100%;padding:5px 8px;background:#00704A;color:#fff;border:none;border-radius:6px;font-weight:600;font-size:12px;cursor:pointer;';
          addBtn.addEventListener('click', () => {
            popupRef.current?.remove();
            void state.onQuickAddCatalog(item);
          });
          el.appendChild(addBtn);
        }
        popupRef.current = new maplibregl.Popup({ closeButton: true, maxWidth: '260px' })
          .setLngLat(coords)
          .setDOMContent(el)
          .addTo(map);
        return;
      }

      if (layerId === LAYER_NON_US_STATES_CIRCLE) {
        const mug = data.nonUsStateMugsById.get(String(props.mugId ?? ''));
        if (!mug) return;
        popupRef.current = new maplibregl.Popup({ closeButton: true })
          .setLngLat(e.lngLat)
          .setHTML(
            `<div data-testid="map-popup">
              <div style="font-weight:700;font-size:14px;color:#00704A;">${escapeHtml(mug.name)} (Province/Region)</div>
              <div style="font-size:12px;margin-top:4px;">${escapeHtml(mug.series)} • ${escapeHtml(mug.size)} ×${mug.quantity}</div>
            </div>`,
          )
          .addTo(map);
        return;
      }

      if (layerId === LAYER_US_STATES_FILL) {
        const code = String(props.stateCode ?? '');
        const ownedList = data.usStateMugsByCode.get(code) ?? [];
        const stateName = ownedList[0]?.stateName ?? ownedList[0]?.name ?? code;
        const itemsHtml = ownedList
          .map(
            (m) =>
              `<div style="margin-top:4px;font-size:12px;">• <strong>${escapeHtml(m.series)}</strong> (${escapeHtml(m.size)}) ×${m.quantity}</div>`,
          )
          .join('');
        popupRef.current = new maplibregl.Popup({ closeButton: true })
          .setLngLat(e.lngLat)
          .setHTML(
            `<div data-testid="map-popup">
              <div style="font-weight:700;font-size:14px;color:#00704A;">${escapeHtml(stateName)} (State)</div>
              ${itemsHtml}
            </div>`,
          )
          .addTo(map);
        return;
      }

      if (layerId === LAYER_COUNTRIES_FILL || layerId === LAYER_SMALL_COUNTRIES_CIRCLE) {
        const code = String(props.countryCode ?? '');
        const ownedList = data.countryMugsByCode.get(code) ?? [];
        const countryName = ownedList[0]?.countryName ?? String(props.name ?? code);
        const itemsHtml = ownedList
          .map(
            (m) =>
              `<div style="margin-top:4px;font-size:12px;">• <strong>${escapeHtml(m.series)}</strong> (${escapeHtml(m.size)}) ×${m.quantity}</div>`,
          )
          .join('');
        popupRef.current = new maplibregl.Popup({ closeButton: true })
          .setLngLat(e.lngLat)
          .setHTML(
            `<div data-testid="map-popup">
              <div style="font-weight:700;font-size:14px;color:#00704A;">${escapeHtml(countryName)} (Country)</div>
              ${itemsHtml}
            </div>`,
          )
          .addTo(map);
      }
    });

    mapRef.current = map;

    return () => {
      popupRef.current?.remove();
      map.remove();
      mapRef.current = null;
      activeStyleUrlRef.current = '';
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Switch OpenFreeMap style cleanly when theme or config changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const nextStyle = theme === 'dark' ? config.mapStyleDarkUrl : config.mapStyleLightUrl;
    if (activeStyleUrlRef.current !== nextStyle) {
      activeStyleUrlRef.current = nextStyle;
      map.setStyle(nextStyle);
    }
  }, [theme, config.mapStyleDarkUrl, config.mapStyleLightUrl]);

  // Update GeoJSON sources & visibility whenever data or toggles change
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;
    ensureAndSyncLayers(map);
  }, [geoData, showCountries, showStates, showCities, showUnowned, theme]);

  const handleLocateMe = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const { latitude, longitude } = pos.coords;
        mapRef.current?.flyTo({ center: [longitude, latitude], zoom: 9, duration: 900 });
        onJumpToNearMe(latitude, longitude);
      },
      () => {
        setLocating(false);
      },
      { enableHighAccuracy: false, timeout: 6000 },
    );
  };

  return (
    <div
      className="relative h-full w-full overflow-hidden"
      data-testid="map-view"
      data-countries-visible={String(showCountries)}
      data-states-visible={String(showStates)}
      data-cities-visible={String(showCities)}
      data-unowned-visible={String(showUnowned)}
      data-filtered-count={String(filteredMugs.length)}
    >
      <div ref={containerRef} className="h-full w-full z-0" />

      {/* Top Filter Bar */}
      <div className="pointer-events-none absolute inset-x-3 top-3 z-20 flex flex-wrap items-center justify-between gap-2">
        <div className="pointer-events-auto flex flex-wrap items-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-3 py-2 shadow-md backdrop-blur">
          <select
            aria-label="Filter map by series"
            data-testid="map-series-filter"
            value={seriesFilter}
            onChange={(e) => setSeriesFilter(e.target.value)}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] outline-none focus:border-[#00704A]"
          >
            <option value="">All Series</option>
            {MUG_SERIES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter map by size"
            data-testid="map-size-filter"
            value={sizeFilter}
            onChange={(e) => setSizeFilter(e.target.value)}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] outline-none focus:border-[#00704A]"
          >
            <option value="">All Sizes</option>
            {MUG_SIZES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <button
            type="button"
            data-testid="map-layers-toggle"
            onClick={() => setLayersPanelOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[#00704A]"
          >
            <Layers className="h-3.5 w-3.5 text-[#00704A]" />
            Layers
          </button>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={handleLocateMe}
            disabled={locating}
            title="Fly map to current location & check Near Me"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-3 py-2 text-xs font-semibold text-[var(--text-primary)] shadow-md backdrop-blur hover:border-[#00704A] disabled:opacity-60"
          >
            <Crosshair className={`h-4 w-4 text-[#00704A] ${locating ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Locate Me</span>
          </button>

          {canEdit && (
            <button
              type="button"
              data-testid="map-add-mug-btn"
              onClick={onOpenAddModal}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#00704A] px-3.5 py-2 text-xs font-semibold text-white shadow-md hover:bg-[#005c3d]"
            >
              <Plus className="h-4 w-4" />
              Add Mug
            </button>
          )}
        </div>
      </div>

      {/* Floating Layer Toggles Panel */}
      {layersPanelOpen && (
        <div
          data-testid="map-layers-panel"
          className="absolute left-3 top-16 z-20 w-60 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 p-3 shadow-xl backdrop-blur"
        >
          <div className="mb-2 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Map Layers
          </div>
          <div className="space-y-2 text-sm">
            <label className="flex cursor-pointer items-center justify-between">
              <span className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-sm bg-[#00704A]" />
                Countries
              </span>
              <input
                type="checkbox"
                data-testid="layer-toggle-countries"
                checked={showCountries}
                onChange={(e) => setShowCountries(e.target.checked)}
                className="accent-[#00704A]"
              />
            </label>
            <label className="flex cursor-pointer items-center justify-between">
              <span className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-sm bg-[#2D8A68]" />
                States / Provinces
              </span>
              <input
                type="checkbox"
                data-testid="layer-toggle-states"
                checked={showStates}
                onChange={(e) => setShowStates(e.target.checked)}
                className="accent-[#00704A]"
              />
            </label>
            <label className="flex cursor-pointer items-center justify-between">
              <span className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full bg-[#CBA258]" />
                Cities &amp; Landmarks
              </span>
              <input
                type="checkbox"
                data-testid="layer-toggle-cities"
                checked={showCities}
                onChange={(e) => setShowCities(e.target.checked)}
                className="accent-[#00704A]"
              />
            </label>
            <div className="border-t border-[var(--border-subtle)] pt-2">
              <label className="flex cursor-pointer items-center justify-between">
                <span className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                  <Eye className="h-3.5 w-3.5" />
                  Unowned Catalog
                </span>
                <input
                  type="checkbox"
                  data-testid="layer-toggle-unowned"
                  checked={showUnowned}
                  onChange={(e) => setShowUnowned(e.target.checked)}
                  className="accent-[#00704A]"
                />
              </label>
            </div>
          </div>
        </div>
      )}

      {/* Compact Legend */}
      <div className="pointer-events-none absolute bottom-3 left-3 z-20 hidden items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 px-3 py-1.5 text-[11px] font-medium text-[var(--text-muted)] shadow backdrop-blur sm:flex">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#00704A]" /> Country
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#2D8A68]" /> State/Province
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#CBA258]" /> City/Landmark
        </span>
        <span className="font-semibold text-[var(--text-primary)]">
          {filteredMugs.length} mug{filteredMugs.length === 1 ? '' : 's'} shown
        </span>
      </div>
    </div>
  );
}
