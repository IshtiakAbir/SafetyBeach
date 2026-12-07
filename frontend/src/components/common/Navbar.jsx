import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Waves, Shield, Menu, X, LogIn, UserPlus, LayoutDashboard, LogOut } from 'lucide-react';
import { useAuth } from '../../auth/AuthContext';
import Button from '../ui/Button';

export const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  // Dashboard routes have their own navigation header.
  if (/^\/dashboard(?:\/|$)/i.test(location.pathname)) {
    return null;
  }

  return (
    <header
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 100,
        background: 'rgba(10, 20, 32, 0.85)',
        backdropFilter: 'blur(16px)',
        borderBottom: '1px solid var(--glass-border)'
      }}
    >
      <div
        className="container"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          height: '72px'
        }}
      >
        {/* Brand Logo */}
        <Link
          to="/"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            textDecoration: 'none'
          }}
        >
          <div
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #0284c7 0%, #06b6d4 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              boxShadow: '0 4px 14px rgba(6, 182, 212, 0.4)'
            }}
          >
            <Waves size={24} />
          </div>
          <div>
            <span
              style={{
                fontFamily: 'var(--font-heading)',
                fontSize: '1.35rem',
                fontWeight: '800',
                letterSpacing: '-0.02em',
                background: 'linear-gradient(to right, #ffffff, #38bdf8)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                display: 'block',
                lineHeight: 1.2
              }}
            >
              SafetyBeach
            </span>
            <p style={{ margin: 0, fontSize: '0.72rem', color: 'var(--text-muted)' }}>
              Beach Safety & Travel Assistance
            </p>
          </div>
        </Link>

        {/* Desktop Navigation Links */}
        <nav
          style={{
            display: 'none',
            alignItems: 'center',
            gap: '1.5rem',
            '@media (min-width: 768px)': { display: 'flex' }
          }}
          className="desktop-nav"
        >
          <Link
            to="/"
            style={{
              fontSize: '0.92rem',
              fontWeight: '600',
              color: location.pathname === '/' ? 'var(--primary-glow)' : 'var(--text-secondary)'
            }}
          >
            Home
          </Link>

          {isAuthenticated ? (
            <>
              <Link
                to="/dashboard"
                style={{
                  fontSize: '0.92rem',
                  fontWeight: '600',
                  color: location.pathname.startsWith('/dashboard') ? 'var(--primary-glow)' : 'var(--text-secondary)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem'
                }}
              >
                <LayoutDashboard size={16} />
                Dashboard
              </Link>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginLeft: '0.5rem' }}>
                <span
                  style={{
                    fontSize: '0.85rem',
                    color: 'var(--text-muted)',
                    background: 'rgba(255, 255, 255, 0.05)',
                    padding: '0.35rem 0.8rem',
                    borderRadius: 'var(--radius-full)',
                    border: '1px solid var(--glass-border)'
                  }}
                >
                  👤 {user?.name || 'User'}
                </span>
                <Button variant="secondary" size="sm" onClick={handleLogout} icon={LogOut}>
                  Sign Out
                </Button>
              </div>
            </>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <Link to="/login">
                <Button variant="ghost" size="sm" icon={LogIn}>
                  Sign In
                </Button>
              </Link>
              <Link to="/register">
                <Button variant="primary" size="sm" icon={UserPlus}>
                  Join SafetyBeach
                </Button>
              </Link>
            </div>
          )}
        </nav>

        {/* Mobile Hamburger Button */}
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'none',
            border: 'none',
            color: 'var(--text-main)',
            cursor: 'pointer',
            padding: '8px'
          }}
          aria-label="Toggle menu"
        >
          {mobileMenuOpen ? <X size={26} /> : <Menu size={26} />}
        </button>
      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div
          style={{
            background: 'rgba(10, 20, 32, 0.98)',
            borderTop: '1px solid var(--glass-border)',
            padding: '1.25rem 1.5rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '1rem'
          }}
        >
          <Link
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            style={{ color: 'var(--text-main)', fontWeight: '600', padding: '0.5rem 0' }}
          >
            Home
          </Link>
          {isAuthenticated ? (
            <>
              <Link
                to="/dashboard"
                onClick={() => setMobileMenuOpen(false)}
                style={{ color: 'var(--text-main)', fontWeight: '600', padding: '0.5rem 0' }}
              >
                Dashboard
              </Link>
              <div style={{ paddingTop: '0.5rem', borderTop: '1px solid var(--glass-border)' }}>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '0.5rem' }}>
                  Signed in as <strong>{user?.name}</strong>
                </p>
                <Button variant="secondary" size="sm" onClick={handleLogout} icon={LogOut}>
                  Sign Out
                </Button>
              </div>
            </>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '0.5rem' }}>
              <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
                <Button variant="outline" size="md" style={{ width: '100%' }}>
                  Sign In
                </Button>
              </Link>
              <Link to="/register" onClick={() => setMobileMenuOpen(false)}>
                <Button variant="primary" size="md" style={{ width: '100%' }}>
                  Join SafetyBeach
                </Button>
              </Link>
            </div>
          )}
        </div>
      )}

      {/* Inline style for responsiveness */}
      <style>{`
        @media (min-width: 768px) {
          .desktop-nav { display: flex !important; }
          button[aria-label="Toggle menu"] { display: none !important; }
        }
      `}</style>
    </header>
  );
};

export default Navbar;
