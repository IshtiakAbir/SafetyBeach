/**
 * Lightweight map using the OpenStreetMap embed (no API key, no extra package).
 */
export default function LocationMap({ lat, lng, height = 240, zoomDelta = 0.006 }) {
  if (lat == null || lng == null) {
    return (
      <div style={{ height, borderRadius: 12, border: '1px dashed var(--glass-border)', display: 'grid', placeItems: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
        Waiting for your location…
      </div>
    );
  }
  const d = zoomDelta;
  const bbox = [lng - d, lat - d, lng + d, lat + d].map((n) => n.toFixed(6)).join(',');
  const src = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat.toFixed(6)},${lng.toFixed(6)}`;

  return (
    <iframe
      title="Your location"
      src={src}
      loading="lazy"
      style={{ width: '100%', height, border: '1px solid var(--glass-border)', borderRadius: 12, display: 'block' }}
    />
  );
}
