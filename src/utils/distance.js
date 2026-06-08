/**
 * Haversine great-circle distance between two lat/lng points, in kilometres.
 * Returns null when either coordinate is missing or invalid.
 */
export const haversineKm = (a, b) => {
  if (!a || !b) return null
  const { lat: lat1, lng: lng1 } = a
  const { lat: lat2, lng: lng2 } = b
  if ([lat1, lng1, lat2, lng2].some((v) => typeof v !== 'number' || Number.isNaN(v))) return null
  const R = 6371
  const toRad = (d) => (d * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(s))
}

export const formatDistance = (km) => {
  if (km == null) return null
  if (km < 1) return `${Math.round(km * 1000)} m away`
  if (km < 10) return `${km.toFixed(1)} km away`
  return `${Math.round(km)} km away`
}

/**
 * Extract { lat, lng } from a provider record. Supports a few common field shapes
 * so this works whether the artisan profile stores `location`, `coords`, or flat fields.
 */
export const getProviderCoords = (provider) => {
  if (!provider) return null
  const loc = provider.location || provider.coords || provider.geo || null
  if (loc && typeof loc.lat === 'number' && typeof loc.lng === 'number') return { lat: loc.lat, lng: loc.lng }
  if (typeof provider.lat === 'number' && typeof provider.lng === 'number') return { lat: provider.lat, lng: provider.lng }
  return null
}