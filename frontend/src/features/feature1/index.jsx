import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CloudSun, ArrowLeft, CheckCircle, Clock } from 'lucide-react';
import { SERVICES } from '../../config/services';

const service = SERVICES.find((s) => s.id === 'feature1');

export const Feature1Entry = () => {
  const [imgError, setImgError] = useState(false);

  return (
    <div style={{ minHeight: '100%' }}>
      {/* ─── Hero ─── */}
      <div style={{ position: 'relative', height: '380px', overflow: 'hidden' }}>
        {!imgError ? (
          <img
            src={service.heroImage}
            alt={service.title}
            loading="eager"
            onError={() => setImgError(true)}
            style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 55%' }}
          />
        ) : (
          <div style={{ width: '100%', height: '100%', background: 'linear-gradient(135deg, #0284c7, #06b6d4)' }} />
        )}
        {/* Overlay */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(to bottom, rgba(8,18,30,0.4) 0%, rgba(8,18,30,0.85) 100%)',
          }}
        />
        {/* Bottom fade */}
        <div
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            height: '100px',
            background: 'linear-gradient(to bottom, transparent, var(--bg-dark))',
          }}
        />

        {/* Back link */}
        <Link
          to="/dashboard"
          style={{
            position: 'absolute',
            top: '1.5rem',
            left: '1.5rem',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.45rem 1rem',
            background: 'rgba(0,0,0,0.4)',
            backdropFilter: 'blur(8px)',
            border: '1px solid rgba(255,255,255,0.15)',
            borderRadius: '100px',
            color: 'rgba(255,255,255,0.85)',
            textDecoration: 'none',
            fontSize: '0.82rem',
            fontWeight: '600',
            zIndex: 10,
            transition: 'background 0.2s',
          }}
        >
          <ArrowLeft size={14} />
          Back to Dashboard
        </Link>

        {/* Hero content */}
        <div
          style={{
            position: 'absolute',
            bottom: '2.5rem',
            left: '0',
            right: '0',
            padding: '0 2rem',
            zIndex: 2,
            maxWidth: '1280px',
            margin: '0 auto',
          }}
        >
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '56px',
              height: '56px',
              borderRadius: '16px',
              background: service.accentColor,
              boxShadow: `0 8px 24px ${service.accentColor}70`,
              marginBottom: '1rem',
            }}
          >
            <CloudSun size={28} color="#fff" />
          </div>
          <h1
            style={{
              margin: '0 0 0.5rem',
              fontSize: 'clamp(1.8rem, 4vw, 2.8rem)',
              fontWeight: '800',
              color: '#fff',
              fontFamily: 'var(--font-heading)',
            }}
          >
            {service.title}
          </h1>
          <p style={{ margin: 0, fontSize: '1rem', color: 'rgba(255,255,255,0.65)', maxWidth: '500px' }}>
            {service.tagline}
          </p>
        </div>
      </div>

      {/* ─── Content ─── */}
      <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '2.5rem 2rem 5rem' }}>
        {/* Coming Soon Banner */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
            padding: '1.25rem 1.75rem',
            background: `linear-gradient(135deg, ${service.accentColor}18, ${service.accentColor}08)`,
            border: `1px solid ${service.accentColor}40`,
            borderRadius: '16px',
            marginBottom: '2.5rem',
          }}
        >
          <Clock size={22} color={service.accentColor} style={{ flexShrink: 0 }} />
          <div>
            <p style={{ margin: 0, fontWeight: '700', color: '#fff', fontSize: '1rem' }}>Coming Soon</p>
            <p style={{ margin: '2px 0 0', color: 'rgba(255,255,255,0.5)', fontSize: '0.85rem' }}>
              Our team is actively building this feature. Stay tuned for the launch!
            </p>
          </div>
          <span
            style={{
              marginLeft: 'auto',
              padding: '0.3rem 0.9rem',
              background: service.accentColor,
              borderRadius: '100px',
              fontSize: '0.75rem',
              fontWeight: '800',
              color: '#fff',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              flexShrink: 0,
            }}
          >
            In Development
          </span>
        </div>

        {/* Description + Highlights */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '2rem',
            alignItems: 'start',
          }}
        >
          <div>
            <h2 style={{ margin: '0 0 1rem', fontSize: '1.4rem', fontWeight: '700', color: '#fff', fontFamily: 'var(--font-heading)' }}>
              About This Service
            </h2>
            <p style={{ margin: 0, fontSize: '0.97rem', color: 'rgba(255,255,255,0.6)', lineHeight: 1.75 }}>
              {service.description}
            </p>
          </div>
          <div
            style={{
              background: 'rgba(255,255,255,0.03)',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: '16px',
              padding: '1.5rem',
            }}
          >
            <h3 style={{ margin: '0 0 1.1rem', fontSize: '0.95rem', fontWeight: '700', color: 'rgba(255,255,255,0.7)', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
              What to Expect
            </h3>
            <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {service.highlights.map((h) => (
                <li key={h} style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <CheckCircle size={16} color={service.accentColor} style={{ flexShrink: 0 }} />
                  <span style={{ fontSize: '0.9rem', color: 'rgba(255,255,255,0.65)', fontWeight: '500' }}>{h}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Back CTA */}
        <div style={{ marginTop: '3rem', display: 'flex', justifyContent: 'center' }}>
          <Link
            to="/dashboard"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.75rem 1.75rem',
              background: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.12)',
              borderRadius: '12px',
              color: 'rgba(255,255,255,0.75)',
              textDecoration: 'none',
              fontWeight: '600',
              fontSize: '0.9rem',
              transition: 'all 0.2s',
            }}
          >
            <ArrowLeft size={16} />
            Back to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Feature1Entry;
