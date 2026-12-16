const LOCATION_CACHE_KEY = 'laventra_detected_location';

export const INDIAN_STATES = [
  'Andhra Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Tamil Nadu',
  'Telangana',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Other',
];

export function normalizeStateName(rawState) {
  const raw = String(rawState || '').trim();
  if (!raw) return '';
  if (/delhi/i.test(raw)) return 'Delhi';
  const exact = INDIAN_STATES.find(
    (st) => st.toLowerCase() === raw.toLowerCase()
  );
  if (exact) return exact;
  const partial = INDIAN_STATES.find(
    (st) =>
      st !== 'Other' &&
      (raw.toLowerCase().includes(st.toLowerCase()) ||
        st.toLowerCase().includes(raw.toLowerCase()))
  );
  return partial || raw;
}

export function getCachedLocation() {
  try {
    const raw = localStorage.getItem(LOCATION_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.city ? parsed : null;
  } catch {
    return null;
  }
}

async function fetchReverseGeocode(lat, lon) {
  const params = new URLSearchParams({ localityLanguage: 'en' });
  if (typeof lat === 'number' && typeof lon === 'number') {
    params.set('latitude', String(lat));
    params.set('longitude', String(lon));
  }
  const res = await fetch(
    `https://api.bigdatacloud.net/data/reverse-geocode-client?${params.toString()}`
  );
  if (!res.ok) return null;
  const data = await res.json();
  const city = String(
    data?.city || data?.locality || data?.principalSubdivision || ''
  ).trim();
  const state = normalizeStateName(data?.principalSubdivision || '');
  const country = String(data?.countryName || 'India').trim();
  if (!city && !state) return null;
  const result = {
    city,
    state,
    country,
    detectedAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(LOCATION_CACHE_KEY, JSON.stringify(result));
  } catch {
    // ignore storage errors
  }
  return result;
}

function getBrowserCoordinates(timeoutMs = 5000) {
  return new Promise((resolve) => {
    if (
      typeof window === 'undefined' ||
      typeof navigator === 'undefined' ||
      !navigator.geolocation
    ) {
      resolve(null);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
        });
      },
      () => resolve(null),
      {
        enableHighAccuracy: false,
        timeout: timeoutMs,
        maximumAge: 300000,
      }
    );
  });
}

export async function detectCurrentLocation({ timeoutMs = 5000 } = {}) {
  try {
    const coords = await getBrowserCoordinates(timeoutMs);
    if (coords) {
      const gpsLocation = await fetchReverseGeocode(coords.lat, coords.lon);
      if (gpsLocation?.city) return gpsLocation;
    }
    const ipLocation = await fetchReverseGeocode();
    if (ipLocation?.city) return ipLocation;
  } catch {
    // ignore location errors so auth flow never fails
  }
  return getCachedLocation();
}
