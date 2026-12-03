import { env } from '../config/env.js';
import { requestWithRetry } from './httpClient.js';
import { cacheService } from './cacheService.js';

const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];

const CATEGORY_FILTERS = {
  restaurant: ['nwr["amenity"="restaurant"]', 'nwr["amenity"="cafe"]'],
  hospital: ['nwr["amenity"="hospital"]', 'nwr["amenity"="clinic"]'],
  pharmacy: ['nwr["amenity"="pharmacy"]'],
  park: ['nwr["leisure"="park"]', 'nwr["leisure"="garden"]'],
  tourism: ['nwr["tourism"~"attraction|museum|viewpoint|monument|gallery"]'],
  hotel: ['nwr["tourism"~"hotel|hostel|guest_house"]'],
  university: ['nwr["amenity"~"university|college"]'],
  shopping: ['nwr["shop"~"mall|supermarket|department_store"]'],
  transport: ['nwr["public_transport"="station"]', 'nwr["railway"="station"]', 'nwr["amenity"="bus_station"]'],
  atm: ['nwr["amenity"~"atm|bank|police|post_office"]'],
};

function buildOverpassQuery(lat, lon, category, radius) {
  const safeRadius = Math.min(Math.max(Number(radius) || 2500, 500), 10000);
  const filters =
    category === 'all'
      ? [
          'nwr["amenity"~"restaurant|hospital|pharmacy|university|bank|atm"]',
          'nwr["tourism"~"attraction|museum|hotel"]',
          'nwr["leisure"="park"]',
          'nwr["railway"="station"]',
        ]
      : CATEGORY_FILTERS[category] || CATEGORY_FILTERS.tourism;

  const clauses = filters.map((f) => `${f}(around:${safeRadius},${lat},${lon});`).join('\n');
  return `[out:json][timeout:15];\n(\n${clauses}\n);\nout center 40;`;
}

function classifyPlace(tags = {}, requestedCategory) {
  if (requestedCategory && requestedCategory !== 'all') return requestedCategory;
  if (tags.amenity === 'restaurant' || tags.amenity === 'cafe') return 'restaurant';
  if (tags.amenity === 'hospital' || tags.amenity === 'clinic') return 'hospital';
  if (tags.amenity === 'pharmacy') return 'pharmacy';
  if (tags.leisure === 'park' || tags.leisure === 'garden') return 'park';
  if (tags.tourism === 'hotel' || tags.tourism === 'hostel') return 'hotel';
  if (tags.tourism) return 'tourism';
  if (tags.amenity === 'university' || tags.amenity === 'college') return 'university';
  if (tags.shop) return 'shopping';
  if (tags.railway || tags.public_transport || tags.amenity === 'bus_station') return 'transport';
  if (tags.amenity === 'atm' || tags.amenity === 'bank') return 'atm';
  return 'place';
}

export const overpassService = {
  async getNearbyPlaces({ latitude, longitude, category = 'all', radius = 2500 }) {
    const latRound = Number(latitude).toFixed(3);
    const lonRound = Number(longitude).toFixed(3);
    const key = `overpass:${latRound}:${lonRound}:${category}:${radius}`;

    const { value } = await cacheService.getOrSet(key, 1800, async () => {
      const query = buildOverpassQuery(latitude, longitude, category, radius);
      let data = null;
      let lastErr = null;

      for (const endpoint of OVERPASS_ENDPOINTS) {
        try {
          data = await requestWithRetry(
            {
              method: 'POST',
              url: endpoint,
              headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                'User-Agent': env.nominatimUserAgent,
              },
              data: `data=${encodeURIComponent(query)}`,
              timeout: 16000,
            },
            { retries: 1 }
          );
          if (data?.elements) break;
        } catch (err) {
          lastErr = err;
        }
      }

      if (!data?.elements) {
        throw lastErr || new Error('Overpass API did not return place data.');
      }

      const seen = new Set();
      const places = [];

      for (const el of data.elements) {
        const lat = el.lat ?? el.center?.lat;
        const lon = el.lon ?? el.center?.lon;
        const tags = el.tags || {};
        const name = tags.name || tags['name:en'];
        if (!lat || !lon || !name) continue;

        const dedupe = `${name.toLowerCase()}-${lat.toFixed(4)}`;
        if (seen.has(dedupe)) continue;
        seen.add(dedupe);

        const addressParts = [
          tags['addr:housenumber'],
          tags['addr:street'],
          tags['addr:city'],
        ].filter(Boolean);

        const cat = classifyPlace(tags, category);
        places.push({
          id: `${el.type}-${el.id}`,
          name,
          category: cat,
          categoryLabel: tags.amenity || tags.tourism || tags.leisure || tags.shop || cat,
          address: addressParts.join(' ') || tags['addr:full'] || '',
          phone: tags.phone || tags['contact:phone'] || '',
          website: tags.website || tags['contact:website'] || '',
          latitude: lat,
          longitude: lon,
        });
      }

      return places.slice(0, 40);
    });

    return value;
  },
};
