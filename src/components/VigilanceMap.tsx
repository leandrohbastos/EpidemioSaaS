'use client';

import React from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

export interface VigilancePoint {
  id: string;
  lat: number;
  lng: number;
  prioridade: string;
  bairro: string;
}

interface VigilanceMapProps {
  centerLat: number;
  centerLng: number;
  points: VigilancePoint[];
}

function getColorForPriority(prioridade: string): string {
  switch (prioridade) {
    case 'NIVEL_3': return '#DC2626';
    case 'NIVEL_2': return '#D97706';
    case 'NIVEL_1': return '#16A34A';
    default: return '#2563EB';
  }
}

export default function VigilanceMap({ centerLat, centerLng, points }: VigilanceMapProps) {
  return (
    <div style={{ height: 420, width: '100%', borderRadius: 12, overflow: 'hidden', border: '1px solid #E5E7EB' }}>
      <MapContainer center={[centerLat, centerLng]} zoom={13} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {points.map((pt, idx) => {
          const color = getColorForPriority(pt.prioridade);
          return (
            <CircleMarker
              key={`${pt.id}-${idx}`}
              center={[pt.lat, pt.lng]}
              radius={10}
              pathOptions={{
                color,
                fillColor: color,
                fillOpacity: 0.45,
                weight: 2,
              }}
            >
              <Popup>
                <div style={{ fontSize: 13 }}>
                  <strong>{pt.bairro}</strong>
                  <div>Prioridade: <strong>{pt.prioridade}</strong></div>
                  <div style={{ fontSize: 11, color: '#6B7280' }}>Localização aproximada (LGPD)</div>
                </div>
              </Popup>
            </CircleMarker>
          );
        })}
      </MapContainer>
    </div>
  );
}
