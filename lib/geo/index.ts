/**
 * Geographic utility functions for distance calculations
 */

/**
 * Calculate the distance between two points using the Haversine formula
 * @param lat1 Latitude of point 1 in degrees
 * @param lon1 Longitude of point 1 in degrees
 * @param lat2 Latitude of point 2 in degrees
 * @param lon2 Longitude of point 2 in degrees
 * @returns Distance in miles
 */
export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 3959; // Earth's radius in miles
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  
  return R * c;
}

function toRadians(degrees: number): number {
  return degrees * (Math.PI / 180);
}

/**
 * Check if a point is within a given radius of another point
 * @param centerLat Latitude of center point
 * @param centerLon Longitude of center point
 * @param pointLat Latitude of point to check
 * @param pointLon Longitude of point to check
 * @param radiusMiles Radius in miles
 * @returns Whether the point is within the radius
 */
export function isWithinRadius(
  centerLat: number,
  centerLon: number,
  pointLat: number,
  pointLon: number,
  radiusMiles: number
): boolean {
  const distance = calculateDistance(centerLat, centerLon, pointLat, pointLon);
  return distance <= radiusMiles;
}

/**
 * Calculate bounding box for a given center and radius
 * Useful for database queries to filter candidates before exact distance calculation
 * @param lat Center latitude
 * @param lon Center longitude
 * @param radiusMiles Radius in miles
 * @returns Bounding box coordinates
 */
export function getBoundingBox(
  lat: number,
  lon: number,
  radiusMiles: number
): {
  minLat: number;
  maxLat: number;
  minLon: number;
  maxLon: number;
} {
  // Approximate degrees per mile
  const latDegPerMile = 1 / 69; // ~69 miles per degree of latitude
  const lonDegPerMile = 1 / (69.172 * Math.cos(toRadians(lat))); // Varies with latitude
  
  const latDelta = radiusMiles * latDegPerMile;
  const lonDelta = radiusMiles * lonDegPerMile;
  
  return {
    minLat: lat - latDelta,
    maxLat: lat + latDelta,
    minLon: lon - lonDelta,
    maxLon: lon + lonDelta,
  };
}

/**
 * Sort items by distance from a point
 * @param items Array of items with latitude and longitude
 * @param centerLat Center latitude
 * @param centerLon Center longitude
 * @returns Sorted array with distance field added
 */
export function sortByDistance<T extends { latitude?: number | null; longitude?: number | null }>(
  items: T[],
  centerLat: number,
  centerLon: number
): (T & { distance: number })[] {
  return items
    .filter(item => item.latitude != null && item.longitude != null)
    .map(item => ({
      ...item,
      distance: calculateDistance(
        centerLat,
        centerLon,
        item.latitude!,
        item.longitude!
      ),
    }))
    .sort((a, b) => a.distance - b.distance);
}

/**
 * Filter items within a radius and sort by distance
 * @param items Array of items with latitude and longitude
 * @param centerLat Center latitude
 * @param centerLon Center longitude
 * @param radiusMiles Radius in miles
 * @returns Filtered and sorted array
 */
export function filterByRadius<T extends { latitude?: number | null; longitude?: number | null }>(
  items: T[],
  centerLat: number,
  centerLon: number,
  radiusMiles: number
): (T & { distance: number })[] {
  return sortByDistance(items, centerLat, centerLon).filter(
    item => item.distance <= radiusMiles
  );
}
