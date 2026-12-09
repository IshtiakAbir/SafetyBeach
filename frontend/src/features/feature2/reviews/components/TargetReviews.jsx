import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, PenLine, MapPin, Star } from 'lucide-react';
import reviewsApi from '../reviewsApi';
import RatingSummaryPanel from './RatingSummaryPanel';
import ReviewForm from './ReviewForm';
import ReviewItem from './ReviewItem';
import PlaceImage from '../../shared/PlaceImage';
import { card, input, button, muted } from '../../shared/ui';
import { SORTS, categoryMeta } from '../constants';

const PAGE = 10;

/** One place/service: photo header, rating summary, my review, everyone's reviews. */
export default function TargetReviews({ targetType, targetId, isAdmin, onChanged, onBack }) {
  const [data, setData] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState('recent');
  const [star, setStar] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async (p = 1) => {
    setLoading(true);
    setError('');
    try {
      const res = await reviewsApi.forTarget(targetType, targetId, { sort, rating: star || undefined, page: p, limit: PAGE });
      setData(res);
      setReviews((prev) => (p === 1 ? res.data : [...prev, ...res.data]));
      setPage(p);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [targetType, targetId, sort, star]);

  useEffect(() => { load(1); }, [load]);

  const save = async (body) => {
    setSaving(true);
    setError('');
    try {
      const res = data.myReview
        ? await reviewsApi.update(data.myReview._id, body)
        : await reviewsApi.create({ targetType, targetId, ...body });
      setNotice(res.message);
      setEditing(false);
      await load(1);
      onChanged?.();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (r) => {
    try {
      const res = await reviewsApi.remove(r._id);
      setNotice(res.message);
      await load(1);
      onChanged?.();
    } catch (e) { setError(e.message); }
  };

  const helpful = async (r) => {
    try {
      const res = await reviewsApi.helpful(r._id);
      setReviews((list) => list.map((x) => (x._id === r._id ? { ...x, markedHelpful: res.markedHelpful, helpfulCount: res.helpfulCount } : x)));
    } catch (e) { setError(e.message); }
  };

  const report = async (r, reason) => {
    try {
      const res = await reviewsApi.report(r._id, reason);
      setNotice(res.message);
      if (res.hidden) load(1);
      else setReviews((list) => list.map((x) => (x._id === r._id ? { ...x, reportedByMe: true } : x)));
    } catch (e) { setError(e.message); }
  };

  const BackBtn = (
    <button type="button" onClick={onBack} style={{ ...button('rgba(2,6,23,0.65)', true), backdropFilter: 'blur(6px)' }}>
      <ArrowLeft size={16} /> All places
    </button>
  );

  if (!data && loading) return <div style={card}><p style={muted}>Loading reviews…</p></div>;
  if (!data) return <div style={{ ...card, display: 'grid', gap: 12 }}>{BackBtn}<p style={{ color: '#fca5a5', margin: 0 }}>{error || 'Could not load this place.'}</p></div>;

  const t = data.target;
  const meta = categoryMeta(t.category);
  const mine = data.myReview;
  const others = reviews.filter((r) => !r.isMine);
  const s = data.summary;

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      {/* Photo header */}
      <PlaceImage src={t.coverImage} alt={t.name} height={260} icon={meta.icon} color={meta.color} overlay radius={18}>
        <div style={{ position: 'absolute', top: 14, left: 14 }}>{BackBtn}</div>
        <div style={{ position: 'absolute', left: 22, right: 22, bottom: 20, display: 'flex', alignItems: 'flex-end', gap: '1rem', flexWrap: 'wrap' }}>
          <div style={{ flex: '1 1 300px', minWidth: 0 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.72rem', fontWeight: 800, color: '#fff', background: `${meta.color}cc`, padding: '0.25rem 0.65rem', borderRadius: 999 }}>
              <meta.icon size={12} /> {t.category}
            </span>
            <h2 style={{ margin: '0.45rem 0 0.2rem', fontSize: '2rem', color: '#fff', fontFamily: 'var(--font-heading)', textShadow: '0 2px 12px rgba(0,0,0,0.5)' }}>{t.name}</h2>
            <div style={{ display: 'flex', gap: '0.4rem 1rem', flexWrap: 'wrap', fontSize: '0.85rem', color: '#e2e8f0' }}>
              {t.area && <span><MapPin size={13} /> {t.area}</span>}
              {t.priceRange && <span>{t.priceRange}</span>}
            </div>
          </div>
          <div style={{ textAlign: 'center', padding: '0.6rem 1rem', borderRadius: 14, background: 'rgba(2,6,23,0.65)', backdropFilter: 'blur(8px)', border: '1px solid rgba(255,255,255,0.12)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'center' }}>
              <Star size={22} color="#fbbf24" fill="#fbbf24" />
              <span style={{ fontSize: '1.8rem', fontWeight: 900, color: '#fff', lineHeight: 1 }}>{s.count ? s.average.toFixed(1) : '–'}</span>
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: 3 }}>{s.count} review{s.count === 1 ? '' : 's'}</div>
          </div>
        </div>
      </PlaceImage>

      {notice && <div role="status" style={{ padding: '0.75rem 1rem', borderRadius: 12, background: 'var(--status-success-bg)', color: '#bbf7d0', border: '1px solid rgba(16,185,129,.4)', fontSize: '0.9rem' }}>{notice}</div>}
      {error && <div role="alert" style={{ padding: '0.75rem 1rem', borderRadius: 12, background: 'var(--status-danger-bg)', color: '#fecaca', border: '1px solid rgba(239,68,68,.4)', fontSize: '0.9rem' }}>{error}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(280px, 380px) 1fr', gap: '1.25rem', alignItems: 'start' }} className="f2-detail-grid">
        {/* Left: summary + my review */}
        <aside style={{ display: 'grid', gap: '1rem', position: 'sticky', top: 90 }} className="f2-detail-aside">
          <div style={card}>
            {t.shortDescription && <p style={{ margin: '0 0 1rem', color: 'var(--text-secondary)', fontSize: '0.88rem', lineHeight: 1.55 }}>{t.shortDescription}</p>}
            <RatingSummaryPanel summary={s} activeStar={star} onStarFilter={setStar} compact />
            {targetType === 'Location' && (
              <Link to={`/dashboard/feature1/places/${targetId}`} style={{ ...button('rgba(255,255,255,0.06)', true), width: '100%', boxSizing: 'border-box', marginTop: '1rem' }}>View place details</Link>
            )}
          </div>

          {!editing && !mine && (
            <div style={{ ...card, display: 'grid', gap: '0.6rem', background: 'linear-gradient(135deg, rgba(217,119,6,0.18), rgba(15,23,42,0.6))', borderColor: 'rgba(217,119,6,0.4)' }}>
              <strong style={{ color: '#fff' }}>Been here?</strong>
              <span style={muted}>Your review helps other travellers choose well and stay safe.</span>
              <button type="button" onClick={() => setEditing(true)} style={{ ...button('#d97706'), padding: '0.7rem 1rem' }}><PenLine size={16} /> Write a review</button>
            </div>
          )}
          {!editing && mine && (
            <div style={{ display: 'grid', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Your review</span>
              <ReviewItem review={mine} onEdit={() => setEditing(true)} onDelete={remove} />
            </div>
          )}
        </aside>

        {/* Right: form or reviews */}
        <section style={{ display: 'grid', gap: '0.85rem', minWidth: 0 }}>
          {editing && (
            <div style={card}>
              <h3 style={{ margin: '0 0 1rem', color: '#fff', fontSize: '1.05rem' }}>{mine ? 'Edit your review' : `Review ${t.name}`}</h3>
              <ReviewForm targetName={t.name} initial={mine} saving={saving} onSubmit={save} onCancel={() => setEditing(false)} />
            </div>
          )}

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            <h3 style={{ margin: 0, color: '#fff', fontSize: '1.05rem' }}>What travellers say <span style={muted}>({data.total})</span></h3>
            <div style={{ display: 'flex', gap: 4, marginLeft: 'auto', flexWrap: 'wrap' }}>
              {[null, 5, 4, 3, 2, 1].map((n) => (
                <button key={String(n)} type="button" onClick={() => setStar(n)} aria-pressed={star === n}
                  style={{ padding: '0.3rem 0.65rem', borderRadius: 999, cursor: 'pointer', fontSize: '0.76rem', fontWeight: 700, fontFamily: 'inherit',
                    background: star === n ? '#fbbf24' : 'rgba(255,255,255,0.05)', color: star === n ? '#0b1220' : 'var(--text-secondary)',
                    border: `1px solid ${star === n ? '#fbbf24' : 'rgba(255,255,255,0.12)'}` }}>
                  {n ? `${n}★` : 'All'}
                </button>
              ))}
            </div>
            <select value={sort} onChange={(e) => setSort(e.target.value)} style={{ ...input, width: 'auto', padding: '0.4rem 0.6rem', fontSize: '0.8rem' }} aria-label="Sort reviews">
              {SORTS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>

          {others.length === 0 && !loading && (
            <div style={{ ...card, ...muted, textAlign: 'center', padding: '2rem 1rem' }}>
              {star ? `No ${star}★ reviews.` : data.total ? 'Only your review so far.' : 'No reviews yet — be the first to share your experience!'}
            </div>
          )}
          {others.map((r) => (
            <ReviewItem key={r._id} review={r} onHelpful={helpful} onReport={report} onDelete={isAdmin ? remove : undefined} isAdmin={isAdmin} />
          ))}
          {page < data.pages && (
            <button type="button" disabled={loading} onClick={() => load(page + 1)} style={{ ...button('rgba(255,255,255,0.06)', true), justifySelf: 'center' }}>
              {loading ? 'Loading…' : 'Show more reviews'}
            </button>
          )}
        </section>
      </div>
      <style>{`@media (max-width: 880px) { .f2-detail-grid { grid-template-columns: 1fr !important; } .f2-detail-aside { position: static !important; } }`}</style>
    </div>
  );
}
