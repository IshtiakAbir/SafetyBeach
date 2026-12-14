import React from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Waves,
  Compass,
  LifeBuoy,
  ArrowRight,
  Sparkles,
  Heart,
  Map
} from 'lucide-react';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import { SERVICES } from '../config/services';

const iconMap = { Heart, Compass, Map, LifeBuoy };

export const LandingPage = () => {
  return (
    <div className="landing-page animate-fade-in">
      {/* Hero Section */}
      <section
        style={{
          position: 'relative',
          padding: '5rem 0 4rem 0',
          overflow: 'hidden',
          textAlign: 'center'
        }}
      >
        <div className="container">
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.4rem 1rem',
              borderRadius: 'var(--radius-full)',
              background: 'rgba(6, 182, 212, 0.1)',
              border: '1px solid rgba(6, 182, 212, 0.3)',
              color: 'var(--primary-glow)',
              fontSize: '0.85rem',
              fontWeight: '600',
              marginBottom: '1.5rem'
            }}
          >
            <Sparkles size={16} />
            Your Coastal Travel & Beach Safety Companion
          </div>

          <h1
            style={{
              fontSize: 'clamp(2.4rem, 5vw, 4rem)',
              lineHeight: 1.15,
              fontWeight: 800,
              maxWidth: '900px',
              margin: '0 auto 1.5rem auto',
              letterSpacing: '-0.03em'
            }}
          >
            Intelligent Beach Safety & Travel Assistance for{' '}
            <span
              style={{
                background: 'linear-gradient(135deg, #38bdf8 0%, #06b6d4 50%, #34d399 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent'
              }}
            >
              Every Coastal Explorer
            </span>
          </h1>

          <p
            style={{
              fontSize: 'clamp(1rem, 2vw, 1.25rem)',
              color: 'var(--text-secondary)',
              maxWidth: '700px',
              margin: '0 auto 2.5rem auto',
              lineHeight: 1.6
            }}
          >
            Discover breathtaking beaches, top-rated hotels, local restaurants, and must-visit attractions.
            Save your favourite places, plan unforgettable trips, and travel with confidence.
          </p>

          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              gap: '1rem',
              flexWrap: 'wrap'
            }}
          >
            <Link to="/register">
              <Button size="lg" icon={ArrowRight}>
                Get Started Now
              </Button>
            </Link>
            <Link to="/login">
              <Button size="lg" variant="secondary">
                Sign In
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Why Travelers Love SafetyBeach */}
      <section style={{ padding: '3.5rem 0', background: 'rgba(16, 29, 46, 0.5)' }}>
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
            <h2 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>
              Everything You Need by the Shore
            </h2>
            <p style={{ color: 'var(--text-muted)', maxWidth: '600px', margin: '0 auto' }}>
              Designed for tourists, families, and surfers looking for safer and smarter coastal adventures.
            </p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: '1.5rem'
            }}
          >
            <Card
              title="Curated Coastal Places"
              icon={Compass}
              subtitle="Beaches, Stays & Dining"
            >
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: 1.6 }}>
                Browse verified beaches, hotels, restaurants, and tourist attractions with visitor tips,
                highlights, and seasonal guidance.
              </p>
            </Card>

            <Card
              title="Save Your Favourites"
              icon={Heart}
              subtitle="Personal Travel Collection"
            >
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: 1.6 }}>
                Bookmark the spots you love in one click and organize your personal shortlist for quick
                access anytime.
              </p>
            </Card>

            <Card
              title="Coastal Safety First"
              icon={ShieldCheck}
              subtitle="Know Before You Go"
            >
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: 1.6 }}>
                Stay informed about beach conditions, best visiting seasons, and local safety guidance
                before heading out.
              </p>
            </Card>

            <Card
              title="24/7 Travel Support"
              icon={LifeBuoy}
              subtitle="Help Always Within Reach"
            >
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: 1.6 }}>
                Access essential local travel guides, emergency contacts, and smart trip planning tools
                throughout your journey.
              </p>
            </Card>
          </div>
        </div>
      </section>

      {/* Explore Our Services */}
      <section style={{ padding: '4rem 0' }}>
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
            <span className="badge badge-info" style={{ marginBottom: '0.75rem' }}>
              Platform Features
            </span>
            <h2 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>
              Explore Our Services
            </h2>
            <p style={{ color: 'var(--text-muted)', maxWidth: '650px', margin: '0 auto' }}>
              Sign in to unlock personalized beach discovery, saved collections, trip planning, and travel assistance.
            </p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: '1.25rem'
            }}
          >
            {SERVICES.map((svc) => {
              const Icon = iconMap[svc.icon] || Waves;
              return (
                <div
                  key={svc.id}
                  style={{
                    background: 'var(--surface-card)',
                    border: '1px solid var(--glass-border)',
                    borderRadius: 'var(--radius-lg)',
                    padding: '1.5rem',
                    borderTop: `4px solid ${svc.accentColor}`
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
                    <div
                      style={{
                        width: '36px',
                        height: '36px',
                        borderRadius: '10px',
                        background: `${svc.accentColor}22`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: svc.accentColor
                      }}
                    >
                      <Icon size={18} />
                    </div>
                    <h3 style={{ fontSize: '1.08rem', margin: 0 }}>{svc.title}</h3>
                  </div>
                  <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.6 }}>
                    {svc.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};

export default LandingPage;
