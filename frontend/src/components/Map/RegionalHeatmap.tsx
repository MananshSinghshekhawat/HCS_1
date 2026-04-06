import React from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import { HeatmapLayer } from 'react-leaflet-heatmap-layer-v3';
import 'leaflet/dist/leaflet.css';

interface HeatmapDataPoint {
  lat: number;
  lng: number;
  intensity: number;
  symptom: string;
  date: string;
}

interface RegionalHeatmapProps {
  data: HeatmapDataPoint[];
}

const RegionalHeatmap: React.FC<RegionalHeatmapProps> = ({ data }) => {
  // Default center (e.g., center of current view or fallback)
  const defaultCenter: [number, number] = [37.7749, -122.4194];
  
  let center = defaultCenter;
  if (data.length > 0) {
    const sumLat = data.reduce((acc, curr) => acc + curr.lat, 0);
    const sumLng = data.reduce((acc, curr) => acc + curr.lng, 0);
    center = [sumLat / data.length, sumLng / data.length];
  }

  return (
    <div className="h-[450px] w-full z-0 relative rounded-3xl overflow-hidden shadow-inner border border-gray-100 bg-gray-50">
      <MapContainer center={center} zoom={12} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
        />
        
        {/* @ts-ignore - HeatmapLayer often lacks standard types */}
        <HeatmapLayer
          points={data}
          longitudeExtractor={(m: HeatmapDataPoint) => m.lng}
          latitudeExtractor={(m: HeatmapDataPoint) => m.lat}
          intensityExtractor={(m: HeatmapDataPoint) => m.intensity}
          radius={25}
          blur={15}
          max={1}
        />

        {data.length > 0 && data.slice(0, 50).map((point, idx) => (
          <CircleMarker
            key={idx}
            center={[point.lat, point.lng]}
            radius={8}
            pathOptions={{ fillColor: 'transparent', color: 'transparent', weight: 0 }}
          >
            <Popup>
              <div className="p-2 space-y-1">
                <p className="text-xs font-bold text-primary-600 uppercase tracking-widest">Symptom Cluster</p>
                <p className="text-sm font-medium text-gray-800">{point.symptom}</p>
                <p className="text-[10px] text-gray-400 font-bold">{new Date(point.date).toLocaleDateString()}</p>
              </div>
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  );
};

export default RegionalHeatmap;
