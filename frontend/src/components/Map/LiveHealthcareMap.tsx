import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import api from '../../utils/api';
import { Loader2, Hospital } from 'lucide-react';
import { Link } from 'react-router-dom';

// Fix for default Leaflet markers in React
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const myLocationIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

interface Organization {
  _id: string;
  name: string;
  type: string;
  address: string;
  location: {
    coordinates: [number, number]; // [lng, lat]
  };
  distance?: number;
  availableBeds: number;
  resources: {
    ventilators: { total: number; available: number };
    icuBeds: { total: number; available: number };
    bloodBank: Record<string, number>;
  };
  operatingHours?: {
    open: string;
    close: string;
  };
}

const LiveHealthcareMap = () => {
  const [position, setPosition] = useState<[number, number] | null>(null);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Filter States
  const [selectedType, setSelectedType] = useState<string>('');
  const [selectedSpecialty, setSelectedSpecialty] = useState<string>('');
  const [openNow, setOpenNow] = useState<boolean>(false);

  const fetchOrganizations = async (lat: number, lng: number) => {
    setLoading(true);
    try {
      let url = `/organizations/nearby?lat=${lat}&lng=${lng}&radius=50000`;
      if (selectedType) url += `&type=${selectedType}`;
      if (selectedSpecialty) url += `&specialty=${selectedSpecialty}`;
      if (openNow) url += `&openNow=true`;
      
      const { data } = await api.get(url);
      setOrganizations(data);
    } catch (e) {
      console.error("Failed to fetch nearby organizations", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (loc) => {
          const lat = loc.coords.latitude;
          const lng = loc.coords.longitude;
          setPosition([lat, lng]);
          fetchOrganizations(lat, lng);
        },
        (error) => {
          console.error("Location access denied", error);
          const fallback: [number, number] = [37.7749, -122.4194];
          setPosition(fallback);
          fetchOrganizations(fallback[0], fallback[1]);
        }
      );
    } else {
      const fallback: [number, number] = [37.7749, -122.4194];
      setPosition(fallback);
      fetchOrganizations(fallback[0], fallback[1]);
    }
  }, [selectedType, selectedSpecialty, openNow]);

  if (loading) {
    return (
      <div className="h-96 w-full flex items-center justify-center bg-gray-50 rounded-2xl border border-gray-100">
        <Loader2 className="w-8 h-8 text-primary-500 animate-spin" />
        <span className="ml-3 font-semibold text-gray-600">Locating healthcare near you...</span>
      </div>
    );
  }

  if (!position) return null;

  return (
    <div className="bg-white rounded-3xl shadow-sm border border-gray-200 overflow-hidden relative">
      <div className="p-4 bg-gradient-to-r from-primary-600 to-primary-700 text-white">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-lg flex items-center gap-2">
            <Hospital className="w-5 h-5" />
            Healthcare Near Me
          </h3>
          <span className="text-xs bg-white/20 px-2 py-1 rounded-full font-semibold backdrop-blur-sm">
            {organizations.length} Facilities found
          </span>
        </div>
        
        {/* Filter Toolbar */}
        <div className="flex flex-wrap gap-2 items-center">
          <select 
            value={selectedType} 
            onChange={(e) => setSelectedType(e.target.value)}
            className="bg-white/10 hover:bg-white/20 border-none text-xs font-semibold rounded-lg px-3 py-2 outline-none cursor-pointer transition-colors text-white"
          >
            <option value="" className="text-gray-900">All Types</option>
            <option value="Private" className="text-gray-900">Private</option>
            <option value="Government" className="text-gray-900">Government</option>
            <option value="NGO" className="text-gray-900">NGO</option>
          </select>

          <select 
            value={selectedSpecialty} 
            onChange={(e) => setSelectedSpecialty(e.target.value)}
            className="bg-white/10 hover:bg-white/20 border-none text-xs font-semibold rounded-lg px-3 py-2 outline-none cursor-pointer transition-colors text-white"
          >
            <option value="" className="text-gray-900">All Specialties</option>
            <option value="General Physician" className="text-gray-900">General Physician</option>
            <option value="Cardiology" className="text-gray-900">Cardiology</option>
            <option value="Orthopedics" className="text-gray-900">Orthopedics</option>
            <option value="Gynecology" className="text-gray-900">Gynecology</option>
          </select>

          <button 
            onClick={() => setOpenNow(!openNow)}
            className={`text-xs font-bold px-3 py-2 rounded-lg transition-all ${openNow ? 'bg-white text-primary-600' : 'bg-white/10 text-white hover:bg-white/20'}`}
          >
            Open Now
          </button>
        </div>
      </div>
      
      <div className="h-[400px] w-full z-0 relative">
        <MapContainer center={position} zoom={13} style={{ height: '100%', width: '100%' }}>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          
          {/* User Location */}
          <Circle center={position} radius={500} pathOptions={{ color: 'red', fillColor: '#fca5a5', fillOpacity: 0.4 }} />
          <Marker position={position} icon={myLocationIcon}>
            <Popup>
              <div className="font-bold text-gray-900">You are here</div>
            </Popup>
          </Marker>

          {/* Hospitals */}
          {organizations.map(org => {
            const orgLat = org.location.coordinates[1];
            const orgLng = org.location.coordinates[0];
            
            return (
              <Marker key={org._id} position={[orgLat, orgLng]}>
                <Popup>
                  <div className="p-1 min-w-[180px]">
                    <h4 className="font-bold text-primary-700 text-base mb-0.5">{org.name}</h4>
                    <div className="flex items-center gap-2 mb-2">
                       <span className="text-[10px] bg-primary-50 text-primary-700 px-1.5 py-0.5 rounded-md uppercase font-bold border border-primary-100">{org.type}</span>
                       <span className={`text-[10px] px-1.5 py-0.5 rounded-md uppercase font-bold border ${org.availableBeds > 0 ? 'bg-green-50 text-green-700 border-green-100' : 'bg-red-50 text-red-700 border-red-100'}`}>
                         {org.availableBeds > 0 ? 'Beds Available' : 'No Beds'}
                       </span>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-2 mb-3">
                       <div className="bg-gray-50 p-2 rounded-lg border border-gray-100 text-center">
                          <p className="text-[10px] text-gray-500 font-bold uppercase mb-1">Ventilators</p>
                          <p className={`text-sm font-black ${org.resources?.ventilators?.available > 0 ? 'text-blue-600' : 'text-gray-400'}`}>
                            {org.resources?.ventilators?.available || 0}
                          </p>
                       </div>
                       <div className="bg-gray-50 p-2 rounded-lg border border-gray-100 text-center">
                          <p className="text-[10px] text-gray-500 font-bold uppercase mb-1">ICU Beds</p>
                          <p className={`text-sm font-black ${org.resources?.icuBeds?.available > 0 ? 'text-red-600' : 'text-gray-400'}`}>
                            {org.resources?.icuBeds?.available || 0}
                          </p>
                       </div>
                    </div>

                    <Link to={`/organization/${org._id}`} className="block w-full text-center bg-primary-600 hover:bg-primary-700 text-white font-bold text-xs py-2 rounded-lg transition-all shadow-sm hover:shadow-md">
                      View Facilities & SOS
                    </Link>
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      </div>
    </div>
  );
};

export default LiveHealthcareMap;
