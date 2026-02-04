'use client';

import { useEffect } from 'react';
import Script from 'next/script';

/**
 * Google Maps Script Loader
 * 
 * Loads the Google Maps JavaScript API with Places library.
 * The API key should be set in NEXT_PUBLIC_GOOGLE_MAPS_API_KEY environment variable.
 */
export default function GoogleMapsLoader() {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

  useEffect(() => {
    // Check if already loaded
    if (window.google?.maps?.places) {
      window.initGoogleMaps?.();
    }
  }, []);

  if (!apiKey) {
    console.warn(
      'Google Maps API key not found. Set NEXT_PUBLIC_GOOGLE_MAPS_API_KEY in your environment variables.'
    );
    return null;
  }

  return (
    <Script
      src={`https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places&callback=initGoogleMaps`}
      strategy="afterInteractive"
      onLoad={() => {
        // Trigger any waiting components
        window.initGoogleMaps?.();
      }}
      onError={(e) => {
        console.error('Failed to load Google Maps API:', e);
      }}
    />
  );
}
