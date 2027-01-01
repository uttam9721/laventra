const LaunchLocation = require('../models/LaunchLocation.model');

const EARTH_RADIUS_KM = 6371.0088;

/**
 * Simplified high-accuracy WGS84 boundary polygon for Himachal Pradesh
 * focused on the western/southern border adjacent to Punjab, Chandigarh, and Haryana,
 * plus the northern/eastern perimeter. Coordinates in [longitude, latitude].
 * Source: OpenStreetMap / Survey of India administrative state boundary vertices.
 */
const HIMACHAL_BOUNDARY_POLYGON = [
  [75.605, 32.515], // Chamba NW near Ravi / Pathankot
  [75.685, 32.390], // Dalhousie / Pathankot-Chamba border
  [75.810, 32.285], // Nurpur / Pathankot border
  [75.855, 32.165], // Indora / Mukerian border
  [75.925, 32.045], // Pong Dam West / Mukerian-Dasuya border
  [76.020, 31.915], // Talwara / Dasuya border
  [76.115, 31.785], // Amb / Hoshiarpur border
  [76.195, 31.645], // Gagret / Hoshiarpur border
  [76.265, 31.525], // Una North / Hoshiarpur border
  [76.345, 31.415], // Una / Nangal border
  [76.435, 31.335], // Mehatpur / Nangal border
  [76.535, 31.245], // Bhakra / Anandpur Sahib border
  [76.595, 31.125], // Swarghat / Kiratpur-Rupnagar border
  [76.685, 31.015], // Nalagarh West / Rupnagar border
  [76.765, 30.925], // Baddi / Kurali-New Chandigarh border
  [76.895, 30.845], // Barotiwala / Parwanoo-Panchkula border
  [76.965, 30.815], // Parwanoo / Kalka border
  [77.085, 30.725], // Sirmaur West / Panchkula border
  [77.265, 30.565], // Nahan / Naraingarh border
  [77.595, 30.435], // Paonta Sahib / Yamunanagar border
  [77.825, 30.865], // Sirmaur-Uttarakhand East
  [78.455, 31.385], // Kinnaur SE
  [78.985, 32.125], // Kinnaur-Spiti East
  [78.415, 32.895], // Spiti North
  [77.315, 33.145], // Lahaul North
  [76.415, 32.985], // Pangi / Chamba North
  [75.605, 32.515], // Close polygon
];

function toRadians(deg) {
  return (deg * Math.PI) / 180;
}

function haversineKm(lat1, lon1, lat2, lon2) {
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a));
}

/**
 * Computes minimum spherical distance (in km) from point (lat, lng)
 * to segment [(lon1, lat1) -> (lon2, lat2)] using equirectangular local projection
 * followed by exact Haversine distance to the closest point on the segment.
 */
function pointToSegmentDistanceKm(lat, lng, segA, segB) {
  const [lon1, lat1] = segA;
  const [lon2, lat2] = segB;
  const avgLatRad = toRadians((lat1 + lat2 + lat) / 3);
  const cosLat = Math.cos(avgLatRad);

  const px = lng * cosLat;
  const py = lat;
  const ax = lon1 * cosLat;
  const ay = lat1;
  const bx = lon2 * cosLat;
  const by = lat2;

  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  let t = 0;
  if (lenSq > 0) {
    t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  }
  const closestLon = lon1 + t * (lon2 - lon1);
  const closestLat = lat1 + t * (lat2 - lat1);
  return haversineKm(lat, lng, closestLat, closestLon);
}

/**
 * Returns the minimum distance in km from a coordinate to the Himachal Pradesh boundary polygon.
 */
function distanceToHpBoundaryKm(latitude, longitude) {
  let minKm = Infinity;
  for (let i = 0; i < HIMACHAL_BOUNDARY_POLYGON.length - 1; i += 1) {
    const d = pointToSegmentDistanceKm(
      latitude,
      longitude,
      HIMACHAL_BOUNDARY_POLYGON[i],
      HIMACHAL_BOUNDARY_POLYGON[i + 1],
    );
    if (d < minKm) minKm = d;
  }
  return Math.round(minKm * 10) / 10;
}

function slugifyCityId(name) {
  return String(name || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

const INITIAL_LAUNCH_SEEDS = [
  // --- PRIMARY_LAUNCH (19 cities) ---
  { stateName: 'Karnataka', stateCode: 'KA', cityName: 'Bangalore', cityAliases: ['Bengaluru'], latitude: 12.9716, longitude: 77.5946, category: 'PRIMARY_LAUNCH' },
  { stateName: 'Maharashtra', stateCode: 'MH', cityName: 'Mumbai', cityAliases: ['Bombay', 'Navi Mumbai'], latitude: 19.076, longitude: 72.8777, category: 'PRIMARY_LAUNCH' },
  { stateName: 'Maharashtra', stateCode: 'MH', cityName: 'Pune', cityAliases: [], latitude: 18.5204, longitude: 73.8567, category: 'PRIMARY_LAUNCH' },
  { stateName: 'Delhi', stateCode: 'DL', stateAliases: ['Delhi NCR', 'New Delhi', 'NCT of Delhi'], cityName: 'Delhi', cityAliases: ['New Delhi', 'Delhi NCR'], latitude: 28.6139, longitude: 77.209, category: 'PRIMARY_LAUNCH' },
  { stateName: 'Uttar Pradesh', stateCode: 'UP', stateAliases: ['Delhi NCR'], cityName: 'Noida', cityAliases: ['Greater Noida'], latitude: 28.5355, longitude: 77.391, category: 'PRIMARY_LAUNCH' },
  { stateName: 'Uttar Pradesh', stateCode: 'UP', stateAliases: ['Delhi NCR'], cityName: 'Ghaziabad', cityAliases: [], latitude: 28.6692, longitude: 77.4538, category: 'PRIMARY_LAUNCH' },
  { stateName: 'West Bengal', stateCode: 'WB', cityName: 'Kolkata', cityAliases: ['Calcutta'], latitude: 22.5726, longitude: 88.3639, category: 'PRIMARY_LAUNCH' },
  { stateName: 'Telangana', stateCode: 'TS', cityName: 'Hyderabad', cityAliases: [], latitude: 17.385, longitude: 78.4867, category: 'PRIMARY_LAUNCH' },
  { stateName: 'Uttar Pradesh', stateCode: 'UP', cityName: 'Lucknow', cityAliases: [], latitude: 26.8467, longitude: 80.9462, category: 'PRIMARY_LAUNCH' },
  { stateName: 'Uttar Pradesh', stateCode: 'UP', cityName: 'Kanpur', cityAliases: [], latitude: 26.4499, longitude: 80.3319, category: 'PRIMARY_LAUNCH' },
  { stateName: 'Uttar Pradesh', stateCode: 'UP', cityName: 'Agra', cityAliases: [], latitude: 27.1767, longitude: 78.0081, category: 'PRIMARY_LAUNCH' },
  { stateName: 'Uttar Pradesh', stateCode: 'UP', cityName: 'Varanasi', cityAliases: ['Banaras', 'Kashi'], latitude: 25.3176, longitude: 82.9739, category: 'PRIMARY_LAUNCH' },
  { stateName: 'Uttar Pradesh', stateCode: 'UP', cityName: 'Lakhimpur Kheri', cityAliases: ['Lakhimpur'], latitude: 27.9462, longitude: 80.7794, category: 'PRIMARY_LAUNCH' },
  { stateName: 'Rajasthan', stateCode: 'RJ', cityName: 'Jaipur', cityAliases: [], latitude: 26.9124, longitude: 75.7873, category: 'PRIMARY_LAUNCH' },
  { stateName: 'Madhya Pradesh', stateCode: 'MP', cityName: 'Indore', cityAliases: [], latitude: 22.7196, longitude: 75.8577, category: 'PRIMARY_LAUNCH' },
  { stateName: 'Madhya Pradesh', stateCode: 'MP', cityName: 'Bhopal', cityAliases: [], latitude: 23.2599, longitude: 77.4126, category: 'PRIMARY_LAUNCH' },
  { stateName: 'Gujarat', stateCode: 'GJ', cityName: 'Ahmedabad', cityAliases: [], latitude: 23.0225, longitude: 72.5714, category: 'PRIMARY_LAUNCH' },
  { stateName: 'Bihar', stateCode: 'BR', cityName: 'Patna', cityAliases: [], latitude: 25.5941, longitude: 85.1376, category: 'PRIMARY_LAUNCH' },

  // --- HIMACHAL_LAUNCH (20 cities) ---
  { stateName: 'Himachal Pradesh', stateCode: 'HP', cityName: 'Shimla', latitude: 31.1048, longitude: 77.1734, category: 'HIMACHAL_LAUNCH' },
  { stateName: 'Himachal Pradesh', stateCode: 'HP', cityName: 'Manali', latitude: 32.2432, longitude: 77.1892, category: 'HIMACHAL_LAUNCH' },
  { stateName: 'Himachal Pradesh', stateCode: 'HP', cityName: 'Dharamshala', cityAliases: ['Dharamsala'], latitude: 32.219, longitude: 76.3234, category: 'HIMACHAL_LAUNCH' },
  { stateName: 'Himachal Pradesh', stateCode: 'HP', cityName: 'Mandi', latitude: 31.7088, longitude: 76.932, category: 'HIMACHAL_LAUNCH' },
  { stateName: 'Himachal Pradesh', stateCode: 'HP', cityName: 'Solan', latitude: 30.9045, longitude: 77.0967, category: 'HIMACHAL_LAUNCH' },
  { stateName: 'Himachal Pradesh', stateCode: 'HP', cityName: 'Kullu', latitude: 31.9579, longitude: 77.1095, category: 'HIMACHAL_LAUNCH' },
  { stateName: 'Himachal Pradesh', stateCode: 'HP', cityName: 'Hamirpur', latitude: 31.6862, longitude: 76.5213, category: 'HIMACHAL_LAUNCH' },
  { stateName: 'Himachal Pradesh', stateCode: 'HP', cityName: 'Una', latitude: 31.4685, longitude: 76.2708, category: 'HIMACHAL_LAUNCH' },
  { stateName: 'Himachal Pradesh', stateCode: 'HP', cityName: 'Bilaspur', latitude: 31.3396, longitude: 76.7611, category: 'HIMACHAL_LAUNCH' },
  { stateName: 'Himachal Pradesh', stateCode: 'HP', cityName: 'Chamba', latitude: 32.5534, longitude: 76.1258, category: 'HIMACHAL_LAUNCH' },
  { stateName: 'Himachal Pradesh', stateCode: 'HP', cityName: 'Kangra', latitude: 32.0998, longitude: 76.2691, category: 'HIMACHAL_LAUNCH' },
  { stateName: 'Himachal Pradesh', stateCode: 'HP', cityName: 'Palampur', latitude: 32.1109, longitude: 76.5363, category: 'HIMACHAL_LAUNCH' },
  { stateName: 'Himachal Pradesh', stateCode: 'HP', cityName: 'Baddi', latitude: 30.9578, longitude: 76.7914, category: 'HIMACHAL_LAUNCH' },
  { stateName: 'Himachal Pradesh', stateCode: 'HP', cityName: 'Nahan', latitude: 30.5596, longitude: 77.2958, category: 'HIMACHAL_LAUNCH' },
  { stateName: 'Himachal Pradesh', stateCode: 'HP', cityName: 'Kasauli', latitude: 30.8992, longitude: 76.9649, category: 'HIMACHAL_LAUNCH' },
  { stateName: 'Himachal Pradesh', stateCode: 'HP', cityName: 'Dalhousie', latitude: 32.5387, longitude: 75.971, category: 'HIMACHAL_LAUNCH' },
  { stateName: 'Himachal Pradesh', stateCode: 'HP', cityName: 'Sundernagar', cityAliases: ['Sundar Nagar'], latitude: 31.5313, longitude: 76.8902, category: 'HIMACHAL_LAUNCH' },
  { stateName: 'Himachal Pradesh', stateCode: 'HP', cityName: 'Parwanoo', latitude: 30.8372, longitude: 76.9614, category: 'HIMACHAL_LAUNCH' },
  { stateName: 'Himachal Pradesh', stateCode: 'HP', cityName: 'Nalagarh', latitude: 31.0422, longitude: 76.7161, category: 'HIMACHAL_LAUNCH' },
  { stateName: 'Himachal Pradesh', stateCode: 'HP', cityName: 'Baijnath', latitude: 32.0528, longitude: 76.6458, category: 'HIMACHAL_LAUNCH' },

  // --- CHANDIGARH_LAUNCH (Explicitly enabled) ---
  { stateName: 'Chandigarh', stateCode: 'CH', stateAliases: ['Chandigarh UT'], cityName: 'Chandigarh', latitude: 30.7333, longitude: 76.7794, category: 'CHANDIGARH_LAUNCH', explicitOverride: true },
  { stateName: 'Punjab', stateCode: 'PB', cityName: 'Mohali', cityAliases: ['SAS Nagar', 'S.A.S. Nagar'], latitude: 30.7046, longitude: 76.7179, category: 'CHANDIGARH_LAUNCH', explicitOverride: true },

  // --- PUNJAB_NEAR_HIMACHAL (Geographically verified <= 50 km from HP boundary) ---
  { stateName: 'Punjab', stateCode: 'PB', cityName: 'Pathankot', latitude: 32.2643, longitude: 75.6421, category: 'PUNJAB_NEAR_HIMACHAL' },
  { stateName: 'Punjab', stateCode: 'PB', cityName: 'Gurdaspur', latitude: 32.0419, longitude: 75.4053, category: 'PUNJAB_NEAR_HIMACHAL' },
  { stateName: 'Punjab', stateCode: 'PB', cityName: 'Mukerian', latitude: 31.9531, longitude: 75.6164, category: 'PUNJAB_NEAR_HIMACHAL' },
  { stateName: 'Punjab', stateCode: 'PB', cityName: 'Dasuya', latitude: 31.8169, longitude: 75.6619, category: 'PUNJAB_NEAR_HIMACHAL' },
  { stateName: 'Punjab', stateCode: 'PB', cityName: 'Hoshiarpur', latitude: 31.5143, longitude: 75.9115, category: 'PUNJAB_NEAR_HIMACHAL' },
  { stateName: 'Punjab', stateCode: 'PB', cityName: 'Nangal', latitude: 31.3833, longitude: 76.3833, category: 'PUNJAB_NEAR_HIMACHAL' },
  { stateName: 'Punjab', stateCode: 'PB', cityName: 'Anandpur Sahib', latitude: 31.2359, longitude: 76.4988, category: 'PUNJAB_NEAR_HIMACHAL' },
  { stateName: 'Punjab', stateCode: 'PB', cityName: 'Rupnagar', cityAliases: ['Ropar'], latitude: 30.9664, longitude: 76.5331, category: 'PUNJAB_NEAR_HIMACHAL' },
  { stateName: 'Punjab', stateCode: 'PB', cityName: 'Nurpur Bedi', cityAliases: ['Nurpur Road'], latitude: 31.1642, longitude: 76.3958, category: 'PUNJAB_NEAR_HIMACHAL' },
  { stateName: 'Punjab', stateCode: 'PB', cityName: 'Sujanpur', latitude: 32.3167, longitude: 75.6167, category: 'PUNJAB_NEAR_HIMACHAL' },
  { stateName: 'Punjab', stateCode: 'PB', cityName: 'Garhshankar', latitude: 31.2167, longitude: 76.15, category: 'PUNJAB_NEAR_HIMACHAL' },
  { stateName: 'Punjab', stateCode: 'PB', cityName: 'Morinda', latitude: 30.7908, longitude: 76.4989, category: 'PUNJAB_NEAR_HIMACHAL' },
  { stateName: 'Punjab', stateCode: 'PB', cityName: 'Kurali', latitude: 30.8292, longitude: 76.5789, category: 'PUNJAB_NEAR_HIMACHAL' },
  { stateName: 'Punjab', stateCode: 'PB', cityName: 'Kharar', latitude: 30.7463, longitude: 76.6468, category: 'PUNJAB_NEAR_HIMACHAL' },
  { stateName: 'Punjab', stateCode: 'PB', cityName: 'Zirakpur', latitude: 30.6425, longitude: 76.8173, category: 'PUNJAB_NEAR_HIMACHAL' },
  { stateName: 'Punjab', stateCode: 'PB', cityName: 'Dera Bassi', cityAliases: ['Derabassi'], latitude: 30.5872, longitude: 76.8427, category: 'PUNJAB_NEAR_HIMACHAL' },
  { stateName: 'Punjab', stateCode: 'PB', cityName: 'New Chandigarh', cityAliases: ['Mullanpur Garibdas', 'Mullanpur'], latitude: 30.7985, longitude: 76.716, category: 'PUNJAB_NEAR_HIMACHAL' },

  // --- INACTIVE / UNSUPPORTED BY DEFAULT (for verification & future expansion) ---
  { stateName: 'Punjab', stateCode: 'PB', cityName: 'Amritsar', latitude: 31.634, longitude: 74.8723, category: 'PUNJAB_NEAR_HIMACHAL', forceInactive: true },
  { stateName: 'Tamil Nadu', stateCode: 'TN', cityName: 'Chennai', latitude: 13.0827, longitude: 80.2707, category: 'PRIMARY_LAUNCH', forceInactive: true },
];

let seededOnce = false;

async function ensureLaunchLocationsSeeded() {
  if (seededOnce) return;
  const count = await LaunchLocation.countDocuments();
  if (count > 0) {
    seededOnce = true;
    return;
  }

  const docs = INITIAL_LAUNCH_SEEDS.map((item) => {
    const cityId = slugifyCityId(item.cityName);
    let distanceFromHpKm = null;
    let isActive = !item.forceInactive;
    let geoVerificationStatus = 'verified';

    if (item.category === 'PUNJAB_NEAR_HIMACHAL' || item.category === 'CHANDIGARH_LAUNCH') {
      distanceFromHpKm = distanceToHpBoundaryKm(item.latitude, item.longitude);
      if (item.explicitOverride) {
        isActive = true;
        geoVerificationStatus = 'explicit_override';
      } else if (item.forceInactive || distanceFromHpKm > 50) {
        isActive = false;
        geoVerificationStatus = distanceFromHpKm > 50 ? 'rejected' : 'pending_review';
      } else {
        isActive = true;
        geoVerificationStatus = 'verified';
      }
    } else if (item.forceInactive) {
      isActive = false;
      geoVerificationStatus = 'pending_review';
    }

    return {
      stateName: item.stateName,
      stateCode: item.stateCode,
      stateAliases: item.stateAliases || [],
      cityName: item.cityName,
      cityId,
      cityAliases: item.cityAliases || [],
      latitude: item.latitude,
      longitude: item.longitude,
      location: { type: 'Point', coordinates: [item.longitude, item.latitude] },
      isActive,
      category: item.category,
      distanceFromHpKm,
      geoVerificationStatus,
      activationHistory: [
        {
          action: isActive ? 'activated' : 'created',
          byAdminEmail: 'system-seed',
          reason: item.explicitOverride
            ? 'Explicitly enabled for Chandigarh/Mohali launch'
            : item.category === 'PUNJAB_NEAR_HIMACHAL'
              ? `HP boundary distance: ${distanceFromHpKm} km`
              : 'Initial launch configuration',
        },
      ],
    };
  });

  await LaunchLocation.insertMany(docs, { ordered: false }).catch(() => {});
  seededOnce = true;
}

function normalizeToken(val) {
  return String(val || '').trim().toLowerCase();
}

function matchesLocationName(doc, stateInput, cityInput) {
  const s = normalizeToken(stateInput);
  const c = normalizeToken(cityInput);
  const stateMatches =
    !s ||
    normalizeToken(doc.stateName) === s ||
    normalizeToken(doc.stateCode) === s ||
    (doc.stateAliases || []).some((a) => normalizeToken(a) === s);
  const cityMatches =
    normalizeToken(doc.cityName) === c ||
    normalizeToken(doc.cityId) === slugifyCityId(c) ||
    (doc.cityAliases || []).some((a) => normalizeToken(a) === c);
  return stateMatches && cityMatches;
}

async function validateAndResolveLaunchLocation(stateInput, cityInput, countryInput = 'India') {
  await ensureLaunchLocationsSeeded();
  const country = String(countryInput || 'India').trim();
  if (country && normalizeToken(country) !== 'india') {
    return { valid: false, reason: 'Currently available only in selected Indian cities.' };
  }
  const cleanCity = String(cityInput || '').trim();
  const cleanState = String(stateInput || '').trim();
  if (!cleanCity || !cleanState) {
    return { valid: false, reason: 'Both state and city are required.' };
  }

  const activeLocations = await LaunchLocation.find({ isActive: true }).lean();
  const match = activeLocations.find((loc) => matchesLocationName(loc, cleanState, cleanCity));
  if (!match) {
    return {
      valid: false,
      reason: `${cleanCity}, ${cleanState} is not yet launched. Join our waitlist to get notified!`,
    };
  }

  return {
    valid: true,
    location: match,
    canonicalState: match.stateName,
    canonicalStateCode: match.stateCode,
    canonicalCity: match.cityName,
    cityId: match.cityId,
    coordinates: [match.longitude, match.latitude],
  };
}

module.exports = {
  HIMACHAL_BOUNDARY_POLYGON,
  INITIAL_LAUNCH_SEEDS,
  distanceToHpBoundaryKm,
  slugifyCityId,
  ensureLaunchLocationsSeeded,
  validateAndResolveLaunchLocation,
};
