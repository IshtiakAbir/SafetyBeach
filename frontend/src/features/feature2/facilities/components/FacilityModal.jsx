import { useEffect, useState } from 'react';
import { X, Clock, Banknote, Accessibility, Users, Navigation, ShieldCheck, History } from 'lucide-react';
import facilityApi from '../facilityApi';
import StatusBadge from './StatusBadge';
import LocationMap from '../../sos/components/LocationMap';
import { FACILITY_TYPES, STATUS, ISSUES, GENDER_LABELS, SOURCE_LABELS, ago, hoursText, mapsLink } from '../constants';
import { button, input, label } from '../../shared/ui';

const REPORT_CHOICES = ['AVAILABLE', 'LIMITED', 'OUT_OF_SERVICE'];

/**
 * Facility details + "report what you see" form for travellers,
 * plus "set official status" for staff (admin).
 */
export default function FacilityModal({ facility: initial, startWithReport, isAdmin, onClose, onUpdated }) {
  const [f, setF] = useState(initial);
  const [reports, setReports] = useState([]);
  const [myLast, setMyLast] = useState(null);
  const [status, setStatus] = useState(startWithReport ? '' : null);
  const [issues, setIssues] = useState([]);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null); // { ok, text }

  const [staffStatus, setStaffStatus] = useState(initial.status);
  const [staffNote, setStaffNote] = useState('');

  const load = () =>
    facilityApi.get(initial._id).then((r) => {
      setF((prev) => ({ ...prev, ...r.data }));
      setReports(r.recentReports || []);
      setMyLast(r.myLastReport);
    }).catch(() => {});

  useEffect(() => {
    load();
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [initial._id]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggleIssue = (i) => setIssues((p) => (p.includes(i) ? p.filter((x) => x !== i) : [...p, i]));

  const submitReport = async () => {
    setSaving(true);
    setMsg(null);
    try {
      const res = await facilityApi.report(f._id, { status, issues: status === 'AVAILABLE' ? [] : issues, note: note.trim() || undefined });
      setMsg({ ok: true, text: res.message });
      setStatus(null); setIssues([]); setNote('');
      await load();
      onUpdated?.();
    } catch (e) {
      setMsg({ ok: false, text: e.message });
    } finally {
      setSaving(false);
    }
  };

  const submitStaff = async () => {
    setSaving(true);
    setMsg(null);
    try {
      const res = await facilityApi.setStatus(f._id, { status: staffStatus, note: staffNote.trim() || undefined, issues });
      setMsg({ ok: true, text: res.message });
      setStaffNote('');
      await load();
      onUpdated?.();
    } catch (e) {
      setMsg({ ok: false, text: e.message });
    } finally {
      setSaving(false);
    }
  };

  const t = FACILITY_TYPES[f.type];
  const Icon = t.icon;
  const [lng, lat] = f.location.coordinates;
  const needsIssue = status === 'OUT_OF_SERVICE' && !issues.length && !note.trim();

  return (
    <div role="dialog" aria-modal="true" aria-label={f.name} onClick={onClose}
      style={{ position: 'fixed', inset: 0, background: 'rgba(2,6,23,0.75)', backdropFilter: 'blur(4px)', zIndex: 1000, display: 'grid', placeItems: 'center', padding: '1rem' }}>
      <div onClick={(e) => e.stopPropagation()}
        style={{ width: 'min(720px, 100%)', maxHeight: '92vh', overflowY: 'auto', background: '#0f172a', border: '1px solid var(--glass-border)', borderRadius: 18, padding: '1.4rem', display: 'grid', gap: '1rem' }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
          <span style={{ width: 44, height: 44, borderRadius: 12, display: 'grid', placeItems: 'center', background: `${t.color}22`, flexShrink: 0 }}>
            <Icon size={22} color={t.color} />
          </span>
          <div style={{ flex: 1 }}>
            <h2 style={{ margin: 0, fontSize: '1.25rem', color: '#fff', fontFamily: 'var(--font-heading)' }}>{f.name}</h2>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 2 }}>{f.beachName} · {f.landmark} · <code style={{ color: 'var(--text-dim)' }}>{f.code}</code></div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" style={{ background: 'rgba(255,255,255,0.06)', border: 'none', borderRadius: 10, padding: 8, cursor: 'pointer', color: '#fff', lineHeight: 0 }}><X size={18} /></button>
        </div>

        {/* Current status */}
        <div style={{ padding: '0.85rem 1rem', borderRadius: 12, background: STATUS[f.status]?.bg, border: `1px solid ${STATUS[f.status]?.color}55`, display: 'grid', gap: 6 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <StatusBadge status={f.status} />
            {!f.openNow && <strong style={{ fontSize: '0.8rem', color: '#cbd5e1' }}>Closed now ({hoursText(f)})</strong>}
            <span style={{ marginLeft: 'auto', fontSize: '0.75rem', color: f.isStale ? '#fca5a5' : 'var(--text-muted)' }}>
              Updated {ago(f.minutesSinceUpdate)} by {SOURCE_LABELS[f.statusSource]}
            </span>
          </div>
          {f.statusNote && <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{f.statusNote}</div>}
          {f.activeIssues?.length > 0 && <div style={{ fontSize: '0.8rem', color: '#fecaca' }}>Issues: {f.activeIssues.map((i) => ISSUES[i]).join(', ')}</div>}
          {f.pendingReport?.status && f.pendingReport.status !== f.status && (
            <div style={{ fontSize: '0.8rem', color: '#fcd34d' }}>
              Unconfirmed: {f.pendingReport.count} {f.pendingReport.count > 1 ? 'travellers say' : 'traveller says'} “{STATUS[f.pendingReport.status]?.label}”. One more matching report will confirm it.
            </div>
          )}
        </div>

        {/* Facts */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem 1.1rem', fontSize: '0.83rem', color: 'var(--text-secondary)' }}>
          <span><Clock size={13} /> {hoursText(f)}</span>
          <span><Banknote size={13} /> {f.fee ? `৳${f.fee} per use` : 'Free'}</span>
          {f.gender && <span><Users size={13} /> {GENDER_LABELS[f.gender]}</span>}
          {f.capacity ? <span>Capacity {f.capacity}</span> : null}
          <span style={{ color: f.wheelchairAccessible ? '#7dd3fc' : 'var(--text-dim)' }}><Accessibility size={13} /> {f.wheelchairAccessible ? 'Wheelchair accessible' : 'Not wheelchair accessible'}</span>
          {f.managedBy && <span>Managed by {f.managedBy}</span>}
        </div>

        {/* Report form */}
        <div style={{ padding: '1rem', borderRadius: 12, background: 'rgba(2,132,199,0.08)', border: '1px solid rgba(2,132,199,0.3)', display: 'grid', gap: '0.75rem' }}>
          <strong style={{ color: '#fff', fontSize: '0.95rem' }}>Are you here? Tell other travellers what you see</strong>
          {myLast && <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Your last report: {STATUS[myLast.status]?.label} · {new Date(myLast.createdAt).toLocaleTimeString()}</span>}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {REPORT_CHOICES.map((s) => {
              const meta = STATUS[s];
              const SIcon = meta.icon;
              const on = status === s;
              return (
                <button key={s} type="button" onClick={() => setStatus(s)} aria-pressed={on} style={{
                  display: 'inline-flex', alignItems: 'center', gap: 6, padding: '0.55rem 0.95rem', borderRadius: 10, cursor: 'pointer', fontWeight: 700, fontSize: '0.85rem', fontFamily: 'inherit',
                  background: on ? meta.color : meta.bg, color: on ? '#0b1320' : meta.color, border: `1px solid ${meta.color}88`
                }}>
                  <SIcon size={15} /> {s === 'AVAILABLE' ? 'Working fine' : meta.label}
                </button>
              );
            })}
          </div>
          {status && status !== 'AVAILABLE' && (
            <div>
              <span style={label}>What's wrong?</span>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {Object.entries(ISSUES).map(([k, v]) => (
                  <button key={k} type="button" onClick={() => toggleIssue(k)} aria-pressed={issues.includes(k)} style={{
                    padding: '0.3rem 0.7rem', borderRadius: 999, cursor: 'pointer', fontSize: '0.76rem', fontWeight: 700, fontFamily: 'inherit',
                    background: issues.includes(k) ? 'rgba(239,68,68,0.25)' : 'transparent', color: issues.includes(k) ? '#fecaca' : 'var(--text-muted)',
                    border: `1px solid ${issues.includes(k) ? 'rgba(239,68,68,0.6)' : 'rgba(255,255,255,0.15)'}`
                  }}>{v}</button>
                ))}
              </div>
            </div>
          )}
          {status && (
            <>
              <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="Optional note, e.g. “only the women's side is open”" style={input} aria-label="Note" />
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <button type="button" disabled={saving || needsIssue} onClick={submitReport} style={{ ...button('#0284c7'), opacity: needsIssue ? 0.5 : 1 }}>
                  {saving ? 'Sending…' : 'Send report'}
                </button>
                <button type="button" onClick={() => { setStatus(null); setIssues([]); }} style={button('rgba(255,255,255,0.06)', true)}>Cancel</button>
                {needsIssue && <span style={{ fontSize: '0.78rem', color: '#fcd34d' }}>Pick what's wrong or add a note</span>}
              </div>
            </>
          )}
          {msg && <div role="status" style={{ fontSize: '0.85rem', color: msg.ok ? '#86efac' : '#fca5a5' }}>{msg.text}</div>}
        </div>

        {/* Staff controls */}
        {isAdmin && (
          <div style={{ padding: '1rem', borderRadius: 12, background: 'rgba(168,85,247,0.08)', border: '1px solid rgba(168,85,247,0.35)', display: 'grid', gap: '0.6rem' }}>
            <strong style={{ color: '#e9d5ff', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: 6 }}><ShieldCheck size={16} /> Staff: set official status</strong>
            <div style={{ display: 'grid', gridTemplateColumns: '180px 1fr auto', gap: 8 }} className="f2-staff-row">
              <select value={staffStatus} onChange={(e) => setStaffStatus(e.target.value)} style={input} aria-label="Official status">
                {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </select>
              <input value={staffNote} onChange={(e) => setStaffNote(e.target.value)} placeholder="Note shown to travellers" maxLength={300} style={input} aria-label="Staff note" />
              <button type="button" disabled={saving} onClick={submitStaff} style={button('#7c3aed')}>Update</button>
            </div>
            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Staff updates take effect immediately and can't be overridden by travellers for 60 minutes.</span>
          </div>
        )}

        <LocationMap lat={lat} lng={lng} height={190} zoomDelta={0.0025} />
        <a href={mapsLink(f)} target="_blank" rel="noreferrer" style={{ ...button('rgba(255,255,255,0.06)', true), justifySelf: 'start' }}><Navigation size={14} /> Directions</a>

        {/* Recent reports + history */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem' }}>
          <div>
            <h4 style={hdr}>Recent traveller reports</h4>
            {reports.length === 0 && <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-dim)' }}>No reports yet.</p>}
            {reports.map((r) => (
              <div key={r._id} style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: 6 }}>
                <strong style={{ color: STATUS[r.status]?.color }}>{STATUS[r.status]?.short}</strong>
                {r.issues?.length ? ` · ${r.issues.map((i) => ISSUES[i]).join(', ')}` : ''}
                {r.note ? ` — “${r.note}”` : ''}
                <span style={{ color: 'var(--text-dim)' }}> · {r.isMine ? 'you' : r.userName} · {new Date(r.createdAt).toLocaleString()}</span>
              </div>
            ))}
          </div>
          <div>
            <h4 style={hdr}><History size={12} /> Status history</h4>
            {f.statusHistory?.map((h, i) => (
              <div key={i} style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: 6 }}>
                <strong style={{ color: STATUS[h.status]?.color }}>{STATUS[h.status]?.short}</strong> by {SOURCE_LABELS[h.source]}{h.by ? ` (${h.by})` : ''}
                {h.note ? ` — ${h.note}` : ''}
                <span style={{ color: 'var(--text-dim)' }}> · {new Date(h.at).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
        {f.isSample && <p style={{ margin: 0, fontSize: '0.72rem', color: 'var(--text-dim)' }}>Sample facility — location and details are approximate.</p>}
      </div>
      <style>{`@media (max-width: 600px) { .f2-staff-row { grid-template-columns: 1fr !important; } }`}</style>
    </div>
  );
}

const hdr = { margin: '0 0 0.5rem', fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'flex', alignItems: 'center', gap: 5 };
