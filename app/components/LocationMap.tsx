'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MapPin, X, Loader2, Navigation, Search, Maximize2, Minimize2 } from 'lucide-react';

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
  radius?: number;
  onRadiusChange?: (radius: number) => void;
  placeholder?: string;
  className?: string;
}

export default function LocationMap({
  value,
  onChange,
  radius: initialRadius = 15,
  onRadiusChange,
  placeholder = 'Search for an address...',
  className = '',
}: LocationMapProps) {
  const [inputValue, setInputValue] = useState(value?.address || '');
  const [predictions, setPredictions] = useState<google.maps.places.AutocompletePrediction[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [radius, setRadius] = useState(initialRadius);
  const [isExpanded, setIsExpanded] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<google.maps.Map | null>(null);
  const markerRef = useRef<google.maps.Marker | null>(null);
  const circleRef = useRef<google.maps.Circle | null>(null);
  const autocompleteService = useRef<google.maps.places.AutocompleteService | null>(null);
  const placesService = useRef<google.maps.places.PlacesService | null>(null);
  const debounceTimer = useRef<NodeJS.Timeout | null>(null);

  const defaultCenter = { lat: 39.8283, lng: -98.5795 };
  const defaultZoom = 4;

  // Initialize map when Google Maps is available
  useEffect(() => {
    const checkAndInit = () => {
      if (window.google?.maps && mapRef.current && !mapInstanceRef.current) {
        // Initialize services
        if (window.google.maps.places) {
          autocompleteService.current = new window.google.maps.places.AutocompleteService();
          const dummyDiv = document.createElement('div');
          placesService.current = new window.google.maps.places.PlacesService(dummyDiv);
        }

        // Create map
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

        mapInstanceRef.current.addListener('click', (e: google.maps.MapMouseEvent) => {
          if (e.latLng) {
            handleMapClick(e.latLng.lat(), e.latLng.lng());
          }
        });

        if (value) {
          updateMapMarker(value.latitude, value.longitude);
        }

        setMapLoaded(true);
      }
    };

    // Check immediately
    checkAndInit();

    // Also check after a delay in case script is still loading
    const timer = setTimeout(checkAndInit, 500);
    const timer2 = setTimeout(checkAndInit, 1500);
    const timer3 = setTimeout(checkAndInit, 3000);

    return () => {
      clearTimeout(timer);
      clearTimeout(timer2);
      clearTimeout(timer3);
    };
  }, []);

  // Update circle when radius changes
  useEffect(() => {
    if (circleRef.current && value) {
      circleRef.current.setRadius(radius * 1609.34);
      if (mapInstanceRef.current) {
        mapInstanceRef.current.setZoom(getZoomForRadius(radius));
      }
    }
  }, [radius, value]);

  useEffect(() => {
    if (value?.address) {
      setInputValue(value.address);
      if (mapInstanceRef.current) {
        updateMapMarker(value.latitude, value.longitude);
      }
    }
  }, [value]);

  const getZoomForRadius = (r: number): number => {
    if (r <= 1) return 14;
    if (r <= 5) return 12;
    if (r <= 10) return 11;
    if (r <= 25) return 10;
    if (r <= 50) return 9;
    return 8;
  };

  const updateMapMarker = (lat: number, lng: number) => {
    if (!mapInstanceRef.current) return;

    markerRef.current?.setMap(null);
    circleRef.current?.setMap(null);

    markerRef.current = new google.maps.Marker({
      position: { lat, lng },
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

    circleRef.current = new google.maps.Circle({
      map: mapInstanceRef.current,
      center: { lat, lng },
      radius: radius * 1609.34,
      fillColor: '#8b5cf6',
      fillOpacity: 0.2,
      strokeColor: '#8b5cf6',
      strokeOpacity: 0.8,
      strokeWeight: 2,
    });

    mapInstanceRef.current.setCenter({ lat, lng });
    mapInstanceRef.current.setZoom(getZoomForRadius(radius));
  };

  const handleMapClick = async (lat: number, lng: number) => {
    setIsLoading(true);

    try {
      const geocoder = new google.maps.Geocoder();
      const response = await new Promise<google.maps.GeocoderResult[]>((resolve, reject) => {
        geocoder.geocode({ location: { lat, lng } }, (results, status) => {
          if (status === 'OK' && results) resolve(results);
          else reject(new Error(status));
        });
      });

      if (response[0]) {
        const location: LocationResult = {
          address: response[0].formatted_address,
          latitude: lat,
          longitude: lng,
        };

        response[0].address_components?.forEach((c) => {
          if (c.types.includes('locality')) location.city = c.long_name;
          if (c.types.includes('administrative_area_level_1')) location.state = c.short_name;
        });

        onChange(location);
        setInputValue(location.address);
        updateMapMarker(lat, lng);
      }
    } catch (err) {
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

    if (!autocompleteService.current && window.google?.maps?.places) {
      autocompleteService.current = new window.google.maps.places.AutocompleteService();
    }

    if (!autocompleteService.current) return;

    setIsLoading(true);

    try {
      const response = await new Promise<google.maps.places.AutocompletePrediction[]>(
        (resolve, reject) => {
          autocompleteService.current!.getPlacePredictions(
            { input, types: ['geocode'] },
            (predictions, status) => {
              if (status === google.maps.places.PlacesServiceStatus.OK && predictions) {
                resolve(predictions);
              } else if (status === google.maps.places.PlacesServiceStatus.ZERO_RESULTS) {
                resolve([]);
              } else {
                reject(new Error(status));
              }
            }
          );
        }
      );

      setPredictions(response);
      setIsOpen(response.length > 0);
    } catch (err) {
      setPredictions([]);
      setIsOpen(false);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setInputValue(val);

    if (debounceTimer.current) clearTimeout(debounceTimer.current);

    if (val.length >= 2) {
      debounceTimer.current = setTimeout(() => searchPredictions(val), 300);
    } else {
      setPredictions([]);
      setIsOpen(false);
    }
  };

  const selectPrediction = async (prediction: google.maps.places.AutocompletePrediction) => {
    if (!placesService.current && window.google?.maps?.places) {
      const dummyDiv = document.createElement('div');
      placesService.current = new window.google.maps.places.PlacesService(dummyDiv);
    }

    if (!placesService.current) return;

    setIsLoading(true);
    setIsOpen(false);
    setInputValue(prediction.description);

    try {
      const placeDetails = await new Promise<google.maps.places.PlaceResult>(
        (resolve, reject) => {
          placesService.current!.getDetails(
            { placeId: prediction.place_id, fields: ['geometry', 'address_components', 'formatted_address'] },
            (place, status) => {
              if (status === google.maps.places.PlacesServiceStatus.OK && place) resolve(place);
              else reject(new Error(status));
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

        placeDetails.address_components?.forEach((c) => {
          if (c.types.includes('locality')) location.city = c.long_name;
          if (c.types.includes('administrative_area_level_1')) location.state = c.short_name;
          if (c.types.includes('country')) location.country = c.short_name;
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
        await handleMapClick(position.coords.latitude, position.coords.longitude);
      },
      () => setIsLoading(false),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleRadiusChange = (newRadius: number) => {
    setRadius(newRadius);
    onRadiusChange?.(newRadius);
  };

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Search Input */}
      <div ref={containerRef} className="relative z-50">
        <div className="relative">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-purple-400 pointer-events-none z-10" />
          <input
            ref={inputRef}
            type="text"
            value={inputValue}
            onChange={handleInputChange}
            onFocus={() => predictions.length > 0 && setIsOpen(true)}
            placeholder={placeholder}
            className="w-full py-3.5 px-4 pl-12 pr-24 bg-dark-800 border border-dark-500 rounded-xl text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20"
            autoComplete="off"
          />
          <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1">
            {isLoading && <Loader2 size={18} className="text-purple-400 animate-spin" />}
            {!isLoading && inputValue && (
              <button type="button" onClick={clearLocation} className="p-1.5 hover:bg-dark-600 rounded-full">
                <X size={16} className="text-slate-400" />
              </button>
            )}
            <button type="button" onClick={getCurrentLocation} className="p-1.5 hover:bg-dark-600 rounded-full" title="Use current location">
              <Navigation size={16} className="text-purple-400" />
            </button>
          </div>
        </div>

        {/* Predictions dropdown */}
        <AnimatePresence>
          {isOpen && predictions.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="absolute z-[100] w-full mt-2 bg-dark-800 border border-dark-500 rounded-xl shadow-2xl overflow-hidden"
            >
              <ul className="py-2 max-h-[250px] overflow-y-auto">
                {predictions.map((prediction) => (
                  <li key={prediction.place_id}>
                    <button
                      type="button"
                      onClick={() => selectPrediction(prediction)}
                      className="w-full px-4 py-3 text-left hover:bg-dark-700 flex items-start gap-3"
                    >
                      <MapPin size={18} className="text-purple-400 mt-0.5 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-slate-100 font-medium">{prediction.structured_formatting.main_text}</p>
                        <p className="text-slate-400 text-sm">{prediction.structured_formatting.secondary_text}</p>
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
        className="relative rounded-2xl overflow-hidden border border-dark-600"
        animate={{ height: isExpanded ? 550 : 350 }}
        transition={{ duration: 0.3, ease: 'easeInOut' }}
      >
        <div ref={mapRef} className="w-full h-full bg-slate-200" />

        {/* Expand/Collapse button */}
        {mapLoaded && (
          <button
            type="button"
            onClick={() => {
              setIsExpanded(!isExpanded);
              // Trigger map resize after animation
              setTimeout(() => {
                if (mapInstanceRef.current) {
                  google.maps.event.trigger(mapInstanceRef.current, 'resize');
                  if (value) {
                    mapInstanceRef.current.setCenter({ lat: value.latitude, lng: value.longitude });
                  }
                }
              }, 350);
            }}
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

        {!mapLoaded && (
          <div className="absolute inset-0 bg-slate-100 flex items-center justify-center">
            <div className="text-center">
              <Loader2 size={32} className="text-purple-500 animate-spin mx-auto mb-2" />
              <p className="text-gray-600 text-sm">Loading map...</p>
            </div>
          </div>
        )}

        {mapLoaded && !value && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-white/95 backdrop-blur-sm px-4 py-2 rounded-full shadow-lg">
            <p className="text-sm text-gray-700 flex items-center gap-2">
              <MapPin size={14} className="text-purple-500" />
              Click on the map or search above
            </p>
          </div>
        )}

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
              <p className="text-purple-400 text-xs">{value.city}, {value.state}</p>
            )}
          </div>
          <button type="button" onClick={clearLocation} className="p-2 hover:bg-dark-600 rounded-lg">
            <X size={16} className="text-slate-400" />
          </button>
        </motion.div>
      )}
    </div>
  );
}

export type { LocationResult };
