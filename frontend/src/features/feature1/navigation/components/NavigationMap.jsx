import React, { useEffect } from 'react';

import {
    MapContainer,
    TileLayer,
    CircleMarker,
    Polyline,
    Popup,
    useMap
} from 'react-leaflet';

import 'leaflet/dist/leaflet.css';

const DEFAULT_CENTER = [21.4272, 92.0058];

const validPoint = point =>
    point &&
    Number.isFinite(point.latitude) &&
    Number.isFinite(point.longitude) &&
    Math.abs(point.latitude) <= 90 &&
    Math.abs(point.longitude) <= 180;

const toPosition = point => [
    point.latitude,
    point.longitude
];

const getRoutePositions = route => {
    const coordinates = route?.geometry?.coordinates;

    if (!Array.isArray(coordinates)) return [];

    return coordinates
        .filter(point =>
            Array.isArray(point) &&
            Number.isFinite(point[0]) &&
            Number.isFinite(point[1]) &&
            Math.abs(point[0]) <= 180 &&
            Math.abs(point[1]) <= 90
        )
        .map(([longitude, latitude]) => [
            latitude,
            longitude
        ]);
};

function MapViewport({ origin, destination, route }) {
    const map = useMap();

    useEffect(() => {
        const positions = getRoutePositions(route);

        if (validPoint(origin)) {
            positions.push(toPosition(origin));
        }

        if (validPoint(destination)) {
            positions.push(toPosition(destination));
        }

        if (positions.length > 1) {
            map.fitBounds(positions, {
                padding: [45, 45],
                maxZoom: 15
            });
        } else if (positions.length === 1) {
            map.setView(positions[0], 14);
        }

    }, [map, origin, destination, route]);

    return null;
}

export default function NavigationMap({
    origin,
    destination,
    route,
    facilities = []
}) {
    const routePositions = getRoutePositions(route);

    return (
        <div style={{
            width: '100%',
            height: 'clamp(350px, 60vh, 620px)',
            borderRadius: '18px',
            overflow: 'hidden',
            position: 'relative',
            isolation: 'isolate',
            border: '1px solid #dbe4ed'
        }}>
            <MapContainer
                center={DEFAULT_CENTER}
                zoom={13}
                scrollWheelZoom={false}
                style={{
                    width: '100%',
                    height: '100%'
                }}
            >
                <TileLayer
                    url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
                    maxZoom={19}
                />

                <MapViewport
                    origin={origin}
                    destination={destination}
                    route={route}
                />

                {validPoint(origin) && (
                    <CircleMarker
                        center={toPosition(origin)}
                        radius={10}
                        pathOptions={{
                            color: '#ffffff',
                            fillColor: '#2563eb',
                            fillOpacity: 1,
                            weight: 3
                        }}
                    >
                        <Popup>
                            <strong>Starting point</strong>
                            <p>{origin.name}</p>
                        </Popup>
                    </CircleMarker>
                )}

                {validPoint(destination) && (
                    <CircleMarker
                        center={toPosition(destination)}
                        radius={10}
                        pathOptions={{
                            color: '#ffffff',
                            fillColor: '#dc2626',
                            fillOpacity: 1,
                            weight: 3
                        }}
                    >
                        <Popup>
                            <strong>Destination</strong>
                            <p>{destination.name}</p>
                        </Popup>
                    </CircleMarker>
                )}

                {routePositions.length > 1 && (
                    <>
                        <Polyline
                            positions={routePositions}
                            pathOptions={{
                                color: '#ffffff',
                                weight: 10,
                                opacity: 0.9
                            }}
                        />

                        <Polyline
                            positions={routePositions}
                            pathOptions={{
                                color: '#2563eb',
                                weight: 6,
                                opacity: 1
                            }}
                        />
                    </>
                )}

                {facilities.filter(validPoint).map(facility => (
                    <CircleMarker
                        key={facility.id}
                        center={toPosition(facility)}
                        radius={7}
                        pathOptions={{
                            color: '#ffffff',
                            fillColor: '#64748b',
                            fillOpacity: 0.9,
                            weight: 2
                        }}
                    >
                        <Popup>
                            <strong>{facility.name}</strong>
                            <p>{facility.type}</p>
                            <p>
                                {facility.distanceKm} km
                                straight-line distance
                            </p>
                            <small>
                                Availability not independently verified.
                            </small>
                        </Popup>
                    </CircleMarker>
                ))}
            </MapContainer>
        </div>
    );
}
