'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MapPin, X, Loader2, Navigation } from 'lucide-react';

interface LocationResult {
  address: string;
  latitude: number;
  longitude: number;
  city?: string;
  state?: string;
  country?: string;
}

interface LocationSearchProps {
  value?: LocationResult | null;
  onChange: (location: LocationResult | null) => void;
  placeholder?: string;
  className?: string;
}

// Declare google as a global variable
declare global {
  interface Window {
    google: typeof google;
    initGoogleMaps?: () => void;
  }
}

export default function LocationSearch({
  value,
  onChange,
  placeholder = 'Search for a location...',
  className = '',
}: LocationSearchProps) {
  const [inputValue, setInputValue] = useState(value?.address || '');
  const [predictions, setPredictions] = useState<google.maps.places.AutocompletePrediction[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [isGoogleLoaded, setIsGoogleLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const autocompleteService = useRef<google.maps.places.AutocompleteService | null>(null);
  const placesService = useRef<google.maps.places.PlacesService | null>(null);
  const debounceTimer = useRef<NodeJS.Timeout | null>(null);

  // Check if Google Maps is loaded
  useEffect(() => {
    const checkGoogleMaps = () => {
      if (window.google?.maps?.places) {
        setIsGoogleLoaded(true);
        autocompleteService.current = new window.google.maps.places.AutocompleteService();
        // Create a dummy div for PlacesService
        const dummyDiv = document.createElement('div');
        placesService.current = new window.google.maps.places.PlacesService(dummyDiv);
      }
    };

    checkGoogleMaps();

    // Also listen for the custom event in case it loads later
    window.initGoogleMaps = checkGoogleMaps;
    
    return () => {
      window.initGoogleMaps = undefined;
    };
  }, []);

  // Update input value when external value changes
  useEffect(() => {
    if (value?.address) {
      setInputValue(value.address);
    }
  }, [value]);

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
    setError(null);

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
      setError('Failed to fetch location suggestions');
      setPredictions([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setInputValue(value);

    if (!isGoogleLoaded) {
      setError('Google Maps is loading...');
      return;
    }

    // Debounce the API call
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
        const location: LocationResult = {
          address: placeDetails.formatted_address || prediction.description,
          latitude: placeDetails.geometry.location.lat(),
          longitude: placeDetails.geometry.location.lng(),
        };

        // Extract city, state, country from address components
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
      }
    } catch (err) {
      console.error('Error getting place details:', err);
      setError('Failed to get location details');
    } finally {
      setIsLoading(false);
    }
  };

  const clearLocation = () => {
    setInputValue('');
    onChange(null);
    setPredictions([]);
    inputRef.current?.focus();
  };

  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser');
      return;
    }

    setIsLoading(true);
    setError(null);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;

        // Reverse geocode to get address
        if (window.google?.maps) {
          const geocoder = new window.google.maps.Geocoder();
          
          try {
            const response = await new Promise<google.maps.GeocoderResult[]>(
              (resolve, reject) => {
                geocoder.geocode(
                  { location: { lat: latitude, lng: longitude } },
                  (results, status) => {
                    if (status === 'OK' && results) {
                      resolve(results);
                    } else {
                      reject(new Error(`Geocoder failed: ${status}`));
                    }
                  }
                );
              }
            );

            if (response[0]) {
              const location: LocationResult = {
                address: response[0].formatted_address,
                latitude,
                longitude,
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
            }
          } catch (err) {
            console.error('Reverse geocoding error:', err);
            // Still set the location even if we can't get the address
            onChange({
              address: `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`,
              latitude,
              longitude,
            });
            setInputValue(`${latitude.toFixed(4)}, ${longitude.toFixed(4)}`);
          }
        } else {
          // No geocoder available, just use coordinates
          onChange({
            address: `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`,
            latitude,
            longitude,
          });
          setInputValue(`${latitude.toFixed(4)}, ${longitude.toFixed(4)}`);
        }
        
        setIsLoading(false);
      },
      (err) => {
        console.error('Geolocation error:', err);
        setError('Failed to get your location. Please enable location access.');
        setIsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 300000 }
    );
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <div className="relative">
        <MapPin 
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

      {error && (
        <p className="text-rose text-sm mt-2">{error}</p>
      )}

      {!isGoogleLoaded && !error && (
        <p className="text-slate-500 text-sm mt-2">Loading location services...</p>
      )}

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
            <ul className="py-1 max-h-[280px] overflow-y-auto">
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

      {/* Selected location display */}
      {value && (
        <motion.div
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-3 p-3 bg-dark-700 rounded-xl border border-dark-600"
        >
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-purple-600/20 flex items-center justify-center flex-shrink-0">
              <MapPin size={16} className="text-purple-400" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-slate-100 font-medium text-sm">Selected Location</p>
              <p className="text-slate-400 text-sm truncate">{value.address}</p>
              {value.city && value.state && (
                <p className="text-purple-400 text-xs mt-1">
                  {value.city}, {value.state}
                </p>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}

// Export the type for use in other components
export type { LocationResult };
