import { useState } from 'react';
import { ThumbsUp, Flag, Pencil, Trash2 } from 'lucide-react';
import { Stars } from '../../shared/StarRating';
import { input, button } from '../../shared/ui';
import { ASPECTS, TRAVELLER_TYPES } from '../constants';

const initials = (n = '') => n.split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase();

/** One review with helpful vote, report, and edit/delete for the author. */
export default function ReviewItem({ review, onHelpful, onReport, onEdit, onDelete, showTarget = false, isAdmin = false }) {
  const [reporting, setReporting] = useState(false);
  const [reason, setReason] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const r = review;
  const tt = TRAVELLER_TYPES.find((t) => t.value === r.travellerType)?.label;
  const aspectList = ASPECTS.filter((a) => r.aspects?.[a.key]);

  return (
    <article style={{ padding: '1rem 1.1rem', borderRadius: 14, background: r.isMine ? 'rgba(217,119,6,0.07)' : 'rgba(255,255,255,0.03)', border: `1px solid ${r.isMine ? 'rgba(217,119,6,0.35)' : 'rgba(255,255,255,0.07)'}`, display: 'grid', gap: '0.5rem' }}>
      <header style={{ display: 'flex', alignItems: 'center', gap: '0.7rem', flexWrap: 'wrap' }}>
        <span style={{ width: 36, height: 36, borderRadius: '50%', display: 'grid', placeItems: 'center', background: 'var(--primary-azure)', color: '#fff', fontWeight: 800, fontSize: '0.8rem', flexShrink: 0 }}>
          {initials(r.userName)}
        </span>
        <div style={{ minWidth: 0 }}>
          <div style={{ color: '#fff', fontWeight: 700, fontSize: '0.9rem' }}>
            {r.userName} {r.isMine && <span style={{ color: '#fbbf24', fontSize: '0.72rem', fontWeight: 800 }}>· YOU</span>}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            {tt ? `${tt} · ` : ''}{r.visitDate ? `Visited ${new Date(r.visitDate).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })} · ` : ''}
            {new Date(r.createdAt).toLocaleDateString()}{r.edited ? ' · edited' : ''}
          </div>
        </div>
        <span style={{ marginLeft: 'auto' }}><Stars value={r.rating} size={15} /></span>
      </header>

      {showTarget && <div style={{ fontSize: '0.8rem', color: 'var(--primary-glow)', fontWeight: 700 }}>{r.targetName} · {r.targetCategory}</div>}
      {r.status === 'HIDDEN' && <div style={{ fontSize: '0.78rem', color: '#fca5a5' }}>Hidden by moderators{r.isMine ? ' — only you can see it.' : ''}</div>}
      {r.title && <h4 style={{ margin: 0, color: '#fff', fontSize: '0.95rem' }}>{r.title}</h4>}
      <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.88rem', lineHeight: 1.55, whiteSpace: 'pre-wrap' }}>{r.comment}</p>

      {aspectList.length > 0 && (
        <div style={{ display: 'flex', gap: '0.4rem 1rem', flexWrap: 'wrap', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          {aspectList.map((a) => <span key={a.key}>{a.label}: <strong style={{ color: '#fde68a' }}>{r.aspects[a.key]}★</strong></span>)}
        </div>
      )}

      <footer style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginTop: 2 }}>
        {!r.isMine && onHelpful && (
          <button type="button" onClick={() => onHelpful(r)} aria-pressed={r.markedHelpful} style={pill(r.markedHelpful)}>
            <ThumbsUp size={13} /> Helpful{r.helpfulCount ? ` (${r.helpfulCount})` : ''}
          </button>
        )}
        {r.isMine && r.helpfulCount > 0 && <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}><ThumbsUp size={12} /> {r.helpfulCount} found this helpful</span>}
        {!r.isMine && onReport && !r.reportedByMe && !reporting && (
          <button type="button" onClick={() => setReporting(true)} style={pill(false)}><Flag size={13} /> Report</button>
        )}
        {r.reportedByMe && <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>Reported</span>}
        {r.isMine && onEdit && <button type="button" onClick={() => onEdit(r)} style={pill(false)}><Pencil size={13} /> Edit</button>}
        {(r.isMine || isAdmin) && onDelete && (
          confirmDelete ? (
            <>
              <button type="button" onClick={() => onDelete(r)} style={{ ...pill(false), color: '#fca5a5', borderColor: 'rgba(239,68,68,0.5)' }}>Yes, delete</button>
              <button type="button" onClick={() => setConfirmDelete(false)} style={pill(false)}>Keep</button>
            </>
          ) : (
            <button type="button" onClick={() => setConfirmDelete(true)} style={pill(false)}><Trash2 size={13} /> Delete</button>
          )
        )}
      </footer>

      {reporting && (
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <select value={reason} onChange={(e) => setReason(e.target.value)} style={{ ...input, width: 'auto', flex: 1 }} aria-label="Report reason">
            <option value="">Why are you reporting this?</option>
            <option>Spam or advertising</option>
            <option>Offensive or abusive language</option>
            <option>Fake or misleading</option>
            <option>Not about this place</option>
          </select>
          <button type="button" disabled={!reason} onClick={() => { onReport(r, reason); setReporting(false); }} style={button('#b91c1c')}>Send report</button>
          <button type="button" onClick={() => setReporting(false)} style={button('rgba(255,255,255,0.06)', true)}>Cancel</button>
        </div>
      )}
    </article>
  );
}

const pill = (on) => ({
  display: 'inline-flex', alignItems: 'center', gap: 5, padding: '0.3rem 0.7rem', borderRadius: 999, cursor: 'pointer', fontSize: '0.76rem', fontWeight: 700, fontFamily: 'inherit',
  background: on ? 'rgba(56,189,248,0.18)' : 'transparent', color: on ? '#7dd3fc' : 'var(--text-muted)',
  border: `1px solid ${on ? 'rgba(56,189,248,0.5)' : 'rgba(255,255,255,0.12)'}`
});
