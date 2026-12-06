import L from 'leaflet'
import { MapContainer, Marker, TileLayer } from 'react-leaflet'

/** Small static preview map with a single pin — enough to recognise a place. */
export default function MiniMap({ lat, lng, label }: { lat: number; lng: number; label: string }) {
  const icon = L.divIcon({
    className: 'marker-wrap marker-selected',
    html: '<span class="marker-label">•</span>',
    iconSize: [24, 24],
    iconAnchor: [12, 24],
  })
  return (
    <div className="minimap" aria-label={label}>
      <MapContainer
        center={[lat, lng]}
        zoom={15}
        className="leaflet-shell minimap-shell"
        scrollWheelZoom={false}
        zoomControl={false}
        attributionControl={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Marker position={[lat, lng]} icon={icon} title={label} />
      </MapContainer>
    </div>
  )
}
