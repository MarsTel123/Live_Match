'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MapPin, X, Loader2, Navigation, Search, Maximize2, Minimize2 } from 'lucide-react';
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
  onRadiusChange?: (radius: number) => void; // Callback when radius changes
  placeholder?: string;
  className?: string;
  fullHeight?: boolean; // Makes map take up available vertical space
}

export default function LocationMap({
  value,
  onChange,
  radius: initialRadius = 15,
  onRadiusChange,
  placeholder = 'Search for an address...',
  className = '',
  fullHeight = false,
}: LocationMapProps) {
  const [inputValue, setInputValue] = useState(value?.address || '');
  const [predictions, setPredictions] = useState<google.maps.places.AutocompletePrediction[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [isGoogleLoaded, setIsGoogleLoaded] = useState(false);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [radius, setRadius] = useState(initialRadius);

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

        // Initialize Places services first
        if (window.google.maps.places) {
          autocompleteService.current = new window.google.maps.places.AutocompleteService();
          const dummyDiv = document.createElement('div');
          placesService.current = new window.google.maps.places.PlacesService(dummyDiv);
          console.log('Places API initialized successfully');
        } else {
          console.warn('Places API not available - enable it in Google Cloud Console');
        }
        
        setIsGoogleLoaded(true);

        // Create map with default Google Maps style (no custom styles)
        const center = value 
          ? { lat: value.latitude, lng: value.longitude }
          : defaultCenter;
        
        mapInstanceRef.current = new window.google.maps.Map(mapRef.current, {
          center,
          zoom: value ? getZoomForRadius(radius) : defaultZoom,
          disableDefaultUI: false,
          zoomControl: true,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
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
        setMapError('Failed to load map. Please enable Maps JavaScript API and Places API.');
      }
    };

    initMap();
  }, []);

  // Resize map when expanded/collapsed
  useEffect(() => {
    if (mapInstanceRef.current) {
      setTimeout(() => {
        google.maps.event.trigger(mapInstanceRef.current!, 'resize');
        if (value) {
          mapInstanceRef.current!.setCenter({ lat: value.latitude, lng: value.longitude });
        }
      }, 100);
    }
  }, [isExpanded, value]);

  // Update circle when radius changes
  useEffect(() => {
    if (circleRef.current && value) {
      circleRef.current.setRadius(radius * 1609.34); // Convert miles to meters
      if (mapInstanceRef.current) {
        mapInstanceRef.current.setZoom(getZoomForRadius(radius));
      }
    }
  }, [radius, value]);

  // Handle radius slider change
  const handleRadiusChange = (newRadius: number) => {
    setRadius(newRadius);
    onRadiusChange?.(newRadius);
  };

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
      fillOpacity: 0.2,
      strokeColor: '#8b5cf6',
      strokeOpacity: 0.8,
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
    if (input.length < 2) {
      setPredictions([]);
      setIsOpen(false);
      return;
    }

    // Try to initialize autocomplete service if not already done
    if (!autocompleteService.current && window.google?.maps?.places) {
      autocompleteService.current = new window.google.maps.places.AutocompleteService();
      const dummyDiv = document.createElement('div');
      placesService.current = new window.google.maps.places.PlacesService(dummyDiv);
    }

    if (!autocompleteService.current) {
      console.error('Autocomplete service not available. Please enable Places API.');
      return;
    }

    setIsLoading(true);

    try {
      const response = await new Promise<google.maps.places.AutocompletePrediction[]>(
        (resolve, reject) => {
          autocompleteService.current!.getPlacePredictions(
            {
              input,
              types: ['geocode'],
            },
            (predictions, status) => {
              console.log('Places API response:', status, predictions?.length || 0, 'results');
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
      setIsOpen(false);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setInputValue(val);

    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }

    if (val.length >= 2) {
      // Check if Google Maps is available (either via state or directly)
      if (!isGoogleLoaded && !window.google?.maps?.places) {
        console.log('Waiting for Google Maps to load...');
        return;
      }
      
      debounceTimer.current = setTimeout(() => {
        searchPredictions(val);
      }, 300);
    } else {
      setPredictions([]);
      setIsOpen(false);
    }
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
    setIsOpen(false);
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
    <div className={`${fullHeight ? 'flex flex-col h-full' : 'space-y-4'} ${className}`}>
      {/* Search Input */}
      <div ref={containerRef} className="relative z-50">
        <div className="relative">
          <Search
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-purple-400 pointer-events-none z-10"
          />

          <input
            ref={inputRef}
            type="text"
            value={inputValue}
            onChange={handleInputChange}
            onFocus={() => {
              if (predictions.length > 0) setIsOpen(true);
            }}
            placeholder={placeholder}
            className="w-full py-3.5 px-4 pl-12 pr-24 bg-dark-800 border border-dark-500 rounded-xl text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all"
            aria-label="Search location"
            autoComplete="off"
          />

          <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1">
            {isLoading && (
              <Loader2 size={18} className="text-purple-400 animate-spin" />
            )}

            {!isLoading && inputValue && (
              <button
                type="button"
                onClick={clearLocation}
                className="p-1.5 hover:bg-dark-600 rounded-full transition-colors"
                aria-label="Clear location"
              >
                <X size={16} className="text-slate-400" />
              </button>
            )}

            <button
              type="button"
              onClick={getCurrentLocation}
              className="p-1.5 hover:bg-dark-600 rounded-full transition-colors"
              aria-label="Use current location"
              title="Use current location"
            >
              <Navigation size={16} className="text-purple-400" />
            </button>
          </div>
        </div>

        {/* Predictions dropdown */}
        <AnimatePresence>
          {isOpen && predictions.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.98 }}
              transition={{ duration: 0.15 }}
              className="absolute z-[100] w-full mt-2 bg-dark-800 border border-dark-500 rounded-xl shadow-2xl overflow-hidden"
              style={{ boxShadow: '0 10px 40px rgba(0,0,0,0.5)' }}
            >
              <ul className="py-2 max-h-[250px] overflow-y-auto">
                {predictions.map((prediction, index) => (
                  <li key={prediction.place_id}>
                    <button
                      type="button"
                      onClick={() => selectPrediction(prediction)}
                      className="w-full px-4 py-3 text-left hover:bg-dark-700 transition-colors flex items-start gap-3 border-b border-dark-700 last:border-b-0"
                    >
                      <MapPin size={18} className="text-purple-400 mt-0.5 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-slate-100 font-medium">
                          {prediction.structured_formatting.main_text}
                        </p>
                        <p className="text-slate-400 text-sm">
                          {prediction.structured_formatting.secondary_text}
                        </p>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Map Container */}
      <motion.div 
        className={`relative rounded-2xl overflow-hidden border border-dark-600 ${fullHeight ? 'flex-1 mt-4' : ''}`}
        animate={{ height: fullHeight ? '100%' : (isExpanded ? 500 : 280) }}
        transition={{ duration: 0.3, ease: 'easeInOut' }}
        style={fullHeight ? { minHeight: 400 } : undefined}
      >
        <div
          ref={mapRef}
          className="w-full h-full bg-slate-200"
          style={{ minHeight: fullHeight ? '100%' : (isExpanded ? 500 : 280) }}
        />

        {/* Expand/Collapse button - hidden in fullHeight mode */}
        {!fullHeight && (
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="absolute top-3 right-3 z-10 p-2 bg-white rounded-lg shadow-md hover:bg-gray-100 transition-colors"
            aria-label={isExpanded ? 'Collapse map' : 'Expand map'}
          >
            {isExpanded ? (
              <Minimize2 size={18} className="text-gray-700" />
            ) : (
              <Maximize2 size={18} className="text-gray-700" />
            )}
          </button>
        )}

        {/* Loading overlay */}
        {!mapLoaded && !mapError && (
          <div className="absolute inset-0 bg-slate-100 flex items-center justify-center">
            <div className="text-center">
              <Loader2 size={32} className="text-purple-500 animate-spin mx-auto mb-2" />
              <p className="text-gray-600 text-sm">Loading map...</p>
            </div>
          </div>
        )}

        {/* Error overlay */}
        {mapError && (
          <div className="absolute inset-0 bg-slate-100 flex items-center justify-center">
            <div className="text-center px-6">
              <div className="w-12 h-12 rounded-full bg-purple-100 flex items-center justify-center mx-auto mb-3">
                <MapPin size={24} className="text-purple-600" />
              </div>
              <p className="text-gray-800 font-medium mb-1">Enable Google Maps API</p>
              <p className="text-gray-500 text-sm max-w-xs">
                Please enable the Maps JavaScript API and Places API in your Google Cloud Console.
              </p>
              <a 
                href="https://console.cloud.google.com/apis/library" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-purple-600 text-sm mt-3 inline-block hover:underline font-medium"
              >
                Open Google Cloud Console →
              </a>
            </div>
          </div>
        )}

        {/* Click hint */}
        {mapLoaded && !value && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-white/95 backdrop-blur-sm px-4 py-2 rounded-full shadow-lg">
            <p className="text-sm text-gray-700 flex items-center gap-2">
              <MapPin size={14} className="text-purple-500" />
              Click on the map or search above
            </p>
          </div>
        )}

        {/* Radius slider - shown when location is selected */}
        {mapLoaded && value && (
          <div className="absolute bottom-4 left-4 right-4 bg-white/95 backdrop-blur-sm px-4 py-3 rounded-xl shadow-lg">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-700">Search Radius</span>
              <span className="text-sm font-bold text-purple-600">{radius} miles</span>
            </div>
            <input
              type="range"
              min="1"
              max="50"
              value={radius}
              onChange={(e) => handleRadiusChange(parseInt(e.target.value))}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-purple-600"
              style={{
                background: `linear-gradient(to right, #8b5cf6 0%, #8b5cf6 ${((radius - 1) / 49) * 100}%, #e5e7eb ${((radius - 1) / 49) * 100}%, #e5e7eb 100%)`,
              }}
            />
            <div className="flex justify-between text-xs text-gray-500 mt-1">
              <span>1 mi</span>
              <span>25 mi</span>
              <span>50 mi</span>
            </div>
          </div>
        )}
      </motion.div>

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
          <button
            type="button"
            onClick={clearLocation}
            className="p-2 hover:bg-dark-600 rounded-lg transition-colors"
          >
            <X size={16} className="text-slate-400" />
          </button>
        </motion.div>
      )}
    </div>
  );
}

export type { LocationResult };
