import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Circle, CircleMarker, Popup, useMap, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { api } from '../../services/api.js';
import { useAuth } from '../../auth/AuthContext.jsx';
import { Field, Page } from './module34/shared.jsx';
import { cardStyle, buttonStyle, gridStyle, inputStyle, labelStyle } from './module34/styles.js';

const COLORS = { Safe: '#22c55e', Caution: '#eab308', Dangerous: '#ef4444', Restricted: '#a855f7' };
const EMPTY = { name: '', status: 'Caution', latitude: '', longitude: '', radiusM: '200', note: '' };

// Distance in metres between two coordinates (haversine)
const distanceM = (a, b, c, d) => {
  const r = Math.PI / 180;
  const h = Math.sin(((c - a) * r) / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin(((d - b) * r) / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(h));
};

function FlyTo({ target }) {
  const map = useMap();
  useEffect(() => { if (target) map.flyTo(target, 15); }, [target, map]);
  return null;
}

function ClickToPick({ onPick }) {
  useMapEvents({ click: (e) => onPick(e.latlng) });
  return null;
}

export default function Module4() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [zones, setZones] = useState([]);
  const [filter, setFilter] = useState('All');
  const [target, setTarget] = useState(null);
  const [me, setMe] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const [loaded, setLoaded] = useState(false);

  const load = async () => {
    try {
      setZones((await api.get('/feature4/zones')).zones);
      setLoaded(true);
      setError('');
    } catch (e) { setError(e.message); }
  };

  // Refresh every minute so status changes reach open pages
  useEffect(() => {
    load();
    const timer = setInterval(load, 60000);
    return () => clearInterval(timer);
  }, []);

  const visible = zones.filter((z) => filter === 'All' || z.status === filter);
  const inside = me ? zones.filter((z) => distanceM(me[0], me[1], z.latitude, z.longitude) <= z.radiusM) : [];

  const locate = () => {
    if (!navigator.geolocation) return setError('Your browser does not support location.');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => { const p = [coords.latitude, coords.longitude]; setMe(p); setTarget(p); setError(''); },
      () => setError('Could not get your location. Please allow location access.')
    );
  };

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const reset = () => { setForm(EMPTY); setEditing(null); };

  const save = async (e) => {
    e.preventDefault();
    try {
      if (editing) await api.patch(`/feature4/zones/${editing}`, form);
      else await api.post('/feature4/zones', form);
      reset();
      await load();
    } catch (err) { setError(err.message); }
  };

  const edit = (z) => {
    setEditing(z._id);
    setForm({ name: z.name, status: z.status, latitude: String(z.latitude), longitude: String(z.longitude), radiusM: String(z.radiusM), note: z.note || '' });
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this zone?')) return;
    try {
      await api.delete(`/feature4/zones/${id}`);
      if (editing === id) reset();
      await load();
    } catch (err) { setError(err.message); }
  };

  return (
    <Page current="module4" title="Module 4: Beach Safety Status & Interactive Map" subtitle="See safety statuses, dangerous zones and restricted areas. Always follow lifeguards and local authorities." error={error}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
        {['All', ...Object.keys(COLORS)].map((s) => (
          <button key={s} onClick={() => setFilter(s)} style={{ ...buttonStyle, background: filter === s ? COLORS[s] || '#f59e0b' : '#23384d', color: filter === s ? '#111' : '#fff' }}>{s}</button>
        ))}
        <button style={buttonStyle} onClick={locate}>Check My Location</button>
      </div>

      {me && (
        <div style={{ ...cardStyle, borderColor: inside.length ? COLORS.Dangerous : undefined }}>
          {inside.length
            ? `You are inside: ${inside.map((z) => `${z.name} (${z.status})`).join(', ')}`
            : 'You are not inside any marked zone. This does not mean the area is safe.'}
        </div>
      )}

      <MapContainer center={[21.4, 92.0]} zoom={12} style={{ height: '460px', borderRadius: '14px', marginBottom: '20px', zIndex: 0 }}>
        <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <FlyTo target={target} />
        {isAdmin && <ClickToPick onPick={(p) => setForm((f) => ({ ...f, latitude: p.lat.toFixed(5), longitude: p.lng.toFixed(5) }))} />}
        {visible.map((z) => (
          <Circle key={`${z._id}-${z.status}`} center={[z.latitude, z.longitude]} radius={z.radiusM} pathOptions={{ color: COLORS[z.status], fillOpacity: 0.3 }}>
            <Popup><strong>{z.name}</strong><br />{z.status}<br />{z.note}{z.isSample && <><br /><em>Demo data</em></>}</Popup>
          </Circle>
        ))}
        {me && <CircleMarker center={me} radius={8} pathOptions={{ color: '#fff', fillColor: '#0284c7', fillOpacity: 1 }}><Popup>You are here</Popup></CircleMarker>}
      </MapContainer>

      {isAdmin && (
        <form style={cardStyle} onSubmit={save}>
          <h2>{editing ? 'Edit zone' : 'Add zone'} (Admin)</h2>
          <p style={{ color: '#aaa' }}>Click the map to fill in the coordinates.</p>
          <div style={gridStyle}>
            <Field label="Name" name="name" maxLength="120" value={form.name} onChange={onChange} required />
            <label style={labelStyle}>
              Status
              <select style={inputStyle} name="status" value={form.status} onChange={onChange}>
                {Object.keys(COLORS).map((s) => <option key={s}>{s}</option>)}
              </select>
            </label>
            <Field label="Latitude" name="latitude" type="number" step="any" value={form.latitude} onChange={onChange} required />
            <Field label="Longitude" name="longitude" type="number" step="any" value={form.longitude} onChange={onChange} required />
            <Field label="Radius (metres)" name="radiusM" type="number" min="25" max="5000" value={form.radiusM} onChange={onChange} required />
          </div>
          <Field label="Note" name="note" maxLength="500" value={form.note} onChange={onChange} />
          <button style={buttonStyle}>{editing ? 'Update Zone' : 'Add Zone'}</button>{' '}
          {editing && <button type="button" style={buttonStyle} onClick={reset}>Cancel</button>}
        </form>
      )}

      {loaded && visible.length === 0 && <p style={{ color: '#aaa' }}>No zones to show.</p>}
      {visible.map((z) => (
        <div key={z._id} style={{ ...cardStyle, borderLeft: `5px solid ${COLORS[z.status]}` }}>
          <h3 style={{ marginTop: 0 }}>{z.name}: <span style={{ color: COLORS[z.status] }}>{z.status}</span></h3>
          <p style={{ color: '#ccc' }}>{z.note}</p>
          <p style={{ color: '#999', fontSize: '13px' }}>
            {z.isSample ? 'Demo data, not an official warning. ' : ''}Updated {new Date(z.updatedAt).toLocaleString()}
          </p>
          <button style={buttonStyle} onClick={() => setTarget([z.latitude, z.longitude])}>Show on map</button>{' '}
          {isAdmin && <>
            <button style={buttonStyle} onClick={() => edit(z)}>Edit</button>{' '}
            <button style={{ ...buttonStyle, background: '#ef4444', color: '#fff' }} onClick={() => remove(z._id)}>Delete</button>
          </>}
        </div>
      ))}
    </Page>
  );
}
