import React, { useCallback, useEffect, useState } from 'react';
import { Sparkles, CloudSun, Wind, Droplets, Sun, MapPin, Save, Wand2, Lightbulb, Car, Clock, Crown, Lock } from 'lucide-react';
import Alert from '../../../components/ui/Alert';
import Button from '../../../components/ui/Button';
import Loader from '../../../components/ui/Loader';
import { fetchRecommendations, updateMembershipPreferences } from '../services/premiumApi';
import { input, label, panel, pill, sectionTitle, tabButton } from './f3ui';

const INTERESTS = [
  ['beaches', 'Beaches'],
  ['food', 'Food & Seafood'],
  ['adventure', 'Adventure'],
  ['relaxation', 'Relaxation'],
  ['culture', 'Culture'],
  ['family', 'Family fun'],
  ['photography', 'Photography'],
];

const VEHICLE_NAMES = {
  cng: 'CNG Auto-Rickshaw',
  motorbike: 'Motorbike Ride',
  sedan: 'Private Car (Sedan)',
  suv: 'SUV / Microbus',
  chander_gari: 'Chander Gari (Open Jeep)',
};

function UpgradeBanner({ text, onUpgrade }) {
  return (
    <div
      style={{
        ...panel,
        borderColor: 'rgba(251,191,36,0.45)',
        background: 'rgba(251,191,36,0.07)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: '1rem',
        flexWrap: 'wrap',
      }}
    >
      <span style={{ color: '#fcd34d', fontSize: '0.9rem', flex: 1, minWidth: 240 }}>
        <Crown size={15} style={{ verticalAlign: 'middle' }} /> {text}
      </span>
      {onUpgrade && (
        <Button variant="primary" size="sm" icon={Crown} onClick={onUpgrade}>
          Upgrade
        </Button>
      )}
    </div>
  );
}

export default function PremiumRecommendations({ isPremium = true, membership, onMembershipUpdate, onBookRide, onUpgrade }) {
  const prefs = membership?.preferences || {};
  const [interests, setInterests] = useState(prefs.interests?.length ? prefs.interests : ['beaches', 'food']);
  const [budget, setBudget] = useState(prefs.budget || 'moderate');
  const [travelStyle, setTravelStyle] = useState(prefs.travelStyle || 'couple');
  const [data, setData] = useState(null);
  const [preview, setPreview] = useState(!isPremium);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const generate = useCallback(async (opts) => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchRecommendations(opts);
      setData(res?.data || null);
      setPreview(Boolean(res?.preview));
    } catch (err) {
      setError(err.message || 'Could not generate recommendations.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    generate({ interests, budget, travelStyle });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggle = (id) => setInterests((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));

  const savePrefs = async () => {
    setSaving(true);
    try {
      const res = await updateMembershipPreferences({ interests, budget, travelStyle });
      onMembershipUpdate?.(res?.data);
      setNotice('Preferences saved — future recommendations will use them.');
      setTimeout(() => setNotice(''), 3000);
    } catch (err) {
      setError(err.message || 'Could not save preferences.');
    } finally {
      setSaving(false);
    }
  };

  const w = data?.weather;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <Alert type="danger" message={error} onClose={() => setError('')} />
      <Alert type="success" message={notice} onClose={() => setNotice('')} />

      {preview && (
        <UpgradeBanner
          text="Free preview: you can see live weather and your top 2 picks. Premium unlocks the full ranked list, your AI day plan, smart tips and saved preferences."
          onUpgrade={onUpgrade}
        />
      )}

      <div style={panel}>
        <h3 style={sectionTitle}>
          <Wand2 size={19} color="#a78bfa" /> Personalize your recommendations
        </h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '0.9rem' }}>
          {INTERESTS.map(([id, text]) => (
            <button key={id} type="button" onClick={() => toggle(id)} style={tabButton(interests.includes(id), '#a78bfa')}>
              {text}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'flex-end' }}>
          <div style={{ minWidth: 150 }}>
            <label style={label}>Budget</label>
            <select value={budget} onChange={(e) => setBudget(e.target.value)} style={input}>
              <option value="budget">Budget</option>
              <option value="moderate">Moderate</option>
              <option value="luxury">Luxury</option>
            </select>
          </div>
          <div style={{ minWidth: 150 }}>
            <label style={label}>Travelling as</label>
            <select value={travelStyle} onChange={(e) => setTravelStyle(e.target.value)} style={input}>
              <option value="solo">Solo</option>
              <option value="couple">Couple</option>
              <option value="family">Family</option>
              <option value="group">Group</option>
            </select>
          </div>
          <Button variant="primary" icon={Sparkles} onClick={() => generate({ interests, budget, travelStyle })} loading={loading} disabled={loading}>
            Generate
          </Button>
          {isPremium && (
            <Button variant="secondary" icon={Save} onClick={savePrefs} loading={saving} disabled={saving}>
              Save as my preferences
            </Button>
          )}
        </div>
      </div>

      {loading ? (
        <Loader message="Analysing your trips, preferences and live coastal weather..." />
      ) : data ? (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
            <div style={panel}>
              <h3 style={sectionTitle}>
                <CloudSun size={19} color="#38bdf8" /> Cox&apos;s Bazar right now
              </h3>
              {w ? (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem', color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
                  <span>
                    <Sun size={14} style={{ verticalAlign: 'middle' }} /> {Math.round(w.temperatureC)}°C · {w.condition}
                  </span>
                  <span>
                    <Wind size={14} style={{ verticalAlign: 'middle' }} /> {Math.round(w.windKmh)} km/h wind
                  </span>
                  <span>
                    <Droplets size={14} style={{ verticalAlign: 'middle' }} /> {w.rainChancePct ?? '–'}% rain chance
                  </span>
                  <span>UV index {w.uvIndex ?? '–'}</span>
                  <span style={{ gridColumn: '1 / -1', fontSize: '0.74rem', color: 'var(--text-dim)' }}>Source: {w.source}</span>
                </div>
              ) : (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.86rem' }}>Live weather is unavailable — recommendations use your profile and history only.</p>
              )}
            </div>
            <div style={panel}>
              <h3 style={sectionTitle}>
                <Lightbulb size={19} color="#fbbf24" /> Smart tips for you
              </h3>
              <ul style={{ margin: 0, paddingLeft: '1.1rem', color: 'var(--text-secondary)', fontSize: '0.86rem', lineHeight: 1.6 }}>
                {data.tips.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
              <p style={{ margin: '0.6rem 0 0', fontSize: '0.74rem', color: 'var(--text-dim)' }}>
                Based on {data.historySignals.tripsAnalysed} of your past trips
                {data.historySignals.lastDestination ? ` · last trip: ${data.historySignals.lastDestination}` : ''}.
              </p>
            </div>
          </div>

          {data.lockedDayPlan && (
            <div style={{ ...panel, textAlign: 'center' }}>
              <h3 style={{ ...sectionTitle, justifyContent: 'center' }}>
                <Clock size={19} color="#10b981" /> Your AI day plan <Lock size={15} color="#fbbf24" />
              </h3>
              <p style={{ color: 'var(--text-muted)', margin: '0 0 0.9rem', fontSize: '0.88rem' }}>
                A morning-to-sunset plan built from your interests and today&apos;s weather is included with every Premium plan.
              </p>
              <Button variant="primary" size="sm" icon={Crown} onClick={onUpgrade}>
                Unlock day plan
              </Button>
            </div>
          )}

          {data.dayPlan.length > 0 && (
            <div style={panel}>
              <h3 style={sectionTitle}>
                <Clock size={19} color="#10b981" /> Your AI day plan
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.75rem' }}>
                {data.dayPlan.map((step) => (
                  <div key={step.slot} style={{ padding: '0.9rem', borderRadius: '14px', background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.25)' }}>
                    <div style={{ fontSize: '0.74rem', color: '#34d399', fontWeight: 700, textTransform: 'uppercase' }}>{step.slot}</div>
                    <div style={{ color: '#fff', fontWeight: 700, margin: '0.25rem 0' }}>{step.place.name}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{step.place.category}</div>
                  </div>
                ))}
              </div>
              <p style={{ margin: '0.8rem 0 0', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                <Car size={14} style={{ verticalAlign: 'middle' }} /> Suggested ride for your group: <strong>{VEHICLE_NAMES[data.suggestedVehicleType] || data.suggestedVehicleType}</strong>
              </p>
            </div>
          )}

          <div>
            <h3 style={sectionTitle}>
              <Sparkles size={19} color="#a78bfa" /> Top picks for you
            </h3>
            {data.topPicks.length === 0 ? (
              <p style={{ color: 'var(--text-muted)' }}>No places found in the shared location catalogue yet.</p>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '1rem' }}>
                {data.topPicks.map((p) => (
                  <div key={p.id} style={{ ...panel, padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                    {p.coverImage && <img src={p.coverImage} alt={p.name} loading="lazy" style={{ width: '100%', height: 140, objectFit: 'cover' }} onError={(e) => (e.currentTarget.style.display = 'none')} />}
                    <div style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
                        <strong style={{ color: '#fff' }}>{p.name}</strong>
                        <span style={pill('#a78bfa')}>{p.matchScore}% match</span>
                      </div>
                      <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                        <MapPin size={11} style={{ verticalAlign: 'middle' }} /> {p.category}
                      </span>
                      <div style={{ height: 6, borderRadius: 999, background: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
                        <div style={{ width: `${p.matchScore}%`, height: '100%', background: 'linear-gradient(90deg,#a78bfa,#38bdf8)' }} />
                      </div>
                      <ul style={{ margin: 0, paddingLeft: '1rem', fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.5, flex: 1 }}>
                        {p.reasons.map((r) => (
                          <li key={r}>{r}</li>
                        ))}
                      </ul>
                      {onBookRide && Number.isFinite(p.latitude) && (
                        <Button variant="outline" size="sm" icon={Car} onClick={() => onBookRide(p)}>
                          Book a ride here
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
                {Array.from({ length: data.lockedPicks || 0 }).slice(0, 6).map((_, i) => (
                  <button
                    key={`locked-${i}`}
                    type="button"
                    onClick={onUpgrade}
                    style={{ ...panel, minHeight: 200, display: 'grid', placeItems: 'center', cursor: 'pointer', color: 'var(--text-muted)', borderStyle: 'dashed' }}
                  >
                    <span>
                      <Lock size={22} color="#fbbf24" />
                      <br />
                      Premium pick #{i + 3}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </>
      ) : null}
    </div>
  );
}
