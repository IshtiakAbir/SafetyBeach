import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Waves, Heart, CloudSun, Compass, Map, LifeBuoy, ArrowRight, ChevronRight } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { SERVICES } from '../config/services';
import { fetchFavourites } from '../features/feature1/favourites/services/favouritesApi';

const iconMap = { Heart, CloudSun, Compass, Map, LifeBuoy, Waves };

const ServiceCard = ({ service }) => {
  const [hovered, setHovered] = useState(false);
  const Icon = iconMap[service.icon];

  return (
    <Link
      to={service.route}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: 'flex',
        flexDirection: 'column',
        borderRadius: '20px',
        overflow: 'hidden',
        textDecoration: 'none',
        background: 'rgba(255,255,255,0.03)',
        border: `1px solid ${hovered ? service.accentColor + '50' : 'rgba(255,255,255,0.08)'}`,
        boxShadow: hovered ? `0 20px 60px rgba(0,0,0,0.5), 0 0 0 1px ${service.accentColor}30` : '0 4px 20px rgba(0,0,0,0.3)',
        transform: hovered ? 'translateY(-6px)' : 'translateY(0)',
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
      }}
    >
      {/* Card Image */}
      <div style={{ position: 'relative', height: '200px', overflow: 'hidden' }}>
        <img
          src={service.image}
          alt={service.title}
          loading="lazy"
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transform: hovered ? 'scale(1.08)' : 'scale(1)',
            transition: 'transform 0.5s ease',
          }}
        />
        {/* Gradient overlay */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: `linear-gradient(to bottom, transparent 30%, rgba(8,18,30,0.85) 100%)`,
          }}
        />
        {/* Icon badge */}
        <div
          style={{
            position: 'absolute',
            top: '1rem',
            left: '1rem',
            width: '44px',
            height: '44px',
            borderRadius: '12px',
            background: service.accentColor,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: `0 4px 16px ${service.accentColor}60`,
          }}
        >
          {Icon && <Icon size={22} color="#fff" />}
        </div>
      </div>

      {/* Card Body */}
      <div style={{ padding: '1.25rem 1.4rem 1.5rem', flex: 1, display: 'flex', flexDirection: 'column' }}>
        <h3
          style={{
            margin: '0 0 0.5rem',
            fontSize: '1.08rem',
            fontWeight: '700',
            color: '#fff',
            fontFamily: 'var(--font-heading)',
          }}
        >
          {service.title}
        </h3>
        <p
          style={{
            margin: '0 0 1.25rem',
            fontSize: '0.88rem',
            color: 'rgba(255,255,255,0.55)',
            lineHeight: 1.65,
            flex: 1,
          }}
        >
          {service.description}
        </p>
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            fontSize: '0.88rem',
            fontWeight: '700',
            color: service.accentColor,
            transition: 'gap 0.2s',
          }}
        >
          {service.cta}
          <ArrowRight size={15} style={{ transform: hovered ? 'translateX(4px)' : 'translateX(0)', transition: 'transform 0.2s' }} />
        </div>
      </div>
    </Link>
  );
};

export const DashboardOverview = () => {
  const { user } = useAuth();
  const firstName = user?.name?.split(' ')[0] || 'Explorer';
  const [savedCount, setSavedCount] = useState(null);

  useEffect(() => {
    fetchFavourites()
      .then((res) => setSavedCount(res?.total ?? (Array.isArray(res?.data) ? res.data.length : 0)))
      .catch(() => setSavedCount(0));
  }, []);

  return (
    <div style={{ minHeight: '100%' }}>
      {/* ─── Hero / Welcome Section ─── */}
      <div
        style={{
          position: 'relative',
          minHeight: '420px',
          display: 'flex',
          alignItems: 'center',
          overflow: 'hidden',
        }}
      >
        {/* Background Image */}
        <img
          src="https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1400&q=80"
          alt="Tropical beach"
          loading="eager"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: 'center 40%',
          }}
        />
        {/* Dark gradient overlay */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'linear-gradient(to right, rgba(8,18,30,0.92) 0%, rgba(8,18,30,0.75) 60%, rgba(8,18,30,0.4) 100%)',
          }}
        />
        {/* Bottom fade */}
        <div
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            height: '120px',
            background: 'linear-gradient(to bottom, transparent, var(--bg-dark))',
          }}
        />

        {/* Hero Content */}
        <div
          style={{
            position: 'relative',
            zIndex: 2,
            maxWidth: '1280px',
            margin: '0 auto',
            padding: '4rem 2rem',
            width: '100%',
          }}
        >
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              background: 'rgba(2,132,199,0.25)',
              border: '1px solid rgba(56,189,248,0.4)',
              borderRadius: '100px',
              padding: '0.3rem 0.9rem',
              marginBottom: '1.25rem',
              fontSize: '0.8rem',
              fontWeight: '700',
              color: '#38bdf8',
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
            }}
          >
            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#38bdf8', display: 'inline-block', animation: 'pulse 2s infinite' }} />
            Your Beach Dashboard
          </div>
          <h1
            style={{
              margin: '0 0 0.75rem',
              fontSize: 'clamp(2rem, 5vw, 3.2rem)',
              fontWeight: '800',
              fontFamily: 'var(--font-heading)',
              lineHeight: 1.15,
              color: '#fff',
              maxWidth: '600px',
            }}
          >
            Welcome back,{' '}
            <span
              style={{
                background: 'linear-gradient(to right, #38bdf8, #06b6d4)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              {firstName}
            </span>
            !
          </h1>
          <p
            style={{
              margin: '0 0 2rem',
              fontSize: '1.1rem',
              color: 'rgba(255,255,255,0.65)',
              maxWidth: '500px',
              lineHeight: 1.6,
            }}
          >
            Explore beaches, check safety conditions, plan your perfect getaway, and get real-time travel assistance — all in one place.
          </p>

          {/* Quick Stats */}
          <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
            {[
              { value: '21+', label: 'Locations' },
              { value: savedCount !== null ? String(savedCount) : '–', label: 'Saved Places', to: '/dashboard/feature1/favourites' },
              { value: '24/7', label: 'Assistance' },
            ].map((stat) => {
              const content = (
                <div style={{ textAlign: 'center' }}>
                  <div
                    style={{
                      fontSize: '1.6rem',
                      fontWeight: '800',
                      color: '#38bdf8',
                      fontFamily: 'var(--font-heading)',
                      lineHeight: 1,
                    }}
                  >
                    {stat.value}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.5)', marginTop: '0.2rem', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                    {stat.label}
                  </div>
                </div>
              );
              return stat.to ? (
                <Link key={stat.label} to={stat.to} style={{ textDecoration: 'none' }}>
                  {content}
                </Link>
              ) : (
                <div key={stat.label}>{content}</div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ─── Services Section ─── */}
      <div
        style={{
          maxWidth: '1280px',
          margin: '0 auto',
          padding: '3rem 2rem 5rem',
        }}
      >
        {/* Section Header */}
        <div style={{ marginBottom: '2.5rem', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <p
              style={{
                margin: '0 0 0.4rem',
                fontSize: '0.78rem',
                fontWeight: '700',
                color: '#38bdf8',
                textTransform: 'uppercase',
                letterSpacing: '0.1em',
              }}
            >
              What We Offer
            </p>
            <h2
              style={{
                margin: 0,
                fontSize: 'clamp(1.5rem, 3vw, 2.2rem)',
                fontWeight: '800',
                fontFamily: 'var(--font-heading)',
                color: '#fff',
              }}
            >
              Explore Our Services
            </h2>
          </div>
          <p style={{ margin: 0, fontSize: '0.9rem', color: 'rgba(255,255,255,0.45)', maxWidth: '340px', textAlign: 'right', lineHeight: 1.6 }}>
            Everything you need for a safe and memorable beach experience.
          </p>
        </div>

        {/* 2×2 Service Cards Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
            gap: '1.5rem',
          }}
          className="services-grid"
        >
          {SERVICES.map((service) => (
            <ServiceCard key={service.id} service={service} />
          ))}
        </div>
      </div>

      {/* ─── Footer ─── */}
      <footer
        style={{
          borderTop: '1px solid rgba(255,255,255,0.06)',
          padding: '2rem',
          textAlign: 'center',
        }}
      >
        <p style={{ margin: 0, fontSize: '0.82rem', color: 'rgba(255,255,255,0.3)' }}>
          © 2025 SafetyBeach. Keeping your beach experience safe and unforgettable.
        </p>
      </footer>

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }
        @media (min-width: 768px) {
          .services-grid {
            grid-template-columns: repeat(2, 1fr) !important;
          }
        }
        @media (max-width: 480px) {
          .services-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
};

export default DashboardOverview;

