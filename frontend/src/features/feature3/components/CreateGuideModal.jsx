import React, { useState } from 'react';
import { X, Plus, Trash2 } from 'lucide-react';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import Alert from '../../../components/ui/Alert';

export const CreateGuideModal = ({ onClose, onSubmit }) => {
  const [category, setCategory] = useState('marine_wildlife');
  const [severity, setSeverity] = useState('warning');
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [detailedGuidance, setDetailedGuidance] = useState('');
  const [tips, setTips] = useState(['']);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleTipChange = (index, value) => {
    setTips((prev) => prev.map((t, i) => (i === index ? value : t)));
  };

  const addTipRow = () => setTips((prev) => [...prev, '']);

  const removeTipRow = (index) => {
    if (tips.length <= 1) return;
    setTips((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const cleanedTips = tips.map((t) => t.trim()).filter(Boolean);
    if (!title.trim() || cleanedTips.length === 0) {
      setError('Please provide a title and at least one safety tip.');
      return;
    }

    try {
      setSubmitting(true);
      await onSubmit({
        category,
        severity,
        title: title.trim(),
        subtitle: subtitle.trim(),
        detailedGuidance: detailedGuidance.trim(),
        tips: cleanedTips,
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to publish safety guide.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(5, 12, 22, 0.82)',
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
          maxWidth: '600px',
          maxHeight: '90vh',
          overflowY: 'auto',
          background: '#0f1f33',
          border: '1px solid var(--glass-border)',
          borderRadius: '22px',
          padding: '1.75rem',
          boxShadow: '0 24px 60px rgba(0,0,0,0.6)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.3rem', color: '#fff', fontFamily: 'var(--font-heading)' }}>
              Add Safety Guide / Alert Notice
            </h2>
            <p style={{ margin: '0.2rem 0 0', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
              Publish new coastal advisories or seasonal safety instructions to MongoDB.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.12)',
              borderRadius: '10px',
              color: '#cbd5e1',
              padding: '0.45rem',
              cursor: 'pointer',
            }}
          >
            <X size={18} />
          </button>
        </div>

        <Alert type="danger" message={error} onClose={() => setError('')} />

        <form onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.7rem 0.9rem',
                  background: 'var(--surface-input)',
                  border: '1px solid var(--glass-border)',
                  borderRadius: 'var(--radius-md)',
                  color: '#fff',
                  fontSize: '0.92rem',
                }}
              >
                <option value="emergency">Emergency Instructions</option>
                <option value="swimming_precautions">Swimming Precautions</option>
                <option value="before_visiting">Before You Visit</option>
                <option value="marine_wildlife">Marine Wildlife</option>
                <option value="weather_safety">Weather & Tide Safety</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
                Severity Level
              </label>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.7rem 0.9rem',
                  background: 'var(--surface-input)',
                  border: '1px solid var(--glass-border)',
                  borderRadius: 'var(--radius-md)',
                  color: '#fff',
                  fontSize: '0.92rem',
                }}
              >
                <option value="critical">Critical (Emergency)</option>
                <option value="warning">Warning (Precaution)</option>
                <option value="info">Info (Advisory)</option>
              </select>
            </div>
          </div>

          <Input
            label="Guide Title"
            name="title"
            required
            placeholder="e.g., Jellyfish & Coral Safety Precautions"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />

          <Input
            label="Subtitle"
            name="subtitle"
            placeholder="Short summary of when this guide applies"
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
          />

          <div style={{ marginBottom: '1.25rem' }}>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
              Detailed Guidance (Optional)
            </label>
            <textarea
              rows={3}
              placeholder="Explain why these steps matter and what travellers should watch out for..."
              value={detailedGuidance}
              onChange={(e) => setDetailedGuidance(e.target.value)}
              style={{
                width: '100%',
                padding: '0.7rem 1rem',
                background: 'var(--surface-input)',
                border: '1px solid var(--glass-border)',
                borderRadius: 'var(--radius-md)',
                color: '#fff',
                fontSize: '0.92rem',
                resize: 'vertical',
              }}
            />
          </div>

          <div style={{ marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <label style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-secondary)' }}>
                Safety Tips & Steps <span style={{ color: 'var(--status-danger)' }}>*</span>
              </label>
              <button
                type="button"
                onClick={addTipRow}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.3rem',
                  background: 'rgba(56, 189, 248, 0.14)',
                  border: '1px solid rgba(56, 189, 248, 0.3)',
                  color: '#38bdf8',
                  borderRadius: '8px',
                  padding: '0.3rem 0.65rem',
                  fontSize: '0.78rem',
                  fontWeight: '700',
                  cursor: 'pointer',
                }}
              >
                <Plus size={14} />
                Add Tip
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
              {tips.map((tip, index) => (
                <div key={index} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <input
                    type="text"
                    placeholder={`Tip ${index + 1}`}
                    value={tip}
                    onChange={(e) => handleTipChange(index, e.target.value)}
                    style={{
                      flex: 1,
                      padding: '0.65rem 0.9rem',
                      background: 'var(--surface-input)',
                      border: '1px solid var(--glass-border)',
                      borderRadius: 'var(--radius-md)',
                      color: '#fff',
                      fontSize: '0.9rem',
                    }}
                  />
                  {tips.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeTipRow(index)}
                      style={{
                        background: 'rgba(239, 68, 68, 0.12)',
                        border: '1px solid rgba(239, 68, 68, 0.25)',
                        color: '#f87171',
                        borderRadius: '8px',
                        padding: '0.6rem',
                        cursor: 'pointer',
                      }}
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={submitting}>
              Publish Guide
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateGuideModal;
