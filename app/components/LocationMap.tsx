'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MapPin, X, Loader2, Navigation, Search } from 'lucide-react';
import { waitForGoogleMaps } from './GoogleMapsLoader';

interface LocationResult {
  address: string;
  latitude: number;
  longitude: number;
  city?: string;
  state?: string;
  country?: string;
}

interface LocationMapProps {
  value?: LocationResult | null;
  onChange: (location: LocationResult | null) => void;
  radius?: number; // in miles
  placeholder?: string;
  className?: string;
}

export default function LocationMap({
  value,
  onChange,
  radius = 10,
  placeholder = 'Search for an address...',
  className = '',
}: LocationMapProps) {
  const [inputValue, setInputValue] = useState(value?.address || '');
  const [predictions, setPredictions] = useState<google.maps.places.AutocompletePrediction[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [isGoogleLoaded, setIsGoogleLoaded] = useState(false);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<google.maps.Map | null>(null);
  const markerRef = useRef<google.maps.Marker | null>(null);
  const circleRef = useRef<google.maps.Circle | null>(null);
  const autocompleteService = useRef<google.maps.places.AutocompleteService | null>(null);
  const placesService = useRef<google.maps.places.PlacesService | null>(null);
  const debounceTimer = useRef<NodeJS.Timeout | null>(null);
  const initAttempted = useRef(false);

  // Default center (US center)
  const defaultCenter = { lat: 39.8283, lng: -98.5795 };
  const defaultZoom = 4;

  // Initialize Google Maps
  useEffect(() => {
    if (initAttempted.current) return;
    initAttempted.current = true;

    const initMap = async () => {
      try {
        // Wait for Google Maps to load
        await waitForGoogleMaps();
        
        if (!window.google?.maps || !mapRef.current) {
          setMapError('Google Maps failed to load');
          return;
        }

        if (mapInstanceRef.current) return; // Already initialized

        setIsGoogleLoaded(true);
        autocompleteService.current = new window.google.maps.places.AutocompleteService();
        const dummyDiv = document.createElement('div');
        placesService.current = new window.google.maps.places.PlacesService(dummyDiv);

        // Create map
        const center = value 
          ? { lat: value.latitude, lng: value.longitude }
          : defaultCenter;
        
        mapInstanceRef.current = new window.google.maps.Map(mapRef.current, {
          center,
          zoom: value ? getZoomForRadius(radius) : defaultZoom,
          styles: darkMapStyle,
          disableDefaultUI: true,
          zoomControl: true,
          gestureHandling: 'greedy',
        });

        // Add click listener to map
        mapInstanceRef.current.addListener('click', (e: google.maps.MapMouseEvent) => {
          if (e.latLng) {
            handleMapClick(e.latLng.lat(), e.latLng.lng());
          }
        });

        // If we have a value, show marker and circle
        if (value) {
          updateMapMarker(value.latitude, value.longitude);
        }

        setMapLoaded(true);
      } catch (err) {
        console.error('Failed to initialize Google Maps:', err);
        setMapError('Failed to load map. Please check your internet connection.');
      }
    };

    initMap();
  }, []);

  // Update circle when radius changes
  useEffect(() => {
    if (circleRef.current && value) {
      circleRef.current.setRadius(radius * 1609.34); // Convert miles to meters
    }
  }, [radius, value]);

  // Update map when value changes externally
  useEffect(() => {
    if (value?.address) {
      setInputValue(value.address);
      if (mapInstanceRef.current) {
        updateMapMarker(value.latitude, value.longitude);
      }
    }
  }, [value]);

  const getZoomForRadius = (radiusMiles: number): number => {
    if (radiusMiles <= 1) return 14;
    if (radiusMiles <= 5) return 12;
    if (radiusMiles <= 10) return 11;
    if (radiusMiles <= 25) return 10;
    if (radiusMiles <= 50) return 9;
    return 8;
  };

  const updateMapMarker = (lat: number, lng: number) => {
    if (!mapInstanceRef.current) return;

    const position = { lat, lng };

    // Remove existing marker and circle
    markerRef.current?.setMap(null);
    circleRef.current?.setMap(null);

    // Add new marker
    markerRef.current = new google.maps.Marker({
      position,
      map: mapInstanceRef.current,
      icon: {
        path: google.maps.SymbolPath.CIRCLE,
        scale: 12,
        fillColor: '#8b5cf6',
        fillOpacity: 1,
        strokeColor: '#ffffff',
        strokeWeight: 3,
      },
      animation: google.maps.Animation.DROP,
    });

    // Add radius circle
    circleRef.current = new google.maps.Circle({
      map: mapInstanceRef.current,
      center: position,
      radius: radius * 1609.34, // Convert miles to meters
      fillColor: '#8b5cf6',
      fillOpacity: 0.15,
      strokeColor: '#8b5cf6',
      strokeOpacity: 0.6,
      strokeWeight: 2,
    });

    // Center and zoom map
    mapInstanceRef.current.setCenter(position);
    mapInstanceRef.current.setZoom(getZoomForRadius(radius));
  };

  const handleMapClick = async (lat: number, lng: number) => {
    setIsLoading(true);

    try {
      // Reverse geocode
      const geocoder = new google.maps.Geocoder();
      const response = await new Promise<google.maps.GeocoderResult[]>((resolve, reject) => {
        geocoder.geocode({ location: { lat, lng } }, (results, status) => {
          if (status === 'OK' && results) {
            resolve(results);
          } else {
            reject(new Error(`Geocoder failed: ${status}`));
          }
        });
      });

      if (response[0]) {
        const location: LocationResult = {
          address: response[0].formatted_address,
          latitude: lat,
          longitude: lng,
        };

        response[0].address_components?.forEach((component) => {
          if (component.types.includes('locality')) {
            location.city = component.long_name;
          }
          if (component.types.includes('administrative_area_level_1')) {
            location.state = component.short_name;
          }
        });

        onChange(location);
        setInputValue(location.address);
        updateMapMarker(lat, lng);
      }
    } catch (err) {
      console.error('Reverse geocoding error:', err);
      // Still update location even without address
      const location: LocationResult = {
        address: `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
        latitude: lat,
        longitude: lng,
      };
      onChange(location);
      setInputValue(location.address);
      updateMapMarker(lat, lng);
    } finally {
      setIsLoading(false);
    }
  };

  // Click outside handler
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const searchPredictions = useCallback(async (input: string) => {
    if (!autocompleteService.current || input.length < 2) {
      setPredictions([]);
      return;
    }

    setIsLoading(true);

    try {
      const response = await new Promise<google.maps.places.AutocompletePrediction[]>(
        (resolve, reject) => {
          autocompleteService.current!.getPlacePredictions(
            {
              input,
              types: ['geocode', 'establishment'],
              componentRestrictions: { country: 'us' },
            },
            (predictions, status) => {
              if (status === google.maps.places.PlacesServiceStatus.OK && predictions) {
                resolve(predictions);
              } else if (status === google.maps.places.PlacesServiceStatus.ZERO_RESULTS) {
                resolve([]);
              } else {
                reject(new Error(`Places API error: ${status}`));
              }
            }
          );
        }
      );

      setPredictions(response);
      setIsOpen(response.length > 0);
    } catch (err) {
      console.error('Error fetching predictions:', err);
      setPredictions([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setInputValue(value);

    if (!isGoogleLoaded) return;

    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }

    debounceTimer.current = setTimeout(() => {
      searchPredictions(value);
    }, 300);
  };

  const selectPrediction = async (prediction: google.maps.places.AutocompletePrediction) => {
    if (!placesService.current) return;

    setIsLoading(true);
    setIsOpen(false);
    setInputValue(prediction.description);

    try {
      const placeDetails = await new Promise<google.maps.places.PlaceResult>(
        (resolve, reject) => {
          placesService.current!.getDetails(
            {
              placeId: prediction.place_id,
              fields: ['geometry', 'address_components', 'formatted_address'],
            },
            (place, status) => {
              if (status === google.maps.places.PlacesServiceStatus.OK && place) {
                resolve(place);
              } else {
                reject(new Error(`Failed to get place details: ${status}`));
              }
            }
          );
        }
      );

      if (placeDetails.geometry?.location) {
        const lat = placeDetails.geometry.location.lat();
        const lng = placeDetails.geometry.location.lng();

        const location: LocationResult = {
          address: placeDetails.formatted_address || prediction.description,
          latitude: lat,
          longitude: lng,
        };

        placeDetails.address_components?.forEach((component) => {
          if (component.types.includes('locality')) {
            location.city = component.long_name;
          }
          if (component.types.includes('administrative_area_level_1')) {
            location.state = component.short_name;
          }
          if (component.types.includes('country')) {
            location.country = component.short_name;
          }
        });

        onChange(location);
        setInputValue(location.address);
        updateMapMarker(lat, lng);
      }
    } catch (err) {
      console.error('Error getting place details:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const clearLocation = () => {
    setInputValue('');
    onChange(null);
    setPredictions([]);
    markerRef.current?.setMap(null);
    circleRef.current?.setMap(null);
    if (mapInstanceRef.current) {
      mapInstanceRef.current.setCenter(defaultCenter);
      mapInstanceRef.current.setZoom(defaultZoom);
    }
    inputRef.current?.focus();
  };

  const getCurrentLocation = () => {
    if (!navigator.geolocation) return;

    setIsLoading(true);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        await handleMapClick(latitude, longitude);
      },
      (err) => {
        console.error('Geolocation error:', err);
        setIsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 300000 }
    );
  };

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Search Input */}
      <div ref={containerRef} className="relative">
        <div className="relative">
          <Search
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-purple-400 pointer-events-none"
          />

          <input
            ref={inputRef}
            type="text"
            value={inputValue}
            onChange={handleInputChange}
            onFocus={() => predictions.length > 0 && setIsOpen(true)}
            placeholder={placeholder}
            className="input pl-11 pr-20"
            aria-label="Search location"
            autoComplete="off"
          />

          <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1">
            {isLoading && (
              <Loader2 size={18} className="text-purple-400 animate-spin" />
            )}

            {!isLoading && inputValue && (
              <button
                onClick={clearLocation}
                className="p-1 hover:bg-dark-600 rounded-full transition-colors"
                aria-label="Clear location"
              >
                <X size={16} className="text-slate-400" />
              </button>
            )}

            {!isLoading && !inputValue && (
              <button
                onClick={getCurrentLocation}
                className="p-1.5 hover:bg-dark-600 rounded-full transition-colors"
                aria-label="Use current location"
                title="Use current location"
              >
                <Navigation size={16} className="text-purple-400" />
              </button>
            )}
          </div>
        </div>

        {/* Predictions dropdown */}
        <AnimatePresence>
          {isOpen && predictions.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.15 }}
              className="absolute z-50 w-full mt-2 bg-dark-800 border border-dark-600 rounded-xl shadow-xl overflow-hidden"
            >
              <ul className="py-1 max-h-[200px] overflow-y-auto">
                {predictions.map((prediction, index) => (
                  <motion.li
                    key={prediction.place_id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.03 }}
                  >
                    <button
                      onClick={() => selectPrediction(prediction)}
                      className="w-full px-4 py-3 text-left hover:bg-dark-700 transition-colors flex items-start gap-3"
                    >
                      <MapPin size={18} className="text-purple-400 mt-0.5 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-slate-100 font-medium truncate">
                          {prediction.structured_formatting.main_text}
                        </p>
                        <p className="text-slate-500 text-sm truncate">
                          {prediction.structured_formatting.secondary_text}
                        </p>
                      </div>
                    </button>
                  </motion.li>
                ))}
              </ul>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Map Container */}
      <div className="relative rounded-2xl overflow-hidden border border-dark-600">
        <div
          ref={mapRef}
          className="w-full h-[280px] bg-dark-800"
        />

        {/* Loading overlay */}
        {!mapLoaded && !mapError && (
          <div className="absolute inset-0 bg-dark-800 flex items-center justify-center">
            <div className="text-center">
              <Loader2 size={32} className="text-purple-400 animate-spin mx-auto mb-2" />
              <p className="text-slate-400 text-sm">Loading map...</p>
            </div>
          </div>
        )}

        {/* Error overlay */}
        {mapError && (
          <div className="absolute inset-0 bg-dark-800 flex items-center justify-center">
            <div className="text-center px-6">
              <div className="w-12 h-12 rounded-full bg-purple-600/20 flex items-center justify-center mx-auto mb-3">
                <MapPin size={24} className="text-purple-400" />
              </div>
              <p className="text-slate-300 font-medium mb-1">Enable Google Maps API</p>
              <p className="text-slate-500 text-sm max-w-xs">
                Please enable the Maps JavaScript API and Places API in your Google Cloud Console.
              </p>
              <a 
                href="https://console.cloud.google.com/apis/library" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-purple-400 text-xs mt-3 inline-block hover:underline"
              >
                Open Google Cloud Console →
              </a>
            </div>
          </div>
        )}

        {/* Click hint */}
        {mapLoaded && !value && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-dark-900/90 backdrop-blur-sm px-4 py-2 rounded-full border border-dark-600">
            <p className="text-sm text-slate-300 flex items-center gap-2">
              <MapPin size={14} className="text-purple-400" />
              Click on the map or search above
            </p>
          </div>
        )}
      </div>

      {/* Selected location info */}
      {value && (
        <motion.div
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-3 p-3 bg-purple-600/10 border border-purple-500/30 rounded-xl"
        >
          <div className="w-10 h-10 rounded-full bg-purple-600/20 flex items-center justify-center flex-shrink-0">
            <MapPin size={18} className="text-purple-400" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-slate-100 font-medium text-sm truncate">{value.address}</p>
            {value.city && value.state && (
              <p className="text-purple-400 text-xs">
                {value.city}, {value.state}
              </p>
            )}
          </div>
        </motion.div>
      )}
    </div>
  );
}

// Dark map style to match the app theme
const darkMapStyle: google.maps.MapTypeStyle[] = [
  { elementType: 'geometry', stylers: [{ color: '#1a0f35' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#0a0118' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#746855' }] },
  {
    featureType: 'administrative.locality',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#a78bfa' }],
  },
  {
    featureType: 'poi',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#64748b' }],
  },
  {
    featureType: 'poi.park',
    elementType: 'geometry',
    stylers: [{ color: '#1a2e1a' }],
  },
  {
    featureType: 'poi.park',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#6b9a76' }],
  },
  {
    featureType: 'road',
    elementType: 'geometry',
    stylers: [{ color: '#231643' }],
  },
  {
    featureType: 'road',
    elementType: 'geometry.stroke',
    stylers: [{ color: '#1a0f35' }],
  },
  {
    featureType: 'road',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#94a3b8' }],
  },
  {
    featureType: 'road.highway',
    elementType: 'geometry',
    stylers: [{ color: '#2e1f52' }],
  },
  {
    featureType: 'road.highway',
    elementType: 'geometry.stroke',
    stylers: [{ color: '#1a0f35' }],
  },
  {
    featureType: 'road.highway',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#c4b5fd' }],
  },
  {
    featureType: 'transit',
    elementType: 'geometry',
    stylers: [{ color: '#231643' }],
  },
  {
    featureType: 'transit.station',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#a78bfa' }],
  },
  {
    featureType: 'water',
    elementType: 'geometry',
    stylers: [{ color: '#110827' }],
  },
  {
    featureType: 'water',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#515c6d' }],
  },
  {
    featureType: 'water',
    elementType: 'labels.text.stroke',
    stylers: [{ color: '#0a0118' }],
  },
];

export type { LocationResult };
