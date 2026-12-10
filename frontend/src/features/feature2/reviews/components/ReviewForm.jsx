import { useState } from 'react';
import { StarInput } from '../../shared/StarRating';
import { input, label, button } from '../../shared/ui';
import { ASPECTS, TRAVELLER_TYPES } from '../constants';

const today = () => new Date().toISOString().slice(0, 10);

/** Create or edit a review. `initial` = existing review when editing. */
export default function ReviewForm({ targetName, initial, onSubmit, onCancel, saving }) {
  const [rating, setRating] = useState(initial?.rating || 0);
  const [aspects, setAspects] = useState(initial?.aspects || {});
  const [title, setTitle] = useState(initial?.title || '');
  const [comment, setComment] = useState(initial?.comment || '');
  const [visitDate, setVisitDate] = useState(initial?.visitDate ? initial.visitDate.slice(0, 10) : '');
  const [travellerType, setTravellerType] = useState(initial?.travellerType || '');
  const [error, setError] = useState('');

  const submit = (e) => {
    e.preventDefault();
    if (!rating) return setError('Please choose an overall star rating.');
    if (comment.trim().length < 10) return setError('Please write at least 10 characters about your experience.');
    setError('');
    onSubmit({ rating, aspects, title: title.trim(), comment: comment.trim(), visitDate: visitDate || undefined, travellerType: travellerType || undefined });
    return undefined;
  };

  return (
    <form onSubmit={submit} style={{ display: 'grid', gap: '1rem' }}>
      <div>
        <span style={label}>Your overall rating for {targetName}</span>
        <StarInput value={rating} onChange={setRating} label="Overall rating" />
      </div>

      <div>
        <span style={label}>Rate specific things (optional)</span>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '0.4rem 1.5rem', maxWidth: 620 }}>
          {ASPECTS.map((a) => (
            <div key={a.key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{a.label}</span>
              <StarInput value={aspects[a.key] || 0} onChange={(v) => setAspects((p) => ({ ...p, [a.key]: v }))} size={18} label={a.label} showLabel={false} />
            </div>
          ))}
        </div>
      </div>

      <div>
        <label style={label} htmlFor="rv-title">Title (optional)</label>
        <input id="rv-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} placeholder="Sum it up in a few words" style={input} />
      </div>

      <div>
        <label style={label} htmlFor="rv-comment">Your review</label>
        <textarea id="rv-comment" value={comment} onChange={(e) => setComment(e.target.value)} rows={4} maxLength={1500}
          placeholder="What did you like? Was it clean and safe? Any tips for other travellers?" style={{ ...input, resize: 'vertical' }} />
        <div style={{ textAlign: 'right', fontSize: '0.72rem', color: comment.length > 1400 ? '#fca5a5' : 'var(--text-dim)' }}>{comment.length}/1500</div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
        <div>
          <label style={label} htmlFor="rv-date">Date of visit</label>
          <input id="rv-date" type="date" max={today()} value={visitDate} onChange={(e) => setVisitDate(e.target.value)} style={{ ...input, colorScheme: 'dark' }} />
        </div>
        <div>
          <label style={label} htmlFor="rv-type">Travelled as</label>
          <select id="rv-type" value={travellerType} onChange={(e) => setTravellerType(e.target.value)} style={input}>
            <option value="">Prefer not to say</option>
            {TRAVELLER_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </div>
      </div>

      {error && <p role="alert" style={{ margin: 0, color: '#fca5a5', fontSize: '0.88rem' }}>{error}</p>}

      <div style={{ display: 'flex', gap: '0.6rem' }}>
        <button type="submit" disabled={saving} style={button('#d97706')}>{saving ? 'Saving…' : initial ? 'Update review' : 'Publish review'}</button>
        {onCancel && <button type="button" onClick={onCancel} style={button('rgba(255,255,255,0.06)', true)}>Cancel</button>}
      </div>
    </form>
  );
}
