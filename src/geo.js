// Location helpers. The pilot covers Carrboro and Chapel Hill, so the default
// is between the two downtowns, and the app works before (or without) the
// user sharing their location.

export const DEFAULT_LOCATION = { lat: 35.9115, lng: -79.0650, label: 'Carrboro & Chapel Hill', precise: false };
export const RADIUS_MI = 10;

// Places, trails and events outside these towns are kept in the data but not
// shown until we expand (next: Durham, then Raleigh). Items with no city show.
export const PILOT_CITIES = ['Carrboro', 'Chapel Hill'];
export const inPilot = (item) => !item.city || PILOT_CITIES.includes(item.city);

export function milesBetween(a, b) {
  if (!a || !b || a.lat == null || b.lat == null) return null;
  const R = 3958.8;
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function getLocation() {
  try {
    const saved = JSON.parse(localStorage.getItem('hl.loc') || 'null');
    if (saved && typeof saved.lat === 'number') return saved;
  } catch { /* ignore */ }
  return DEFAULT_LOCATION;
}

export function requestLocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('unsupported'));
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const loc = { lat: +pos.coords.latitude.toFixed(3), lng: +pos.coords.longitude.toFixed(3), label: null, precise: true };
        try { localStorage.setItem('hl.loc', JSON.stringify(loc)); } catch { /* ignore */ }
        resolve(loc);
      },
      (err) => reject(err),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 15 * 60 * 1000 },
    );
  });
}
