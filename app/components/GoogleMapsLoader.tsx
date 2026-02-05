'use client';

import { useEffect, useState } from 'react';
import Script from 'next/script';

// Global state for Google Maps loading
let googleMapsPromise: Promise<void> | null = null;
let googleMapsResolve: (() => void) | null = null;
let googleMapsReject: ((err: Error) => void) | null = null;

// Create a promise that resolves when Google Maps is loaded
export function waitForGoogleMaps(timeoutMs = 15000): Promise<void> {
  if (typeof window !== 'undefined' && window.google?.maps?.places) {
    return Promise.resolve();
  }
  
  if (!googleMapsPromise) {
    googleMapsPromise = new Promise((resolve, reject) => {
      googleMapsResolve = resolve;
      googleMapsReject = reject;
      
      // Timeout after specified duration
      setTimeout(() => {
        if (!window.google?.maps?.places) {
          reject(new Error('Google Maps failed to load. Please enable the Maps JavaScript API and Places API in Google Cloud Console.'));
        }
      }, timeoutMs);
    });
  }
  
  return googleMapsPromise;
}

/**
 * Google Maps Script Loader
 * 
 * Loads the Google Maps JavaScript API with Places library.
 * The API key should be set in NEXT_PUBLIC_GOOGLE_MAPS_API_KEY environment variable.
 */
export default function GoogleMapsLoader() {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    // Set up the global callback before script loads
    (window as Window & { googleMapsCallback?: () => void }).googleMapsCallback = () => {
      setIsLoaded(true);
      googleMapsResolve?.();
      // Dispatch custom event for components listening
      window.dispatchEvent(new Event('google-maps-loaded'));
    };

    // Check if already loaded
    if (window.google?.maps?.places) {
      setIsLoaded(true);
      googleMapsResolve?.();
    }

    return () => {
      (window as Window & { googleMapsCallback?: () => void }).googleMapsCallback = undefined;
    };
  }, []);

  if (!apiKey) {
    console.warn(
      'Google Maps API key not found. Set NEXT_PUBLIC_GOOGLE_MAPS_API_KEY in your environment variables.'
    );
    return null;
  }

  // Don't load script twice
  if (isLoaded || (typeof window !== 'undefined' && window.google?.maps)) {
    return null;
  }

  return (
    <Script
      src={`https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places&callback=googleMapsCallback`}
      strategy="afterInteractive"
      onError={(e) => {
        console.error('Failed to load Google Maps API:', e);
      }}
    />
  );
}
