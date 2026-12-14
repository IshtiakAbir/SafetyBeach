import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Tracks the device's real-time position with navigator.geolocation.watchPosition.
 *
 * Returns:
 *   position  { lat, lng, accuracy, timestamp, source: 'gps' | 'manual' } | null
 *   error     string | ''
 *   status    'idle' | 'locating' | 'tracking' | 'denied' | 'unsupported' | 'manual'
 *   setManual({ lat, lng })  — override with a fixed location (testing / GPS fallback)
 *   switchToGps()                 — go back to live GPS
 *
 * Note: browsers only allow geolocation on https:// or http://localhost.
 */
export default function useLiveLocation() {
  const [position, setPosition] = useState(null);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('idle');
  const [manual, setManualState] = useState(null);
  const watchId = useRef(null);

  const stopWatch = () => {
    if (watchId.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchId.current);
      watchId.current = null;
    }
  };

  const startWatch = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setStatus('unsupported');
      setError('Your browser does not support location services. Enter your location manually.');
      return;
    }
    stopWatch();
    setStatus('locating');
    setError('');
    watchId.current = navigator.geolocation.watchPosition(
      (p) => {
        setPosition({
          lat: p.coords.latitude,
          lng: p.coords.longitude,
          accuracy: p.coords.accuracy,
          timestamp: p.timestamp,
          source: 'gps'
        });
        setStatus('tracking');
        setError('');
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setStatus('denied');
          setError('Location permission denied. Allow location access in your browser, or set your location manually below.');
        } else if (err.code === err.TIMEOUT) {
          setError('Getting your location is taking longer than usual… still trying.');
        } else {
          setError('Could not determine your location. Move to an open area or set it manually.');
        }
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 }
    );
  }, []);

  useEffect(() => {
    if (!manual) startWatch();
    return stopWatch;
  }, [manual, startWatch]);

  const setManual = useCallback(({ lat, lng }) => {
    stopWatch();
    const m = { lat: Number(lat), lng: Number(lng), accuracy: null, timestamp: Date.now(), source: 'manual' };
    setManualState(m);
    setPosition(m);
    setStatus('manual');
    setError('');
  }, []);

  const switchToGps = useCallback(() => {
    setManualState(null);
    setPosition(null);
  }, []);

  return { position, error, status, setManual, switchToGps };
}
