import React, { useEffect, useState } from 'react';
import { X, CheckCircle2, Circle, PhoneCall, ShieldAlert } from 'lucide-react';
import { fetchSafetyGuideById } from '../services/safetyApi';
import { getCategoryMeta, buildTipKey } from './SafetyGuideCard';
import Loader from '../../../components/ui/Loader';

export const GuideDetailModal = ({
  initialGuide,
  onClose,
  completedTips = [],
  onToggleTip,
  onJumpToEmergency,
}) => {
  const [guide, setGuide] = useState(initialGuide);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const loadDetails = async () => {
      if (!initialGuide?.id) {
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        const res = await fetchSafetyGuideById(initialGuide.id);
        if (active && res?.data) {
          setGuide(res.data);
        }
      } catch {
        // Keep initialGuide fallback if single-fetch fails
      } finally {
        if (active) setLoading(false);
      }
    };
    loadDetails();
    return () => {
      active = false;
    };
  }, [initialGuide]);

  if (!guide) return null;

  const meta = getCategoryMeta(guide.category);
  const Icon = meta.icon;
  const isChecklist = guide.category === 'before_visiting';

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(5, 12, 22, 0.8)',
        backdropFilter: 'blur(8px)',
        zIndex: 500,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1.25rem',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '680px',
          maxHeight: '90vh',
          overflowY: 'auto',
          background: '#0f1f33',
          border: `1px solid ${meta.border}`,
          borderRadius: '22px',
          padding: '1.75rem',
          boxShadow: '0 24px 60px rgba(0,0,0,0.6)',
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem', marginBottom: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            <div
              style={{
                width: '48px',
                height: '48px',
                borderRadius: '14px',
                background: meta.bg,
                border: `1px solid ${meta.border}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: meta.accent,
                flexShrink: 0,
              }}
            >
              <Icon size={24} />
            </div>
            <div>
              <span
                style={{
                  display: 'inline-block',
                  fontSize: '0.75rem',
                  fontWeight: '700',
                  textTransform: 'uppercase',
                  letterSpacing: '0.07em',
                  color: meta.accent,
                }}
              >
                {meta.label}
              </span>
              <h2 style={{ margin: '0.15rem 0 0', fontSize: '1.4rem', color: '#fff', fontFamily: 'var(--font-heading)' }}>
                {guide.title}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            style={{
              background: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.12)',
              borderRadius: '10px',
              color: '#cbd5e1',
              padding: '0.45rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <X size={18} />
          </button>
        </div>

        {loading ? (
          <Loader message="Loading detailed safety instructions..." />
        ) : (
          <>
            {guide.subtitle && (
              <p style={{ margin: '0 0 1.25rem', color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
                {guide.subtitle}
              </p>
            )}

            {guide.detailedGuidance && (
              <div
                style={{
                  padding: '1rem 1.2rem',
                  borderRadius: '14px',
                  background: meta.bg,
                  border: `1px solid ${meta.border}`,
                  marginBottom: '1.5rem',
                }}
              >
                <p style={{ margin: '0 0 0.35rem', fontSize: '0.76rem', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.06em', color: meta.accent }}>
                  Essential Guidance
                </p>
                <p style={{ margin: 0, fontSize: '0.92rem', color: '#f8fafc', lineHeight: 1.65 }}>
                  {guide.detailedGuidance}
                </p>
              </div>
            )}

            <h3 style={{ margin: '0 0 0.85rem', fontSize: '1rem', color: '#fff', fontWeight: '700' }}>
              {isChecklist ? 'Interactive Pre-Visit Checklist (Click to mark complete)' : 'Step-by-Step Instructions'}
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem', marginBottom: '1.5rem' }}>
              {(guide.tips || []).map((tip, idx) => {
                const tipKey = buildTipKey(guide, idx);
                const isChecked = isChecklist && completedTips.includes(tipKey);
                return (
                  <div
                    key={tipKey}
                    onClick={isChecklist && onToggleTip ? () => onToggleTip(tipKey) : undefined}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '0.75rem',
                      padding: '0.85rem 1rem',
                      borderRadius: '12px',
                      background: isChecked ? 'rgba(16, 185, 129, 0.14)' : 'rgba(255,255,255,0.04)',
                      border: isChecked ? '1px solid rgba(16, 185, 129, 0.35)' : '1px solid rgba(255,255,255,0.08)',
                      cursor: isChecklist && onToggleTip ? 'pointer' : 'default',
                    }}
                  >
                    {isChecklist ? (
                      isChecked ? (
                        <CheckCircle2 size={19} color="#10b981" style={{ flexShrink: 0, marginTop: '2px' }} />
                      ) : (
                        <Circle size={19} color="rgba(255,255,255,0.45)" style={{ flexShrink: 0, marginTop: '2px' }} />
                      )
                    ) : (
                      <span
                        style={{
                          minWidth: '26px',
                          height: '26px',
                          borderRadius: '8px',
                          background: meta.bg,
                          color: meta.accent,
                          fontSize: '0.82rem',
                          fontWeight: '800',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        {idx + 1}
                      </span>
                    )}
                    <span
                      style={{
                        fontSize: '0.93rem',
                        color: isChecked ? 'rgba(255,255,255,0.55)' : '#e2e8f0',
                        textDecoration: isChecked ? 'line-through' : 'none',
                        lineHeight: 1.55,
                      }}
                    >
                      {tip.replace(/^\d+\.\s*/, '')}
                    </span>
                  </div>
                );
              })}
            </div>

            {(guide.category === 'emergency' || guide.category === 'swimming_precautions') && onJumpToEmergency && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '1rem',
                  padding: '1rem 1.2rem',
                  borderRadius: '14px',
                  background: 'rgba(239, 68, 68, 0.12)',
                  border: '1px solid rgba(239, 68, 68, 0.3)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                  <ShieldAlert size={20} color="#f87171" />
                  <span style={{ fontSize: '0.88rem', color: '#fecaca', fontWeight: '600' }}>
                    Need immediate rescue assistance? View 24/7 lifeguard & police numbers.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onJumpToEmergency();
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.45rem',
                    padding: '0.55rem 1rem',
                    borderRadius: '10px',
                    border: 'none',
                    background: '#ef4444',
                    color: '#fff',
                    fontWeight: '700',
                    fontSize: '0.84rem',
                    cursor: 'pointer',
                  }}
                >
                  <PhoneCall size={15} />
                  Emergency Hotlines
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default GuideDetailModal;
