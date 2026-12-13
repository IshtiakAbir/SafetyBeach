import React, { useCallback, useEffect, useState } from 'react';
import {
  Hotel,
  UtensilsCrossed,
  Lock,
  Copy,
  Check,
  Plane,
  Camera,
  Map,
  LifeBuoy,
  Ship,
  Headphones,
  Crown,
  XCircle,
  Send,
  ConciergeBell,
} from 'lucide-react';
import Alert from '../../../components/ui/Alert';
import Button from '../../../components/ui/Button';
import Loader from '../../../components/ui/Loader';
import { fetchPremiumDeals, fetchServiceRequests, createServiceRequest, cancelServiceRequest } from '../services/premiumApi';
import { input, label, panel, pill, sectionTitle, tabButton, todayBD, STATUS_COLORS } from './f3ui';

const SERVICE_ICONS = { Plane, Camera, Map, LifeBuoy, Ship, Headphones };

/* ───────────────────────────── Deals ───────────────────────────── */

export function PremiumDeals({ isPremium, onUpgrade }) {
  const [category, setCategory] = useState('all');
  const [deals, setDeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const res = await fetchPremiumDeals(category);
        if (active) setDeals(res?.data || []);
      } catch (err) {
        if (active) setError(err.message || 'Could not load deals.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [category, isPremium]);

  const copy = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(code);
      setTimeout(() => setCopied(''), 1800);
    } catch {
      setError('Copy failed — please select the code manually.');
    }
  };

  return (
    <div>
      <Alert type="danger" message={error} onClose={() => setError('')} />
      <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
        {['all', 'Hotel', 'Restaurant'].map((c) => (
          <button key={c} type="button" onClick={() => setCategory(c)} style={tabButton(category === c, '#fbbf24')}>
            {c === 'all' ? 'All deals' : `${c}s`}
          </button>
        ))}
      </div>

      {!isPremium && (
        <div style={{ ...panel, marginBottom: '1rem', borderColor: 'rgba(251,191,36,0.4)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          <span style={{ color: '#fcd34d', fontSize: '0.9rem' }}>
            <Lock size={14} style={{ verticalAlign: 'middle' }} /> Discount codes unlock with any Premium plan (10–20% off).
          </span>
          <Button variant="primary" size="sm" icon={Crown} onClick={onUpgrade}>
            Unlock deals
          </Button>
        </div>
      )}

      {loading ? (
        <Loader message="Loading partner deals..." />
      ) : deals.length === 0 ? (
        <p style={{ color: 'var(--text-muted)' }}>No partner hotels or restaurants found in the location catalogue.</p>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '1rem' }}>
          {deals.map((d) => {
            const Icon = d.category === 'Hotel' ? Hotel : UtensilsCrossed;
            return (
              <div key={d.id} style={{ ...panel, padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                <div style={{ position: 'relative' }}>
                  {d.coverImage ? (
                    <img src={d.coverImage} alt={d.name} loading="lazy" style={{ width: '100%', height: 130, objectFit: 'cover', filter: d.locked ? 'grayscale(0.6)' : 'none' }} />
                  ) : (
                    <div style={{ height: 130, background: 'linear-gradient(135deg,#1e3a5f,#0f2b48)' }} />
                  )}
                  <span style={{ ...pill('#fbbf24'), position: 'absolute', top: 10, right: 10, background: 'rgba(0,0,0,0.65)', fontSize: '0.85rem' }}>{d.discountPct}% OFF</span>
                </div>
                <div style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.45rem', flex: 1 }}>
                  <strong style={{ color: '#fff' }}>{d.name}</strong>
                  <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                    <Icon size={12} style={{ verticalAlign: 'middle' }} /> {d.category}
                    {d.address ? ` · ${d.address}` : ''}
                  </span>
                  <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)', flex: 1 }}>{d.shortDescription}</p>
                  {d.locked ? (
                    <div style={{ ...pill('#94a3b8'), justifyContent: 'center', padding: '0.5rem' }}>
                      <Lock size={12} /> Premium members only
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => copy(d.dealCode)}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '0.55rem 0.75rem',
                          borderRadius: 10,
                          border: '1px dashed #fbbf24',
                          background: 'rgba(251,191,36,0.08)',
                          color: '#fcd34d',
                          fontFamily: 'monospace',
                          fontSize: '0.86rem',
                          cursor: 'pointer',
                        }}
                      >
                        {d.dealCode} {copied === d.dealCode ? <Check size={14} /> : <Copy size={14} />}
                      </button>
                      <span style={{ fontSize: '0.72rem', color: 'var(--text-dim)' }}>
                        {d.terms} Valid until {new Date(d.validUntil).toLocaleDateString()}.
                      </span>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ───────────────────────────── Services ───────────────────────────── */

export function PremiumServices({ isPremium = true, services = [], plans = [], membership, onUpgrade }) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState(null);
  const [form, setForm] = useState({ preferredDate: todayBD(1), preferredTime: '10:00', location: '', guests: 2, notes: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const allowed = new Set(membership?.benefits?.services || []);
  const planName = (id) => plans.find((p) => p.id === id)?.name || id;

  const load = useCallback(async () => {
    if (!isPremium) {
      setRequests([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetchServiceRequests();
      setRequests(res?.data || []);
    } catch (err) {
      setError(err.message || 'Could not load service requests.');
    } finally {
      setLoading(false);
    }
  }, [isPremium]);

  useEffect(() => {
    load();
  }, [load]);

  const submit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await createServiceRequest({ serviceId: active.id, ...form, guests: Number(form.guests) });
      setNotice(res?.message || 'Service requested.');
      setTimeout(() => setNotice(''), 4000);
      setActive(null);
      setForm((f) => ({ ...f, location: '', notes: '' }));
      load();
    } catch (err) {
      setError(err.message || 'Could not request this service.');
    } finally {
      setSubmitting(false);
    }
  };

  const cancel = async (id) => {
    try {
      await cancelServiceRequest(id);
      load();
    } catch (err) {
      setError(err.message || 'Could not cancel request.');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <Alert type="danger" message={error} onClose={() => setError('')} />
      <Alert type="success" message={notice} onClose={() => setNotice('')} />

      {!isPremium && (
        <div style={{ ...panel, borderColor: 'rgba(251,191,36,0.45)', background: 'rgba(251,191,36,0.07)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          <span style={{ color: '#fcd34d', fontSize: '0.9rem', flex: 1, minWidth: 240 }}>
            <Crown size={15} style={{ verticalAlign: 'middle' }} /> These premium travel services are included with Premium plans. Each card shows the plan you need.
          </span>
          <Button variant="primary" size="sm" icon={Crown} onClick={onUpgrade}>
            Upgrade
          </Button>
        </div>
      )}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '1rem' }}>
        {services.map((s) => {
          const Icon = SERVICE_ICONS[s.icon] || ConciergeBell;
          const unlocked = allowed.has(s.id);
          return (
            <div key={s.id} style={{ ...panel, display: 'flex', flexDirection: 'column', gap: '0.55rem', opacity: unlocked ? 1 : 0.7 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ width: 40, height: 40, borderRadius: 12, background: 'rgba(167,139,250,0.15)', display: 'grid', placeItems: 'center' }}>
                  <Icon size={19} color="#a78bfa" />
                </div>
                <span style={pill(unlocked ? '#10b981' : '#94a3b8')}>{unlocked ? 'Included' : `${planName(s.minPlan)}+`}</span>
              </div>
              <strong style={{ color: '#fff' }}>{s.name}</strong>
              <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)', flex: 1 }}>{s.description}</p>
              {unlocked ? (
                <Button variant="primary" size="sm" icon={Send} onClick={() => setActive(s)}>
                  Request service
                </Button>
              ) : (
                <Button variant="secondary" size="sm" icon={Lock} onClick={onUpgrade}>
                  Upgrade to unlock
                </Button>
              )}
            </div>
          );
        })}
      </div>

      {active && (
        <form onSubmit={submit} style={{ ...panel, borderColor: 'rgba(167,139,250,0.45)' }}>
          <h3 style={sectionTitle}>
            <ConciergeBell size={19} color="#a78bfa" /> Request: {active.name}
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '0.75rem', marginBottom: '0.75rem' }}>
            <div>
              <label style={label}>Date</label>
              <input type="date" min={todayBD()} value={form.preferredDate} onChange={(e) => setForm({ ...form, preferredDate: e.target.value })} style={input} required />
            </div>
            <div>
              <label style={label}>Time</label>
              <input type="time" value={form.preferredTime} onChange={(e) => setForm({ ...form, preferredTime: e.target.value })} style={input} required />
            </div>
            <div>
              <label style={label}>Guests</label>
              <input type="number" min={1} max={30} value={form.guests} onChange={(e) => setForm({ ...form, guests: e.target.value })} style={input} />
            </div>
          </div>
          <label style={label}>Location / meeting point</label>
          <input
            style={{ ...input, marginBottom: '0.75rem' }}
            placeholder="e.g. Sayeman Beach Resort lobby"
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
            required
          />
          <label style={label}>Notes (optional)</label>
          <input style={{ ...input, marginBottom: '1rem' }} value={form.notes} maxLength={400} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          <div style={{ display: 'flex', gap: '0.6rem' }}>
            <Button type="submit" variant="primary" icon={Send} loading={submitting} disabled={submitting}>
              Confirm request
            </Button>
            <Button variant="ghost" onClick={() => setActive(null)}>
              Close
            </Button>
          </div>
        </form>
      )}

      {isPremium && (
      <div style={panel}>
        <h3 style={sectionTitle}>
          <ConciergeBell size={19} color="#10b981" /> My service requests
        </h3>
        {loading ? (
          <Loader message="Loading requests..." />
        ) : requests.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>You have not requested any premium services yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            {requests.map((r) => (
              <div
                key={r._id}
                style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', padding: '0.75rem 1rem', borderRadius: 12, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}
              >
                <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                  <strong style={{ color: '#fff' }}>{r.serviceName}</strong> · {r.requestRef}
                  <br />
                  {r.preferredDate} at {r.preferredTime} · {r.location} · {r.guests} guest(s)
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={pill(STATUS_COLORS[r.status])}>{r.status}</span>
                  {r.status !== 'cancelled' && (
                    <Button variant="ghost" size="sm" icon={XCircle} onClick={() => cancel(r._id)}>
                      Cancel
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      )}
    </div>
  );
}
