import React from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Waves,
  Compass,
  LifeBuoy,
  ArrowRight,
  Sparkles,
  Users,
  CheckCircle,
  FileCode2,
  Lock
} from 'lucide-react';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';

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
            CSE471 Collaborative MERN Web Application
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
              maxWidth: '720px',
              margin: '0 auto 2.5rem auto',
              lineHeight: 1.6
            }}
          >
            SafetyBeach empowers travelers, surfers, and tourists with coastal safety awareness,
            real-time surf alerts, and trip planning. Built with a shared, scalable MERN foundation
            designed for seamless 4-member team collaboration.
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
                Member Sign In
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Architecture Highlights Section */}
      <section style={{ padding: '3.5rem 0', background: 'rgba(16, 29, 46, 0.5)' }}>
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
            <h2 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>
              Universal MERN Architecture
            </h2>
            <p style={{ color: 'var(--text-muted)', maxWidth: '600px', margin: '0 auto' }}>
              One unified backend, one centralized database, and four independent development branches.
            </p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '1.5rem'
            }}
          >
            <Card
              title="Centralized Security"
              icon={Lock}
              subtitle="JWT with HttpOnly Cookies"
              badge="Common Core"
              badgeType="success"
            >
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: 1.6 }}>
                Secure bcrypt password hashing, input normalization, and automated cookie session
                management protecting both dashboard and API routes.
              </p>
            </Card>

            <Card
              title="Shared MongoDB Atlas"
              icon={Waves}
              subtitle="cse471_db on Cluster0"
              badge="Database"
              badgeType="info"
            >
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: 1.6 }}>
                Centralized Mongoose connection connecting all 4 team members to a common database
                using individual Atlas credentials.
              </p>
            </Card>

            <Card
              title="Isolated Feature Modules"
              icon={FileCode2}
              subtitle="Zero Merge Conflict Design"
              badge="4 Modules"
              badgeType="warning"
            >
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: 1.6 }}>
                Each member develops inside their dedicated folder (feature1 to feature4) with
                pre-wired routing and backend endpoints.
              </p>
            </Card>

            <Card
              title="Collaborative Git Workflow"
              icon={Users}
              subtitle="Pull Request Based Integration"
              badge="GitHub Ready"
              badgeType="info"
            >
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: 1.6 }}>
                Structured Git branch system (feature/member-1 to 4) enabling faculty to assess
                individual contributions through distinct commits and PRs.
              </p>
            </Card>
          </div>
        </div>
      </section>

      {/* Planned Feature Modules Preview */}
      <section style={{ padding: '4rem 0' }}>
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
            <span className="badge badge-info" style={{ marginBottom: '0.75rem' }}>
              Roadmap Preview
            </span>
            <h2 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>
              Assigned Team Feature Modules
            </h2>
            <p style={{ color: 'var(--text-muted)', maxWidth: '650px', margin: '0 auto' }}>
              Four independent workspaces ready for team members to plug in their assigned CSE471 functionalities.
            </p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: '1.25rem'
            }}
          >
            <div
              style={{
                background: 'var(--surface-card)',
                border: '1px solid var(--glass-border)',
                borderRadius: 'var(--radius-lg)',
                padding: '1.5rem',
                borderTop: '4px solid #0284c7'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                <span style={{ fontWeight: '700', color: 'var(--primary-glow)' }}>Module 01</span>
                <span className="badge badge-info">Member 1</span>
              </div>
              <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>Team Leader Workspace</h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0 }}>
                Branch: <code>feature/member-1</code><br />
                Route: <code>/dashboard/feature1</code><br />
                API: <code>/api/feature1</code>
              </p>
            </div>

            <div
              style={{
                background: 'var(--surface-card)',
                border: '1px solid var(--glass-border)',
                borderRadius: 'var(--radius-lg)',
                padding: '1.5rem',
                borderTop: '4px solid #06b6d4'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                <span style={{ fontWeight: '700', color: '#06b6d4' }}>Module 02</span>
                <span className="badge badge-info">Member 2</span>
              </div>
              <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>Member 2 Workspace</h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0 }}>
                Branch: <code>feature/member-2</code><br />
                Route: <code>/dashboard/feature2</code><br />
                API: <code>/api/feature2</code>
              </p>
            </div>

            <div
              style={{
                background: 'var(--surface-card)',
                border: '1px solid var(--glass-border)',
                borderRadius: 'var(--radius-lg)',
                padding: '1.5rem',
                borderTop: '4px solid #10b981'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                <span style={{ fontWeight: '700', color: '#34d399' }}>Module 03</span>
                <span className="badge badge-info">Member 3</span>
              </div>
              <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>Member 3 Workspace</h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0 }}>
                Branch: <code>feature/member-3</code><br />
                Route: <code>/dashboard/feature3</code><br />
                API: <code>/api/feature3</code>
              </p>
            </div>

            <div
              style={{
                background: 'var(--surface-card)',
                border: '1px solid var(--glass-border)',
                borderRadius: 'var(--radius-lg)',
                padding: '1.5rem',
                borderTop: '4px solid #f59e0b'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                <span style={{ fontWeight: '700', color: '#fbbf24' }}>Module 04</span>
                <span className="badge badge-info">Member 4</span>
              </div>
              <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>Member 4 Workspace</h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0 }}>
                Branch: <code>feature/member-4</code><br />
                Route: <code>/dashboard/feature4</code><br />
                API: <code>/api/feature4</code>
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default LandingPage;
