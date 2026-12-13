import React, { useState, useRef, useEffect } from 'react';
import { NavLink, Outlet, useNavigate, Link } from 'react-router-dom';
import {
  Waves,
  Heart,
  CloudSun,
  Compass,
  Map,
  LifeBuoy,
  LogOut,
  ChevronDown,
  Menu,
  X,
  Home,
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { SERVICES } from '../config/services';

const iconMap = { Heart, CloudSun, Compass, Map, LifeBuoy, Waves };

export const DashboardLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const profileRef = useRef(null);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const initials = user?.name
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : 'U';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', background: 'var(--bg-dark)' }}>
      {/* ─── Top Navigation Bar ─── */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 200,
          background: 'rgba(8, 18, 30, 0.96)',
          backdropFilter: 'blur(20px)',
          borderBottom: '1px solid rgba(56, 189, 248, 0.12)',
          boxShadow: '0 2px 20px rgba(0,0,0,0.4)',
        }}
      >
        <div
          style={{
            maxWidth: '1280px',
            margin: '0 auto',
            padding: '0 1.5rem',
            height: '68px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem',
          }}
        >
          {/* Brand */}
          <Link
            to="/dashboard"
            style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', textDecoration: 'none', flexShrink: 0 }}
          >
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '10px',
                background: 'linear-gradient(135deg, #0284c7 0%, #06b6d4 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
                boxShadow: '0 4px 12px rgba(6,182,212,0.4)',
                flexShrink: 0,
              }}
            >
              <Waves size={20} />
            </div>
            <span
              style={{
                fontFamily: 'var(--font-heading)',
                fontSize: '1.2rem',
                fontWeight: '800',
                letterSpacing: '-0.02em',
                background: 'linear-gradient(to right, #ffffff, #38bdf8)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              SafetyBeach
            </span>
          </Link>

          {/* Desktop Service Nav Links */}
          <nav className="dashboard-desktop-nav dashboard-desktop-links" aria-label="Dashboard services" style={{ display: 'flex', alignItems: 'center', gap: '0.15rem', flex: 1, minWidth: 0, overflowX: 'auto', scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
            <NavLink
              to="/dashboard"
              end
              style={({ isActive }) => ({
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.42rem 0.8rem',
                borderRadius: '8px',
                textDecoration: 'none',
                fontSize: '0.85rem',
                fontWeight: '600',
                color: isActive ? '#38bdf8' : 'rgba(255,255,255,0.6)',
                background: isActive ? 'rgba(56,189,248,0.1)' : 'transparent',
                transition: 'all 0.2s ease',
                whiteSpace: 'nowrap',
              })}
            >
              <Home size={14} />
              Home
            </NavLink>
            {SERVICES.map((svc) => {
              const Icon = iconMap[svc.icon];
              return (
                <NavLink
                  key={svc.id}
                  to={svc.route} end={svc.id === "feature1"}
                  style={({ isActive }) => ({
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    padding: '0.42rem 0.8rem',
                    borderRadius: '8px',
                    textDecoration: 'none',
                    fontSize: '0.85rem',
                    fontWeight: '600',
                    color: isActive ? '#38bdf8' : 'rgba(255,255,255,0.6)',
                    background: isActive ? 'rgba(56,189,248,0.1)' : 'transparent',
                    transition: 'all 0.2s ease',
                    whiteSpace: 'nowrap',
                  })}
                >
                  {Icon && <Icon size={14} />}
                  {svc.title}
                </NavLink>
              );
            })}
          </nav>

          {/* Profile Dropdown + Mobile Hamburger */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexShrink: 0 }}>
            {/* Profile Dropdown — desktop */}
            <div ref={profileRef} style={{ position: 'relative' }} className="dashboard-desktop-nav">
              <button
                onClick={() => setProfileOpen(!profileOpen)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  background: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: '10px',
                  padding: '0.4rem 0.75rem 0.4rem 0.4rem',
                  cursor: 'pointer',
                  color: '#fff',
                  transition: 'background 0.2s',
                }}
              >
                <div
                  style={{
                    width: '30px',
                    height: '30px',
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, #0284c7 0%, #06b6d4 100%)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '0.7rem',
                    fontWeight: '800',
                    color: '#fff',
                    letterSpacing: '0.02em',
                    flexShrink: 0,
                  }}
                >
                  {initials}
                </div>
                <span
                  style={{
                    fontSize: '0.85rem',
                    fontWeight: '600',
                    maxWidth: '110px',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {user?.name?.split(' ')[0] || 'Explorer'}
                </span>
                <ChevronDown
                  size={14}
                  style={{
                    opacity: 0.6,
                    transform: profileOpen ? 'rotate(180deg)' : 'rotate(0)',
                    transition: 'transform 0.2s',
                  }}
                />
              </button>

              {profileOpen && (
                <div
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 10px)',
                    right: 0,
                    width: '220px',
                    background: 'rgba(10, 20, 36, 0.98)',
                    border: '1px solid rgba(56,189,248,0.15)',
                    borderRadius: '14px',
                    boxShadow: '0 20px 40px rgba(0,0,0,0.5)',
                    padding: '0.5rem',
                    zIndex: 300,
                  }}
                >
                  <div
                    style={{
                      padding: '0.75rem 1rem',
                      borderBottom: '1px solid rgba(255,255,255,0.06)',
                      marginBottom: '0.35rem',
                    }}
                  >
                    <p style={{ margin: 0, fontWeight: '700', fontSize: '0.9rem', color: '#fff' }}>
                      {user?.name || 'Explorer'}
                    </p>
                    <p
                      style={{
                        margin: '2px 0 0',
                        fontSize: '0.78rem',
                        color: 'rgba(255,255,255,0.4)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {user?.email || ''}
                    </p>
                  </div>
                  <button
                    onClick={handleLogout}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.6rem',
                      padding: '0.6rem 1rem',
                      background: 'transparent',
                      border: 'none',
                      borderRadius: '8px',
                      color: '#f87171',
                      fontSize: '0.88rem',
                      fontWeight: '600',
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(248,113,113,0.08)')}
                    onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                  >
                    <LogOut size={15} />
                    Sign Out
                  </button>
                </div>
              )}
            </div>

            {/* Mobile Hamburger */}
            <button
              className="dashboard-mobile-menu-btn"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              style={{
                display: 'none',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'rgba(255,255,255,0.06)',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: '8px',
                padding: '0.5rem',
                cursor: 'pointer',
                color: '#fff',
              }}
              aria-label="Toggle navigation"
            >
              {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div
            style={{
              background: 'rgba(8, 18, 30, 0.99)',
              borderTop: '1px solid rgba(56,189,248,0.1)',
              padding: '1rem 1.5rem 1.5rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.25rem',
            }}
          >
            <NavLink
              to="/dashboard"
              end
              onClick={() => setMobileMenuOpen(false)}
              style={({ isActive }) => ({
                display: 'flex',
                alignItems: 'center',
                gap: '0.6rem',
                padding: '0.7rem 0.75rem',
                borderRadius: '10px',
                textDecoration: 'none',
                fontWeight: '600',
                fontSize: '0.95rem',
                color: isActive ? '#38bdf8' : 'rgba(255,255,255,0.75)',
                background: isActive ? 'rgba(56,189,248,0.1)' : 'transparent',
              })}
            >
              <Home size={18} />
              Dashboard Home
            </NavLink>
            {SERVICES.map((svc) => {
              const Icon = iconMap[svc.icon];
              return (
                <NavLink
                  key={svc.id}
                  to={svc.route} end={svc.id === "feature1"}
                  onClick={() => setMobileMenuOpen(false)}
                  style={({ isActive }) => ({
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.6rem',
                    padding: '0.7rem 0.75rem',
                    borderRadius: '10px',
                    textDecoration: 'none',
                    fontWeight: '600',
                    fontSize: '0.95rem',
                    color: isActive ? '#38bdf8' : 'rgba(255,255,255,0.75)',
                    background: isActive ? 'rgba(56,189,248,0.1)' : 'transparent',
                  })}
                >
                  {Icon && <Icon size={18} />}
                  {svc.title}
                </NavLink>
              );
            })}
            <div
              style={{
                marginTop: '0.75rem',
                paddingTop: '0.75rem',
                borderTop: '1px solid rgba(255,255,255,0.07)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.6rem',
                  padding: '0 0.75rem',
                  marginBottom: '0.75rem',
                }}
              >
                <div
                  style={{
                    width: '34px',
                    height: '34px',
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, #0284c7 0%, #06b6d4 100%)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '0.75rem',
                    fontWeight: '800',
                    color: '#fff',
                    flexShrink: 0,
                  }}
                >
                  {initials}
                </div>
                <div>
                  <p style={{ margin: 0, fontWeight: '700', fontSize: '0.9rem', color: '#fff' }}>
                    {user?.name || 'Explorer'}
                  </p>
                  <p
                    style={{
                      margin: 0,
                      fontSize: '0.75rem',
                      color: 'rgba(255,255,255,0.4)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {user?.email || ''}
                  </p>
                </div>
              </div>
              <button
                onClick={handleLogout}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.6rem',
                  padding: '0.7rem 0.75rem',
                  background: 'rgba(248,113,113,0.08)',
                  border: '1px solid rgba(248,113,113,0.2)',
                  borderRadius: '10px',
                  color: '#f87171',
                  fontWeight: '600',
                  fontSize: '0.9rem',
                  cursor: 'pointer',
                }}
              >
                <LogOut size={16} />
                Sign Out
              </button>
            </div>
          </div>
        )}
      </header>

      {/* ─── Main Content ─── */}
      <main style={{ flex: 1 }}>
        <Outlet />
      </main>

      <style>{`
        @media (max-width: 1024px) {
          .dashboard-desktop-nav { display: none !important; }
          .dashboard-mobile-menu-btn { display: flex !important; }
        }
        @media (min-width: 1025px) {
          .dashboard-mobile-menu-btn { display: none !important; }
        }
        .dashboard-desktop-links::-webkit-scrollbar { display: none; }
      `}</style>
    </div>
  );
};

export default DashboardLayout;
