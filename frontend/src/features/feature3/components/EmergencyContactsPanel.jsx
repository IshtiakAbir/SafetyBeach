import React, { useState } from 'react';
import { Phone, MapPin, Clock, Copy, Check, Shield, LifeBuoy, HeartPulse, Anchor } from 'lucide-react';

const CONTACT_META = {
  police: { label: 'Tourist Police', icon: Shield, color: '#38bdf8' },
  lifeguard: { label: 'Lifeguard Rescue', icon: LifeBuoy, color: '#f59e0b' },
  hospital: { label: 'Medical / Hospital', icon: HeartPulse, color: '#ef4444' },
  coast_guard: { label: 'Coast Guard', icon: Anchor, color: '#10b981' },
  other: { label: 'Support Hotline', icon: Phone, color: '#06b6d4' },
};

export const EmergencyContactsPanel = ({ contacts = [] }) => {
  const [selectedType, setSelectedType] = useState('all');
  const [copiedId, setCopiedId] = useState(null);

  const filtered =
    selectedType === 'all'
      ? contacts
      : contacts.filter((c) => (c.category || 'other') === selectedType);

  const handleCopy = async (contact) => {
    try {
      await navigator.clipboard.writeText(contact.contact_number);
      setCopiedId(contact.id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  return (
    <section
      id="emergency-contacts"
      style={{
        marginTop: '3.5rem',
        padding: '2rem',
        borderRadius: '24px',
        background: 'linear-gradient(145deg, rgba(22, 38, 59, 0.9), rgba(15, 31, 51, 0.95))',
        border: '1px solid rgba(239, 68, 68, 0.25)',
        boxShadow: 'var(--shadow-lg)',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '1rem',
          marginBottom: '1.5rem',
        }}
      >
        <div>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.25rem 0.75rem',
              borderRadius: '999px',
              background: 'rgba(239, 68, 68, 0.16)',
              border: '1px solid rgba(239, 68, 68, 0.35)',
              color: '#f87171',
              fontSize: '0.75rem',
              fontWeight: '700',
              textTransform: 'uppercase',
              letterSpacing: '0.07em',
              marginBottom: '0.6rem',
            }}
          >
            <Phone size={12} />
            24/7 Emergency Hotlines
          </span>
          <h2 style={{ margin: 0, fontSize: 'clamp(1.35rem, 2.5vw, 1.85rem)', color: '#fff', fontFamily: 'var(--font-heading)' }}>
            Lifeguard & Rescue Contact Directory
          </h2>
          <p style={{ margin: '0.35rem 0 0', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
            Save these numbers before entering the water. Tap Call Now on mobile or copy directly.
          </p>
        </div>

        {/* Filter pills */}
        <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
          {[
            { id: 'all', label: 'All Services' },
            { id: 'lifeguard', label: 'Lifeguard' },
            { id: 'police', label: 'Tourist Police' },
            { id: 'hospital', label: 'Hospital' },
            { id: 'coast_guard', label: 'Coast Guard' },
          ].map((tab) => {
            const active = selectedType === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedType(tab.id)}
                style={{
                  padding: '0.42rem 0.9rem',
                  borderRadius: '999px',
                  border: active ? '1px solid rgba(56, 189, 248, 0.5)' : '1px solid rgba(255,255,255,0.1)',
                  background: active ? 'rgba(56, 189, 248, 0.16)' : 'rgba(255,255,255,0.04)',
                  color: active ? '#38bdf8' : 'var(--text-muted)',
                  fontSize: '0.8rem',
                  fontWeight: '600',
                  cursor: 'pointer',
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', margin: 0 }}>
          No emergency contacts match this filter.
        </p>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))',
            gap: '1.2rem',
          }}
        >
          {filtered.map((contact) => {
            const meta = CONTACT_META[contact.category] || CONTACT_META.other;
            const Icon = meta.icon;
            const cleanTel = String(contact.contact_number || '').replace(/[^+\d]/g, '');

            return (
              <div
                key={contact.id}
                style={{
                  background: 'rgba(10, 20, 32, 0.65)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  borderRadius: '16px',
                  padding: '1.25rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.85rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.75rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
                    <div
                      style={{
                        width: '40px',
                        height: '40px',
                        borderRadius: '11px',
                        background: `${meta.color}20`,
                        color: meta.color,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <Icon size={20} />
                    </div>
                    <div>
                      <h3 style={{ margin: 0, fontSize: '1rem', color: '#fff', fontWeight: '700' }}>
                        {contact.service_name}
                      </h3>
                      <span style={{ fontSize: '0.74rem', color: meta.color, fontWeight: '600' }}>
                        {meta.label}
                      </span>
                    </div>
                  </div>

                  {contact.is_24_7 && (
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.3rem',
                        padding: '0.2rem 0.55rem',
                        borderRadius: '999px',
                        background: 'rgba(16, 185, 129, 0.16)',
                        color: '#34d399',
                        fontSize: '0.7rem',
                        fontWeight: '700',
                        flexShrink: 0,
                      }}
                    >
                      <Clock size={11} />
                      24/7
                    </span>
                  )}
                </div>

                <div style={{ fontSize: '1.18rem', fontWeight: '800', color: '#f8fafc', letterSpacing: '0.02em' }}>
                  {contact.contact_number}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: 'var(--text-muted)', fontSize: '0.83rem' }}>
                  <MapPin size={14} color="#38bdf8" style={{ flexShrink: 0 }} />
                  <span>{contact.location || contact.location_covered}</span>
                </div>

                {contact.notes && (
                  <p style={{ margin: 0, fontSize: '0.81rem', color: 'var(--text-dim)', lineHeight: 1.5, flex: 1 }}>
                    {contact.notes}
                  </p>
                )}

                <div style={{ display: 'flex', gap: '0.6rem', marginTop: '0.25rem' }}>
                  <a
                    href={`tel:${cleanTel}`}
                    style={{
                      flex: 1,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.4rem',
                      padding: '0.55rem 0.9rem',
                      borderRadius: '10px',
                      background: 'linear-gradient(135deg, #ef4444, #dc2626)',
                      color: '#fff',
                      fontWeight: '700',
                      fontSize: '0.82rem',
                      textDecoration: 'none',
                    }}
                  >
                    <Phone size={14} />
                    Call Now
                  </a>

                  <button
                    type="button"
                    onClick={() => handleCopy(contact)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.35rem',
                      padding: '0.55rem 0.85rem',
                      borderRadius: '10px',
                      background: 'rgba(255,255,255,0.06)',
                      border: '1px solid rgba(255,255,255,0.12)',
                      color: copiedId === contact.id ? '#34d399' : '#cbd5e1',
                      fontWeight: '600',
                      fontSize: '0.8rem',
                      cursor: 'pointer',
                    }}
                  >
                    {copiedId === contact.id ? <Check size={14} /> : <Copy size={14} />}
                    {copiedId === contact.id ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};

export default EmergencyContactsPanel;
