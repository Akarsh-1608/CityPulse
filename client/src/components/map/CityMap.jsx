import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet';
import L from 'leaflet';

function createPinIcon(color = '#1c5ef5', label = '') {
  return L.divIcon({
    className: 'citypulse-map-pin',
    html: `<div style="display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:9999px;background:${color};border:2.5px solid #ffffff;box-shadow:0 2px 6px rgba(15,23,42,0.35);color:#fff;font-size:11px;font-weight:700;">${label}</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
  });
}

const CITY_ICON = createPinIcon('#1c5ef5', '★');
const USER_ICON = createPinIcon('#10b981', '●');
const PLACE_ICON = createPinIcon('#f97316', '•');
const SELECTED_PLACE_ICON = createPinIcon('#e11d48', '✦');

function RecenterMap({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center && center[0] !== undefined && center[1] !== undefined) {
      map.setView(center, map.getZoom(), { animate: true });
    }
  }, [center, map]);
  return null;
}

export function CityMap({
  center,
  cityName,
  userCoords,
  places = [],
  selectedPlace,
  onSelectPlace,
  radius = 3000,
  showWeatherOverlay,
  weatherSummary,
  showAqiOverlay,
  aqiSummary,
}) {
  const mapCenter = [center.latitude, center.longitude];

  return (
    <div className="relative h-[340px] sm:h-[440px] lg:h-[520px] w-full overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
      <MapContainer center={mapCenter} zoom={13} className="h-full w-full" scrollWheelZoom>
        <RecenterMap center={mapCenter} />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <Circle
          center={mapCenter}
          radius={radius}
          pathOptions={{
            color: '#337dff',
            fillColor: '#337dff',
            fillOpacity: 0.06,
            weight: 1.5,
            dashArray: '5 5',
          }}
        />

        <Marker position={mapCenter} icon={CITY_ICON}>
          <Popup>
            <div className="text-xs">
              <p className="font-bold text-slate-900">{cityName}</p>
              <p className="text-slate-500">
                {center.latitude.toFixed(4)}, {center.longitude.toFixed(4)}
              </p>
              {weatherSummary && (
                <p className="mt-1 font-medium text-brand-700">{weatherSummary}</p>
              )}
            </div>
          </Popup>
        </Marker>

        {userCoords && (
          <Marker position={[userCoords.latitude, userCoords.longitude]} icon={USER_ICON}>
            <Popup>
              <div className="text-xs font-semibold text-emerald-700">Your Current Location</div>
            </Popup>
          </Marker>
        )}

        {places.map((place) => {
          const isSelected = selectedPlace?.id === place.id;
          return (
            <Marker
              key={place.id}
              position={[place.latitude, place.longitude]}
              icon={isSelected ? SELECTED_PLACE_ICON : PLACE_ICON}
              eventHandlers={{
                click: () => onSelectPlace?.(place),
              }}
            >
              <Popup>
                <div className="min-w-[160px] text-xs">
                  <p className="font-semibold text-slate-900">{place.name}</p>
                  <p className="capitalize text-slate-500">{place.categoryLabel || place.category}</p>
                  {place.address && <p className="mt-1 text-slate-600">{place.address}</p>}
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>

      {/* Weather & AQI Map Overlays */}
      {(showWeatherOverlay || showAqiOverlay) && (
        <div className="pointer-events-none absolute right-2 top-2 sm:right-3 sm:top-3 z-[400] flex max-w-[175px] sm:max-w-xs flex-col gap-1.5 sm:gap-2">
          {showWeatherOverlay && weatherSummary && (
            <div className="pointer-events-auto rounded-lg border border-slate-200/90 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 px-3 py-2 text-xs shadow-md backdrop-blur">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-brand-600 dark:text-brand-400">
                Weather Layer
              </span>
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {weatherSummary}
              </span>
            </div>
          )}
          {showAqiOverlay && aqiSummary && (
            <div className="pointer-events-auto rounded-lg border border-slate-200/90 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 px-3 py-2 text-xs shadow-md backdrop-blur">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                Air Quality Layer
              </span>
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {aqiSummary}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
