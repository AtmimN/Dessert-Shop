import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const DEFAULT_CENTER = [-6.2088, 106.8456]; // Jakarta

const pinIcon = L.divIcon({
  className: 'custom-osm-pin',
  html: `
    <div style="transform: translate(-50%, -100%);">
      <svg width="32" height="40" viewBox="0 0 32 40" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M16 0C7.163 0 0 7.163 0 16C0 28 16 40 16 40C16 40 32 28 32 16C32 7.163 24.837 0 16 0Z" fill="#B45309"/>
        <circle cx="16" cy="15" r="6" fill="white"/>
      </svg>
    </div>
  `,
  iconSize: [0, 0],
  iconAnchor: [0, 0]
});

export default function AddressMapPicker({ address, onAddressChange }) {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);

  const [coords, setCoords] = useState(DEFAULT_CENTER);
  const [searchText, setSearchText] = useState('');
  const [searching, setSearching] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [locError, setLocError] = useState('');

  // Reverse geocoding via Nominatim (OpenStreetMap)
  const reverseGeocode = async (lat, lng) => {
    setResolving(true);
    setLocError('');
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&accept-language=id`
      );
      if (!res.ok) throw new Error('Gagal mengambil alamat dari peta');
      const data = await res.json();
      if (data && data.display_name) {
        onAddressChange(data.display_name);
      } else {
        onAddressChange(`${lat.toFixed(6)}, ${lng.toFixed(6)}`);
      }
    } catch (err) {
      console.warn('Reverse geocode error:', err);
      onAddressChange(`${lat.toFixed(6)}, ${lng.toFixed(6)}`);
    } finally {
      setResolving(false);
    }
  };

  // Update marker & map center
  const updatePosition = (lat, lng, shouldReverse = true) => {
    setCoords([lat, lng]);
    if (markerRef.current) {
      markerRef.current.setLatLng([lat, lng]);
    }
    if (mapRef.current) {
      mapRef.current.setView([lat, lng], Math.max(mapRef.current.getZoom(), 15));
    }
    if (shouldReverse) {
      reverseGeocode(lat, lng);
    }
  };

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: DEFAULT_CENTER,
      zoom: 13
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);

    const marker = L.marker(DEFAULT_CENTER, {
      draggable: true,
      icon: pinIcon
    }).addTo(map);

    marker.on('dragend', () => {
      const pos = marker.getLatLng();
      updatePosition(pos.lat, pos.lng, true);
    });

    map.on('click', (e) => {
      updatePosition(e.latlng.lat, e.latlng.lng, true);
    });

    mapRef.current = map;
    markerRef.current = marker;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  // Search location via Nominatim
  const handleSearchPlace = async (e) => {
    e.preventDefault();
    if (!searchText.trim()) return;
    setSearching(true);
    setLocError('');
    setSearchResults([]);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchText.trim())}&limit=5&countrycodes=id&accept-language=id`
      );
      if (!res.ok) throw new Error('Gagal mencari lokasi');
      const data = await res.json();
      if (!data || data.length === 0) {
        setLocError('Lokasi tidak ditemukan. Coba kata kunci lebih spesifik atau klik langsung di peta.');
      } else {
        setSearchResults(data);
      }
    } catch (err) {
      setLocError('Gagal mencari lokasi. Silakan klik langsung pada peta.');
    } finally {
      setSearching(false);
    }
  };

  const handleSelectSearchResult = (item) => {
    const lat = parseFloat(item.lat);
    const lng = parseFloat(item.lon);
    setSearchResults([]);
    setSearchText('');
    onAddressChange(item.display_name);
    updatePosition(lat, lng, false);
  };

  const handleUseMyLocation = () => {
    setLocError('');
    if (!navigator.geolocation) {
      setLocError('Browser tidak mendukung fitur GPS / Lokasi.');
      return;
    }
    setResolving(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        updatePosition(pos.coords.latitude, pos.coords.longitude, true);
      },
      () => {
        setResolving(false);
        setLocError('Izin lokasi ditolak atau GPS tidak tersedia. Silakan pilih titik di peta.');
      }
    );
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="block text-sm font-medium text-brown-700">
          Delivery Location (OpenStreetMap)
        </label>
        <button
          type="button"
          onClick={handleUseMyLocation}
          className="text-xs font-bold text-amber-700 hover:text-amber-800 bg-amber-50 hover:bg-amber-100 px-2.5 py-1 rounded-md border border-amber-200 transition-colors"
        >
          📍 Lokasi Saya
        </button>
      </div>

      {/* Search location bar (not a nested <form> because Cart wraps everything in <form>) */}
      <div className="flex gap-2">
        <input
          type="text"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleSearchPlace(e);
            }
          }}
          placeholder="Cari jalan / gedung / area..."
          className="flex-1 border border-brown-300 rounded-md px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
        />
        <button
          type="button"
          onClick={handleSearchPlace}
          disabled={searching}
          className="px-3 py-1.5 bg-brown-700 hover:bg-brown-800 disabled:bg-brown-400 text-white text-xs font-bold rounded-md transition-colors"
        >
          {searching ? '...' : 'Cari'}
        </button>
      </div>

      {/* Search dropdown results */}
      {searchResults.length > 0 && (
        <ul className="bg-white border border-brown-200 rounded-md shadow-md divide-y divide-brown-100 max-h-40 overflow-y-auto text-xs">
          {searchResults.map((item) => (
            <li key={item.place_id}>
              <button
                type="button"
                onClick={() => handleSelectSearchResult(item)}
                className="w-full text-left px-3 py-2 hover:bg-amber-50 text-brown-800 transition-colors"
              >
                {item.display_name}
              </button>
            </li>
          ))}
        </ul>
      )}

      {locError && (
        <p className="text-xs text-red-600 bg-red-50 px-2.5 py-1.5 rounded border border-red-200">
          {locError}
        </p>
      )}

      {/* Map Container */}
      <div className="rounded-lg overflow-hidden border border-brown-300 shadow-sm relative z-0">
        <div ref={mapContainerRef} className="w-full h-56" />
      </div>

      <p className="text-[11px] text-brown-500">
        Klik peta atau geser pin merah untuk menentukan titik pengiriman ({coords[0].toFixed(5)}, {coords[1].toFixed(5)}).
      </p>

      {/* Address Detail Textarea */}
      <div>
        <div className="flex items-center justify-between mb-1">
          <label className="block text-xs font-semibold text-brown-700">
            Detail Alamat Pengiriman
          </label>
          {resolving && (
            <span className="text-[11px] text-amber-700 font-medium animate-pulse">
              Mengambil alamat...
            </span>
          )}
        </div>
        <textarea
          required
          rows={3}
          className="w-full border border-brown-300 rounded-md shadow-sm p-2 focus:ring-brown-500 focus:border-brown-500 text-xs"
          placeholder="Pilih titik di peta atau ketik detail alamat (no. rumah, patokan)..."
          value={address}
          onChange={(e) => onAddressChange(e.target.value)}
        />
      </div>
    </div>
  );
}
