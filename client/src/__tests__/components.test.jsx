import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { DashboardSkeleton } from '../components/common/Skeleton';
import { ErrorState } from '../components/common/ErrorState';
import { CitySearchInput } from '../components/layout/CitySearchInput';
import { AirQualityPage } from '../pages/AirQualityPage';
import { weatherService } from '../services/weatherService';

vi.mock('../services/weatherService', () => ({
  weatherService: {
    searchCities: vi.fn(),
    getWeather: vi.fn(),
    getAirQuality: vi.fn(),
  },
}));

vi.mock('../context/CityContext', () => ({
  useCity: () => ({
    selectedCity: { name: 'Berlin', country: 'Germany', latitude: 52.52, longitude: 13.405 },
    airQualityData: {
      current: {
        us_aqi: 34,
        pm2_5: 8.2,
        pm10: null, // explicitly unavailable
      },
      hourly: { time: [] },
    },
    weatherData: { daily: { uv_index_max: [3.1] } },
    loading: false,
    error: null,
    refreshCityData: vi.fn(),
  }),
}));

describe('CityPulse Frontend Components', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders loading skeleton state', () => {
    render(<DashboardSkeleton />);
    expect(screen.getByTestId('dashboard-skeleton')).toBeInTheDocument();
  });

  it('renders error state and triggers retry callback', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    render(<ErrorState title="Network Error" message="Could not reach Open-Meteo" onRetry={onRetry} />);

    expect(screen.getByRole('alert')).toHaveTextContent('Network Error');
    await user.click(screen.getByRole('button', { name: /try again/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('searches cities and invokes onSelect when a result is chosen', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    weatherService.searchCities.mockResolvedValueOnce([
      {
        id: 1,
        name: 'Tokyo',
        country: 'Japan',
        admin1: 'Tokyo',
        latitude: 35.6762,
        longitude: 139.6503,
      },
    ]);

    render(<CitySearchInput onSelect={onSelect} />);
    const input = screen.getByPlaceholderText(/search any city worldwide/i);
    await user.type(input, 'Tokyo');

    await waitFor(() => {
      expect(weatherService.searchCities).toHaveBeenCalledWith('Tokyo', expect.any(Object));
    });

    const option = await screen.findByRole('option');
    expect(option).toHaveTextContent('Tokyo');
    await user.click(option);
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ name: 'Tokyo' }));
  });

  it('renders AirQualityPage and labels unavailable pollutant metrics accurately', () => {
    render(
      <MemoryRouter>
        <AirQualityPage />
      </MemoryRouter>
    );

    expect(screen.getByText(/Berlin/)).toBeInTheDocument();
    expect(screen.getByText('34')).toBeInTheDocument();
    expect(screen.getByText('8.2')).toBeInTheDocument();
    expect(screen.getAllByText('Unavailable').length).toBeGreaterThan(0);
  });
});
