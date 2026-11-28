
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { LifeBuoy, ArrowLeft, Calculator, Bus, Car, Users, MapPin } from 'lucide-react';
import { SERVICES } from '../../config/services';

const service = SERVICES.find((s) => s.id === 'feature4');

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';

export const Feature4Entry = () => {
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [distanceKm, setDistanceKm] = useState('');
  const [passengers, setPassengers] = useState('1');
  const [budget, setBudget] = useState('');
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [imgError, setImgError] = useState(false);

  const handleCalculate = async (e) => {
    e.preventDefault();
    setError('');
    setResults(null);

    if (!origin.trim() || !destination.trim()) {
      setError('Please enter both starting point and destination.');
      return;
    }

    if (Number(distanceKm) <= 0 || Number(passengers) <= 0) {
      setError('Please enter a valid distance and passenger count.');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/feature4/estimate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          origin,
          destination,
          distanceKm: Number(distanceKm),
          passengers: Number(passengers),
          ...(budget !== '' ? { budget: Number(budget) } : {})
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Could not calculate transport cost.');
      }

      setResults(data);
    } catch (err) {
      setError(err.message || 'Server connection failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const cardStyle = {
    background: 'rgba(255,255,255,0.04)',
    border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: '16px',
    padding: '1.5rem'
  };

  const inputStyle = {
    width: '100%',
    boxSizing: 'border-box',
    padding: '0.85rem 1rem',
    marginTop: '0.5rem',
    borderRadius: '10px',
    border: '1px solid rgba(255,255,255,0.15)',
    background: 'rgba(255,255,255,0.06)',
    color: '#fff',
    fontSize: '0.95rem',
    outline: 'none'
  };

  return (
    <div style={{ minHeight: '100%' }}>
      <div style={{ position: 'relative', height: '300px', overflow: 'hidden' }}>
        {!imgError ? (
          <img
            src={service.heroImage}
            alt={service.title}
            onError={() => setImgError(true)}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        ) : (
          <div style={{ width: '100%', height: '100%', background: 'linear-gradient(135deg, #f59e0b, #d97706)' }} />
        )}

        <div style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(to bottom, rgba(8,18,30,0.35), rgba(8,18,30,0.9))'
        }} />

        <Link to="/dashboard" style={{
          position: 'absolute',
          top: '1.5rem',
          left: '1.5rem',
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.5rem',
          padding: '0.6rem 1rem',
          background: 'rgba(0,0,0,0.5)',
          borderRadius: '100px',
          color: '#fff',
          textDecoration: 'none',
          zIndex: 2
        }}>
          <ArrowLeft size={16} /> Back to Dashboard
        </Link>

        <div style={{
          position: 'absolute',
          bottom: '2rem',
          left: '2rem',
          right: '2rem',
          zIndex: 2
        }}>
          <LifeBuoy size={35} color="#f59e0b" />
          <h1 style={{ color: '#fff', fontSize: '2.3rem', margin: '0.7rem 0' }}>
            Transport Cost Estimation
          </h1>
          <p style={{ color: 'rgba(255,255,255,0.75)', margin: 0 }}>
            Compare transport options and estimate your trip expenses.
          </p>
        </div>
      </div>

      <div style={{
        maxWidth: '1000px',
        margin: '0 auto',
        padding: '2.5rem 1.5rem 5rem'
      }}>
        <div style={{ ...cardStyle, marginBottom: '2rem' }}>
          <h2 style={{ color: '#fff', marginTop: 0 }}>
            <Calculator size={22} style={{ verticalAlign: 'middle', marginRight: '8px' }} />
            Calculate Your Transport Cost
          </h2>

          <form onSubmit={handleCalculate}>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '1.2rem'
            }}>
              <label style={{ color: '#ddd', fontWeight: 600 }}>
                <MapPin size={16} style={{ verticalAlign: 'middle' }} /> Starting Point
                <input
                  style={inputStyle}
                  value={origin}
                  onChange={(e) => setOrigin(e.target.value)}
                  placeholder="e.g. Dhaka"
                  required
                />
              </label>

              <label style={{ color: '#ddd', fontWeight: 600 }}>
                <MapPin size={16} style={{ verticalAlign: 'middle' }} /> Destination
                <input
                  style={inputStyle}
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder="e.g. Cox's Bazar"
                  required
                />
              </label>

              <label style={{ color: '#ddd', fontWeight: 600 }}>
                Distance (KM)
                <input
                  style={inputStyle}
                  type="number"
                  min="1"
                  step="any"
                  value={distanceKm}
                  onChange={(e) => setDistanceKm(e.target.value)}
                  placeholder="e.g. 150"
                  required
                />
              </label>

              <label style={{ color: '#ddd', fontWeight: 600 }}>
                <Users size={16} style={{ verticalAlign: 'middle' }} /> Number of Passengers
                <input
                  style={inputStyle}
                  type="number"
                  min="1"
                  step="1"
                  value={passengers}
                  onChange={(e) => setPassengers(e.target.value)}
                  required
                />
              </label>

              <label style={{ color: '#ddd', fontWeight: 600 }}>
                Your Budget (BDT, optional)
                <input
                  style={inputStyle}
                  type="number"
                  min="0"
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  placeholder="e.g. 5000"
                />
              </label>
            </div>

            {error && (
              <p style={{ color: '#ff7777', marginTop: '1rem' }}>{error}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              style={{
                marginTop: '1.5rem',
                padding: '0.9rem 1.6rem',
                border: 'none',
                borderRadius: '10px',
                background: '#f59e0b',
                color: '#111',
                fontWeight: 800,
                fontSize: '1rem',
                cursor: loading ? 'wait' : 'pointer'
              }}
            >
              {loading ? 'Calculating...' : 'Calculate Transport Cost'}
            </button>
          </form>
        </div>

        {results && (
          <div>
            <h2 style={{ color: '#fff' }}>Estimated Transport Options</h2>

            <p style={{ color: 'rgba(255,255,255,0.65)' }}>
              {results.route.origin} to {results.route.destination}
              {' | '}{results.passengers} passengers
              {' | '}{results.route.distanceKm} KM
            </p>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '1rem'
            }}>
              {results.estimates.map((option) => {
                const recommended =
                  option.type === results.recommendation.type;

                return (
                  <div
                    key={option.type}
                    style={{
                      ...cardStyle,
                      border: recommended
                        ? '2px solid #f59e0b'
                        : '1px solid rgba(255,255,255,0.1)'
                    }}
                  >
                    {recommended && (
                      <p style={{ color: '#f59e0b', fontWeight: 800 }}>
                        Recommended Option
                      </p>
                    )}

                    <h3 style={{ color: '#fff' }}>
                      {option.type === 'bus' ? <Bus size={20} /> :
                       option.type === 'car' ? <Car size={20} /> :
                       <LifeBuoy size={20} />}
                      {' '}{option.vehicle}
                    </h3>

                    <h2 style={{ color: '#f59e0b' }}>
                      ৳{option.totalCost.toLocaleString('en-BD')}
                    </h2>

                    <p style={{ color: '#ccc' }}>
                      Per person: ৳{option.costPerPerson.toLocaleString('en-BD')}
                    </p>

                    <p style={{ color: '#ccc' }}>
                      Capacity: {option.capacity} passengers
                    </p>

                    {option.withinBudget !== null && (
                      <p style={{
                        color: option.withinBudget ? '#4ade80' : '#ff7777'
                      }}>
                        {option.withinBudget ? 'Within your budget' : 'Over your budget'}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            <p style={{
              color: '#fbbf24',
              fontSize: '0.85rem',
              marginTop: '1.5rem'
            }}>
              Note: These are sample estimated fares, not live transport prices.
              Actual fares may vary.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Feature4Entry;
