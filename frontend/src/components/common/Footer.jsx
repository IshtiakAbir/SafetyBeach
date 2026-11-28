import React from 'react';
import { Waves, Github, Heart } from 'lucide-react';

export const Footer = () => {
  return (
    <footer
      style={{
        marginTop: 'auto',
        borderTop: '1px solid var(--glass-border)',
        background: 'rgba(8, 16, 26, 0.95)',
        padding: '2.5rem 0 1.5rem 0',
        fontSize: '0.88rem',
        color: 'var(--text-muted)'
      }}
    >
      <div className="container">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '1.5rem',
            paddingBottom: '1.5rem',
            borderBottom: '1px solid rgba(255, 255, 255, 0.05)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                background: 'linear-gradient(135deg, #0284c7 0%, #06b6d4 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ffffff'
              }}
            >
              <Waves size={18} />
            </div>
            <div>
              <p style={{ margin: 0, fontWeight: '700', color: 'var(--text-main)', fontSize: '1rem' }}>
                SafetyBeach
              </p>
              <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--text-dim)' }}>
                CSE471 Collaborative MERN Web Application
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
            <span style={{ fontSize: '0.82rem', color: 'var(--text-dim)' }}>
              Built for CSE471 • Team Size: 4 Members
            </span>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingTop: '1.25rem',
            fontSize: '0.78rem',
            color: 'var(--text-dim)'
          }}
        >
          <p style={{ margin: 0 }}>
            © {new Date().getFullYear()} SafetyBeach Platform. All rights reserved.
          </p>
          <p style={{ margin: 0 }}>
            Universal MERN Foundation with Isolated Feature Workspaces
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
