import React, { useEffect, useState } from 'react';
import { api } from '../../services/api.js';
import { Field, Page } from './module34/shared.jsx';
import { cardStyle, buttonStyle, gridStyle, inputStyle, labelStyle } from './module34/styles.js';

const taka = (n) => `৳${Number(n || 0).toLocaleString('en-BD')}`;

export default function Module3() {
  const [plan, setPlan] = useState({ budget: '20000', people: '2', days: '3', preferences: '' });
  const [calc, setCalc] = useState({ title: "Cox's Bazar trip", nights: '2', rooms: '1', transportCost: '0', roomPerNight: '3500', foodPerPersonDay: '1200', activityPerPersonDay: '700' });
  const [tiers, setTiers] = useState(null);
  const [result, setResult] = useState(null);
  const [trips, setTrips] = useState([]);
  const [estimates, setEstimates] = useState([]);
  const [latest, setLatest] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const loadTrips = async () => setTrips((await api.get('/feature4/trips/mine')).trips);

  useEffect(() => {
    Promise.all([
      api.get('/feature4/rates').then((d) => setTiers(d.tiers)),
      // Module 1 saved estimates, read only
      api.get('/feature4/estimates/mine').then((d) => setEstimates(d.estimates || [])),
      loadTrips()
    ]).catch((e) => setError(e.message));
  }, []);

  const onPlan = (e) => setPlan({ ...plan, [e.target.name]: e.target.value });
  const onCalc = (e) => setCalc({ ...calc, [e.target.name]: e.target.value });

  const run = async (action) => {
    setBusy(true);
    setError('');
    try { await action(); } catch (e) { setError(e.message); } finally { setBusy(false); }
  };

  const recommend = (e) => {
    e.preventDefault();
    run(async () => {
      const data = await api.post('/feature4/recommendations', plan);
      setResult(data);
      const t = tiers?.[data.tier];
      if (t) {
        setCalc((c) => ({
          ...c,
          nights: String(Math.max(Number(plan.days) - 1, 0)),
          rooms: String(Math.ceil(Number(plan.people) / 2)),
          roomPerNight: String(t.roomPerNight),
          foodPerPersonDay: String(t.foodPerPersonDay),
          activityPerPersonDay: String(t.activityPerPersonDay)
        }));
      }
    });
  };

  const calculate = (e) => {
    e.preventDefault();
    run(async () => {
      const data = await api.post('/feature4/trips', { ...calc, people: plan.people, days: plan.days, budget: plan.budget });
      setLatest(data.trip);
      await loadTrips();
    });
  };

  const remove = (id) => run(async () => {
    await api.delete(`/feature4/trips/${id}`);
    if (latest?._id === id) setLatest(null);
    await loadTrips();
  });

  const list = (title, items) => (
    <div style={cardStyle}>
      <h3>{title}</h3>
      {items.length === 0 && <p style={{ color: '#aaa' }}>Nothing found.</p>}
      <ul style={{ paddingLeft: '18px' }}>
        {items.map((item) => (
          <li key={item.name || item}>
            <strong>{item.name || item}</strong>
            {item.reason && <div style={{ color: '#bbb', fontSize: '14px' }}>{item.reason}</div>}
          </li>
        ))}
      </ul>
    </div>
  );

  const summary = (trip) => (
    <>
      <p>Transport {taka(trip.breakdown.transport)} | Accommodation {taka(trip.breakdown.accommodation)} | Food {taka(trip.breakdown.food)} | Activities {taka(trip.breakdown.activities)}</p>
      <p style={{ fontSize: '1.3rem', color: '#f59e0b', fontWeight: 800 }}>Total {taka(trip.total)}</p>
      {trip.budget !== null && (
        <p style={{ color: trip.total <= trip.budget ? '#4ade80' : '#ff8b8b' }}>
          {trip.total <= trip.budget ? `Within budget, ${taka(trip.budget - trip.total)} left` : `Over budget by ${taka(trip.total - trip.budget)}`}
        </p>
      )}
    </>
  );

  return (
    <Page current="module3" title="Module 3: Travel Recommendations & Trip Expense" subtitle="Get suggestions for your budget, then calculate the trip cost." error={error}>
      <form style={cardStyle} onSubmit={recommend}>
        <div style={gridStyle}>
          <Field label="Total budget (BDT)" name="budget" type="number" min="1" value={plan.budget} onChange={onPlan} required />
          <Field label="Travellers" name="people" type="number" min="1" max="50" value={plan.people} onChange={onPlan} required />
          <Field label="Days" name="days" type="number" min="1" max="30" value={plan.days} onChange={onPlan} required />
        </div>
        <Field label="Preferences" name="preferences" maxLength="300" placeholder="e.g. seafood, quiet, family, temple" value={plan.preferences} onChange={onPlan} />
        <button style={buttonStyle} disabled={busy}>Get Recommendations</button>
      </form>

      {result && (
        <>
          <p style={{ color: '#bbb' }}>
            {result.source === 'ai' ? 'AI-generated suggestions.' : 'Basic keyword-based suggestions (AI is not configured or unavailable).'}
            {' '}Spending level: {result.tier}. {!result.fitsBudget && 'Your budget is below the sample budget-level cost.'}
          </p>
          <div style={gridStyle}>
            {list('Hotels', result.recommendations.hotels)}
            {list('Restaurants', result.recommendations.restaurants)}
            {list('Food to try', result.recommendations.foods)}
            {list('Activities', result.recommendations.activities)}
          </div>
        </>
      )}

      <form style={cardStyle} onSubmit={calculate}>
        <h2>Trip Expense Calculator</h2>
        <p style={{ color: '#aaa' }}>Default rates are sample values, not real prices. Change them to match your quotes.</p>
        {estimates.length > 0 && (
          <label style={labelStyle}>
            Use a saved transport estimate from Module 1
            <select style={inputStyle} defaultValue="" onChange={(e) => e.target.value && setCalc({ ...calc, transportCost: e.target.value })}>
              <option value="">Choose (optional)</option>
              {estimates.filter((x) => x.recommendation).map((x) => (
                <option key={x._id} value={x.recommendation.totalCost}>
                  {x.origin} to {x.destination}: {x.recommendation.vehicle} {taka(x.recommendation.totalCost)}
                </option>
              ))}
            </select>
          </label>
        )}
        <div style={gridStyle}>
          <Field label="Trip name" name="title" maxLength="120" value={calc.title} onChange={onCalc} required />
          <Field label="Transport total (BDT)" name="transportCost" type="number" min="0" value={calc.transportCost} onChange={onCalc} required />
          <Field label="Rooms" name="rooms" type="number" min="0" value={calc.rooms} onChange={onCalc} required />
          <Field label="Nights" name="nights" type="number" min="0" max="30" value={calc.nights} onChange={onCalc} required />
          <Field label="Room rate per night" name="roomPerNight" type="number" min="0" value={calc.roomPerNight} onChange={onCalc} required />
          <Field label="Food per person per day" name="foodPerPersonDay" type="number" min="0" value={calc.foodPerPersonDay} onChange={onCalc} required />
          <Field label="Activities per person per day" name="activityPerPersonDay" type="number" min="0" value={calc.activityPerPersonDay} onChange={onCalc} required />
        </div>
        <p style={{ color: '#bbb' }}>Uses {plan.people} traveller(s), {plan.days} day(s) and budget {taka(plan.budget)} from above.</p>
        <button style={buttonStyle} disabled={busy}>Calculate & Save</button>
        {latest && summary(latest)}
      </form>

      <h2>Saved Trips</h2>
      {trips.length === 0 && <p style={{ color: '#aaa' }}>No saved trips yet.</p>}
      {trips.map((trip) => (
        <div key={trip._id} style={cardStyle}>
          <h3>{trip.title}</h3>
          {summary(trip)}
          <button style={{ ...buttonStyle, background: '#ef4444', color: '#fff' }} disabled={busy} onClick={() => remove(trip._id)}>Delete</button>
        </div>
      ))}
    </Page>
  );
}
