import React from 'react';
import {
  ShieldAlert,
  Waves,
  ClipboardCheck,
  AlertTriangle,
  Info,
  ArrowRight,
  CheckCircle2,
  Circle,
  Trash2,
} from 'lucide-react';

const CATEGORY_META = {
  emergency: {
    label: 'Emergency',
    icon: ShieldAlert,
    accent: '#ef4444',
    bg: 'rgba(239, 68, 68, 0.14)',
    border: 'rgba(239, 68, 68, 0.35)',
  },
  swimming_precautions: {
    label: 'Swimming Safety',
    icon: Waves,
    accent: '#38bdf8',
    bg: 'rgba(56, 189, 248, 0.14)',
    border: 'rgba(56, 189, 248, 0.35)',
  },
  before_visiting: {
    label: 'Before You Visit',
    icon: ClipboardCheck,
    accent: '#10b981',
    bg: 'rgba(16, 185, 129, 0.14)',
    border: 'rgba(16, 185, 129, 0.35)',
  },
  marine_wildlife: {
    label: 'Marine Wildlife',
    icon: AlertTriangle,
    accent: '#f59e0b',
    bg: 'rgba(245, 158, 11, 0.14)',
    border: 'rgba(245, 158, 11, 0.35)',
  },
};

export const getCategoryMeta = (category) =>
  CATEGORY_META[category] || {
    label: category ? category.replace(/_/g, ' ') : 'Safety Advisory',
    icon: Info,
    accent: '#06b6d4',
    bg: 'rgba(6, 182, 212, 0.14)',
    border: 'rgba(6, 182, 212, 0.35)',
  };

export const buildTipKey = (guide, index) => `${guide.category}:${guide.guideNumber || guide.id}:${index}`;

export const SafetyGuideCard = ({
  guide,
  onSelectGuide,
  onDeleteGuide,
  completedTips = [],
  onToggleTip,
  currentUserId,
}) => {
  const meta = getCategoryMeta(guide.category);
  const Icon = meta.icon;
  const isChecklist = guide.category === 'before_visiting';
  const canDelete = !guide.isCore && guide.createdBy && currentUserId && String(guide.createdBy) === String(currentUserId);

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        background: 'var(--surface-card)',
        backdropFilter: 'blur(14px)',
        border: `1px solid ${meta.border}`,
        borderRadius: '20px',
        padding: '1.5rem',
        boxShadow: 'var(--shadow-md)',
        transition: 'transform 0.25s ease, box-shadow 0.25s ease',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Top accent strip */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: '4px',
          background: `linear-gradient(90deg, ${meta.accent}, transparent)`,
        }}
      />

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.75rem', marginBottom: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '12px',
              background: meta.bg,
              border: `1px solid ${meta.border}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: meta.accent,
              flexShrink: 0,
            }}
          >
            <Icon size={22} />
          </div>
          <div>
            <span
              style={{
                display: 'inline-block',
                fontSize: '0.7rem',
                fontWeight: '700',
                textTransform: 'uppercase',
                letterSpacing: '0.07em',
                color: meta.accent,
                marginBottom: '0.2rem',
              }}
            >
              {meta.label}
            </span>
            <h3
              style={{
                margin: 0,
                fontSize: '1.15rem',
                fontWeight: '800',
                color: '#fff',
                fontFamily: 'var(--font-heading)',
                lineHeight: 1.25,
              }}
            >
              {guide.title}
            </h3>
          </div>
        </div>

        {canDelete && (
          <button
            type="button"
            onClick={() => onDeleteGuide(guide.id)}
            title="Delete custom guide"
            style={{
              background: 'rgba(239, 68, 68, 0.12)',
              border: '1px solid rgba(239, 68, 68, 0.25)',
              color: '#f87171',
              borderRadius: '8px',
              padding: '0.4rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Trash2 size={15} />
          </button>
        )}
      </div>

      {guide.subtitle && (
        <p style={{ margin: '0 0 1rem', fontSize: '0.86rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
          {guide.subtitle}
        </p>
      )}

      {/* Tips List */}
      <ul
        style={{
          listStyle: 'none',
          padding: 0,
          margin: '0 0 1.4rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.65rem',
          flex: 1,
        }}
      >
        {(guide.tips || []).map((tip, idx) => {
          const tipKey = buildTipKey(guide, idx);
          const isChecked = isChecklist && completedTips.includes(tipKey);

          return (
            <li
              key={tipKey}
              onClick={isChecklist && onToggleTip ? () => onToggleTip(tipKey) : undefined}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '0.6rem',
                padding: '0.55rem 0.7rem',
                borderRadius: '10px',
                background: isChecked ? 'rgba(16, 185, 129, 0.12)' : 'rgba(255, 255, 255, 0.03)',
                border: isChecked ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid rgba(255, 255, 255, 0.05)',
                cursor: isChecklist && onToggleTip ? 'pointer' : 'default',
                transition: 'all 0.2s ease',
              }}
            >
              {isChecklist ? (
                isChecked ? (
                  <CheckCircle2 size={17} color="#10b981" style={{ flexShrink: 0, marginTop: '2px' }} />
                ) : (
                  <Circle size={17} color="rgba(255,255,255,0.4)" style={{ flexShrink: 0, marginTop: '2px' }} />
                )
              ) : (
                <span
                  style={{
                    minWidth: '22px',
                    height: '22px',
                    borderRadius: '6px',
                    background: meta.bg,
                    color: meta.accent,
                    fontSize: '0.75rem',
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
                  fontSize: '0.88rem',
                  color: isChecked ? 'rgba(255,255,255,0.55)' : 'var(--text-secondary)',
                  textDecoration: isChecked ? 'line-through' : 'none',
                  lineHeight: 1.5,
                }}
              >
                {tip.replace(/^\d+\.\s*/, '')}
              </span>
            </li>
          );
        })}
      </ul>

      {/* See More Button */}
      <button
        type="button"
        onClick={() => onSelectGuide(guide)}
        style={{
          width: '100%',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '0.5rem',
          padding: '0.72rem 1.2rem',
          borderRadius: '12px',
          border: 'none',
          background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
          color: '#0a1420',
          fontWeight: '800',
          fontSize: '0.88rem',
          textTransform: 'uppercase',
          letterSpacing: '0.04em',
          cursor: 'pointer',
          boxShadow: '0 6px 18px rgba(245, 158, 11, 0.28)',
          transition: 'transform 0.2s ease, box-shadow 0.2s ease',
        }}
      >
        See More
        <ArrowRight size={16} />
      </button>
    </div>
  );
};

export default SafetyGuideCard;
