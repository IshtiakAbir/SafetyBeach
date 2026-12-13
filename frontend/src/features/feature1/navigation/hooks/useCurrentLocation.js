import { useState } from 'react';

export default function useCurrentLocation() {
    const [locating, setLocating] = useState(false);
    const [locationError, setLocationError] = useState('');

    const getCurrentLocation = () => {
        setLocationError('');

        return new Promise((resolve, reject) => {
            if (!navigator.geolocation) {
                const message = 'Geolocation is not supported.';
                setLocationError(message);
                reject(new Error(message));
                return;
            }

            setLocating(true);

            navigator.geolocation.getCurrentPosition(
                position => {
                    setLocating(false);

                    resolve({
                        id: 'current-location',
                        name: 'My Current Location',
                        address: 'Device location',
                        latitude: position.coords.latitude,
                        longitude: position.coords.longitude,
                        accuracy: position.coords.accuracy,
                        source: 'Browser Geolocation'
                    });
                },
                error => {
                    setLocating(false);

                    const messages = {
                        1: 'Location permission denied.',
                        2: 'Current location is unavailable.',
                        3: 'Location request timed out.'
                    };

                    const message =
                        messages[error.code] ||
                        'Unable to retrieve location.';

                    setLocationError(message);
                    reject(new Error(message));
                },
                {
                    enableHighAccuracy: false,
                    timeout: 15000,
                    maximumAge: 0
                }
            );
        });
    };

    return {
        locating,
        locationError,
        getCurrentLocation
    };
}
