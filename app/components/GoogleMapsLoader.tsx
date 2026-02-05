'use client';

import { useEffect } from 'react';
import Script from 'next/script';

// Track loading state globally
let isGoogleMapsLoading = false;
let isGoogleMapsLoaded = false;
const loadCallbacks: (() => void)[] = [];

// Function to wait for Google Maps to load
export function waitForGoogleMaps(): Promise<void> {
  return new Promise((resolve, reject) => {
    // Already loaded
    if (typeof window !== 'undefined' && window.google?.maps?.places) {
      isGoogleMapsLoaded = true;
      resolve();
      return;
    }

    // Add to callbacks
    loadCallbacks.push(resolve);

    // Set timeout
    setTimeout(() => {
      if (!isGoogleMapsLoaded) {
        reject(new Error('Google Maps failed to load'));
      }
    }, 20000);
  });
}

// Callback when Google Maps loads
function onGoogleMapsLoad() {
  isGoogleMapsLoaded = true;
  isGoogleMapsLoading = false;
  
  // Call all waiting callbacks
  while (loadCallbacks.length > 0) {
    const callback = loadCallbacks.shift();
    callback?.();
  }
  
  // Dispatch event
  window.dispatchEvent(new Event('google-maps-loaded'));
}

// Make callback available globally
if (typeof window !== 'undefined') {
  (window as Window & { googleMapsCallback?: () => void }).googleMapsCallback = onGoogleMapsLoad;
}

/**
 * Google Maps Script Loader
 */
export default function GoogleMapsLoader() {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

  useEffect(() => {
    // Set up callback
    (window as Window & { googleMapsCallback?: () => void }).googleMapsCallback = onGoogleMapsLoad;

    // Check if already loaded
    if (window.google?.maps?.places) {
      onGoogleMapsLoad();
    }
  }, []);

  if (!apiKey) {
    console.warn('Google Maps API key not found');
    return null;
  }

  // Already loaded or loading
  if (isGoogleMapsLoaded || isGoogleMapsLoading) {
    return null;
  }

  // Check if script already exists
  if (typeof window !== 'undefined' && window.google?.maps) {
    return null;
  }

  isGoogleMapsLoading = true;

  return (
    <Script
      id="google-maps-script"
      src={`https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places&callback=googleMapsCallback`}
      strategy="afterInteractive"
      onError={(e) => {
        console.error('Failed to load Google Maps API:', e);
        isGoogleMapsLoading = false;
      }}
    />
  );
}
