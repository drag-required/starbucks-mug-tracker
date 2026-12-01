import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { StatsResponse } from '@starbucks-mug-tracker/shared';
import { MugModal } from '../components/MugModal';
import { NearMeView } from '../components/NearMeView';
import { StatsView } from '../components/StatsView';

describe('Client components', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders NearMeView 3-tier results and non-HTTPS hint when insecure context', async () => {
    Object.defineProperty(window, 'isSecureContext', {
      value: false,
      configurable: true,
    });

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/api/geocode/search')) {
        return new Response(
          JSON.stringify({
            items: [
              {
                displayName: 'Seattle, Washington, United States',
                city: 'Seattle',
                stateCode: 'US-WA',
                stateName: 'Washington',
                countryCode: 'US',
                countryName: 'United States',
                latitude: 47.6062,
                longitude: -122.3321,
                source: 'local',
              },
            ],
          }),
          { status: 200 },
        );
      }
      if (url.includes('/api/near-me')) {
        return new Response(
          JSON.stringify({
            detectedLocation: {
              latitude: 47.6062,
              longitude: -122.3321,
              city: 'Seattle',
              stateCode: 'US-WA',
              stateName: 'Washington',
              countryCode: 'US',
              countryName: 'United States',
              displayName: 'Seattle, Washington, United States',
              source: 'offline-fallback',
            },
            radiusKm: 80,
            cityTier: {
              level: 'city',
              label: 'Seattle',
              owned: [
                {
                  id: 'u1',
                  catalogId: null,
                  name: 'Seattle',
                  level: 'city',
                  series: 'Been There',
                  size: '14oz Mug',
                  countryCode: 'US',
                  countryName: 'United States',
                  stateCode: 'US-WA',
                  stateName: 'Washington',
                  city: 'Seattle',
                  latitude: 47.6062,
                  longitude: -122.3321,
                  quantity: 1,
                  acquiredDate: null,
                  notes: '',
                  createdAt: '2026-01-01T00:00:00Z',
                  updatedAt: '2026-01-01T00:00:00Z',
                },
              ],
              availableCatalog: [],
            },
            stateTier: {
              level: 'state',
              label: 'Washington',
              owned: [],
              availableCatalog: [],
            },
            countryTier: {
              level: 'country',
              label: 'United States',
              owned: [],
              availableCatalog: [],
            },
            nearbySpots: [],
          }),
          { status: 200 },
        );
      }
      return new Response('{}', { status: 404 });
    });

    const user = userEvent.setup();
    render(
      <NearMeView
        canEdit={true}
        onQuickAddCatalog={vi.fn(async () => {})}
        onAddCustomForLocation={vi.fn()}
      />,
    );

    expect(screen.getByTestId('non-https-warning')).toBeInTheDocument();

    await user.type(screen.getByTestId('near-me-search-input'), 'Seattle');
    await user.click(screen.getByTestId('near-me-search-btn'));

    await waitFor(() => {
      expect(screen.getByTestId('detected-location-name')).toHaveTextContent(
        'Seattle, Washington, United States',
      );
    });
    expect(screen.getByTestId('tier-city')).toHaveTextContent('OWNED (1)');
    expect(screen.getByTestId('tier-state')).toHaveTextContent('NOT OWNED YET');
  });

  it('validates required fields in MugModal', async () => {
    const user = userEvent.setup();
    const onSaveNew = vi.fn(async () => {});
    render(
      <MugModal
        catalog={[]}
        onClose={vi.fn()}
        onSaveNew={onSaveNew}
        onSaveEdit={vi.fn(async () => {})}
      />,
    );

    await user.click(screen.getByTestId('modal-mode-custom'));
    await user.click(screen.getByTestId('mug-save-btn'));

    expect(screen.getByRole('alert')).toHaveTextContent('Mug name is required.');
    expect(onSaveNew).not.toHaveBeenCalled();
  });

  it('renders StatsView KPIs accurately', () => {
    const stats: StatsResponse = {
      uniqueMugs: 4,
      totalQuantity: 5,
      countriesCount: 2,
      usStatesCount: 1,
      usStatesTotal: 50,
      nonUsStatesCount: 0,
      citiesCount: 2,
      byLevel: [{ label: 'city', uniqueMugs: 2, totalQuantity: 3 }],
      bySeries: [{ label: 'Discovery Series', uniqueMugs: 3, totalQuantity: 4 }],
      bySize: [{ label: '14oz Mug', uniqueMugs: 4, totalQuantity: 5 }],
      topCountries: [
        { countryCode: 'US', countryName: 'United States', uniqueMugs: 3, totalQuantity: 4 },
      ],
      catalogProgress: {
        ownedCatalogCount: 2,
        totalCatalogCount: 200,
        bySeries: [{ series: 'Discovery Series', ownedCatalogCount: 2, totalCatalogCount: 80 }],
      },
      timeline: [{ month: '2026-05', count: 4, quantity: 5 }],
    };

    render(<StatsView stats={stats} />);
    expect(screen.getByTestId('kpi-total-mugs')).toHaveTextContent('4');
    expect(screen.getByTestId('kpi-us-states')).toHaveTextContent('1 / 50');
    expect(screen.getByTestId('kpi-countries')).toHaveTextContent('2');
  });
});
