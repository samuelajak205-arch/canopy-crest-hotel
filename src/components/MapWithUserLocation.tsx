import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import { HOTEL_INFO } from '../constants';

const hotelCoords: [number, number] = [0.3476, 32.5825];

function LocationUpdater({ userCoords }: { userCoords: [number, number] | null }) {
  const map = useMap();
  useEffect(() => {
    if (userCoords) {
      const bounds = L.latLngBounds([hotelCoords, userCoords]);
      map.fitBounds(bounds, { padding: [50, 50] });
    }
  }, [userCoords, map]);
  return null;
}

export const MapWithUserLocation = () => {
  const [userCoords, setUserCoords] = useState<[number, number] | null>(null);
  const [error, setError] = useState<string>('');

  const getUserLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserCoords([position.coords.latitude, position.coords.longitude]);
        },
        () => {
          setError("Could not get your location.");
        }
      );
    } else {
      setError("Geolocation is not supported by this browser.");
    }
  };

  useEffect(() => {
    getUserLocation();
  }, []);

  return (
    <div className="relative h-full w-full">
      <div className="absolute top-4 left-4 z-[400] flex flex-col gap-2">
        <button 
          onClick={(e) => { e.preventDefault(); e.stopPropagation(); getUserLocation(); }}
          className="bg-white dark:bg-slate-800 text-slate-800 dark:text-white px-3 py-1.5 rounded-lg shadow-md text-sm font-semibold flex items-center gap-2 hover:bg-slate-50 transition"
        >
          🔄 Refresh my location
        </button>
        {error && <div className="bg-red-100 text-red-700 px-3 py-1.5 rounded-lg shadow-md text-xs">{error}</div>}
      </div>
      <MapContainer center={hotelCoords} zoom={14} style={{ height: "100%", width: "100%" }} className="z-0">
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <Marker position={hotelCoords}>
          <Popup>{HOTEL_INFO.name}<br/>{HOTEL_INFO.address}</Popup>
        </Marker>
        {userCoords && (
          <>
            <Marker position={userCoords} icon={L.divIcon({ className: 'custom-div-icon', html: '📍', iconSize: [24,24], bgPos: [12, 24] })}>
              <Popup>You are here</Popup>
            </Marker>
            <Polyline positions={[hotelCoords, userCoords]} color="#ef4444" weight={2} dashArray="5, 10" />
            <LocationUpdater userCoords={userCoords} />
          </>
        )}
      </MapContainer>
    </div>
  );
};
