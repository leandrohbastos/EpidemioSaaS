'use client';

import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for default marker icons in Next.js
const iconRetinaUrl = 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png';
const iconUrl = 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png';
const shadowUrl = 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png';

const DefaultIcon = L.icon({
  iconUrl,
  iconRetinaUrl,
  shadowUrl,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  tooltipAnchor: [16, -28],
  shadowSize: [41, 41],
});
L.Marker.prototype.options.icon = DefaultIcon;

// Custom colored icons based on type
const getIconForType = (tipo: string) => {
  let color = 'blue';
  const t = tipo.toLowerCase();
  if (t.includes('ubs') || t.includes('posto')) color = 'blue';
  else if (t.includes('upa') || t.includes('pronto')) color = 'red';
  else if (t.includes('hospital')) color = 'green';
  else if (t.includes('referência')) color = 'gold';

  return new L.Icon({
    iconUrl: `https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-${color}.png`,
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
  });
};

function ClickEventComponent({ onMapClick }: { onMapClick?: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      if (onMapClick) onMapClick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

function ChangeViewComponent({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, map.getZoom());
  }, [center, map]);
  return null;
}

interface MapComponentProps {
  units: any[];
  centerLat?: number;
  centerLng?: number;
  onMapClick?: (lat: number, lng: number) => void;
  selectedUnitId?: string;
  isEditing?: boolean;
  tempLat?: number;
  tempLng?: number;
}

export default function MapComponent({ 
  units, 
  centerLat = -3.4533, 
  centerLng = -44.8143, 
  onMapClick, 
  selectedUnitId,
  isEditing,
  tempLat,
  tempLng
}: MapComponentProps) {
  const center: [number, number] = [centerLat, centerLng];

  return (
    <div style={{ height: '100%', width: '100%', borderRadius: 12, overflow: 'hidden', border: '1px solid #E5E7EB' }}>
      <MapContainer center={center} zoom={13} style={{ height: '100%', width: '100%' }}>
        <ChangeViewComponent center={center} />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        
        {isEditing && onMapClick && <ClickEventComponent onMapClick={onMapClick} />}

        {units.map((unit) => {
          if (!unit.lat || !unit.lng) return null;
          // Se estiver editando E esta for a unidade sendo editada E tivermos temp coords, usa as temp coords
          const lat = (isEditing && selectedUnitId === unit.id && tempLat !== undefined) ? tempLat : unit.lat;
          const lng = (isEditing && selectedUnitId === unit.id && tempLng !== undefined) ? tempLng : unit.lng;
          
          return (
            <Marker 
              key={unit.id} 
              position={[lat, lng]} 
              icon={getIconForType(unit.tipo)}
            >
              <Popup>
                <div>
                  <strong style={{ display: 'block', fontSize: 14 }}>{unit.nome}</strong>
                  <span style={{ color: '#6B7280', fontSize: 12 }}>{unit.tipo}</span><br />
                  <span style={{ fontSize: 13, marginTop: 4, display: 'block' }}>{unit.endereco} - {unit.bairro}</span>
                  {unit.telefone && <span style={{ fontSize: 12, display: 'block' }}>📞 {unit.telefone}</span>}
                </div>
              </Popup>
            </Marker>
          );
        })}

        {/* Marcador temporário para nova unidade sendo cadastrada */}
        {isEditing && !selectedUnitId && tempLat !== undefined && tempLng !== undefined && (
           <Marker position={[tempLat, tempLng]} icon={getIconForType('new')}>
             <Popup>Nova Unidade</Popup>
           </Marker>
        )}
      </MapContainer>
    </div>
  );
}
