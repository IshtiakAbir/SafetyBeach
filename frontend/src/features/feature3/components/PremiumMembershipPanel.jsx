import React, { useCallback, useEffect, useState } from 'react';
import { Crown, Check, Sparkles, Tag, ConciergeBell, Receipt, RefreshCw, CalendarClock, PiggyBank, Zap, XCircle } from 'lucide-react';
import Alert from '../../../components/ui/Alert';
import Button from '../../../components/ui/Button';
import Loader from '../../../components/ui/Loader';
import { fetchPremiumPlans, fetchMyMembership, toggleMembershipAutoRenew, cancelMembership } from '../services/premiumApi';
import PremiumCheckoutModal from './PremiumCheckoutModal';
import PremiumRecommendations from './PremiumRecommendations';
import { PremiumDeals, PremiumServices } from './PremiumDealsServices';
import { panel, pill, sectionTitle, tabButton, taka, STATUS_COLORS } from './f3ui';

const MEMBER_TABS = [
  { id: 'recommendations', label: 'AI Recommendations', icon: Sparkles },
  { id: 'deals', label: 'Hotel & Restaurant Deals', icon: Tag },
  { id: 'services', label: 'Premium Services', icon: ConciergeBell },
  { id: 'plans', label: 'Plans & Billing', icon: Receipt },
];

export default function PremiumMembershipPanel({ onBookRide }) {
  const [plans, setPlans] = useState([]);
  const [services, setServices] = useState([]);
  const [interests, setInterests] = useState([]);
  const [membership, setMembership] = useState(null);
  const [history, setHistory] = useState([]);
  const [savings, setSavings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('plans');
  const [checkoutPlan, setCheckoutPlan] = useState(null);
  const [bkash, setBkash] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const flash = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 4500);
  };

  const load = useCallback(async (switchTab = false) => {
    try {
      const [plansRes, meRes] = await Promise.all([fetchPremiumPlans(), fetchMyMembership()]);
      setPlans(plansRes?.data || []);
      setServices(plansRes?.services || []);
      setInterests(plansRes?.interests || []);
      setMembership(meRes?.data || null);
      setHistory(meRes?.history || []);
      setSavings(meRes?.savings || null);
      setBkash(meRes?.bkash || null);
      if (switchTab) setTab(meRes?.isPremium ? 'recommendations' : 'plans');
    } catch (err) {
      setError(err.message || 'Unable to load premium membership.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(true);
  }, [load]);

  // Result of the bKash payment page (bKash → backend callback → back here with ?payment=...)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const payment = params.get('payment');
    if (!payment) return;
    if (payment === 'success') {
      flash(`bKash payment successful — ৳${params.get('amount') || ''} paid (TrxID ${params.get('trx') || '—'}). Your Premium benefits are active.`);
    } else if (payment === 'cancelled') {
      setError(params.get('msg') || 'You cancelled the bKash payment. No money was deducted.');
    } else {
      setError(params.get('msg') || 'The bKash payment failed. No money was deducted.');
    }
    window.history.replaceState({}, '', window.location.pathname);
  }, []);

  const isPremium = Boolean(membership);
  const currentPlan = plans.find((p) => p.id === membership?.plan) || null;

  const handlePurchaseSuccess = (res) => {
    setCheckoutPlan(null);
    flash(res?.message || 'Membership activated!');
    load(true);
  };

  const handleAutoRenew = async () => {
    try {
      const res = await toggleMembershipAutoRenew();
      setMembership(res?.data || membership);
      flash(res?.message);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCancel = async () => {
    // eslint-disable-next-line no-alert
    const paid = membership?.pricePaid || 0;
    if (!window.confirm(`Cancel your ${membership?.planName} membership now? Benefits stop immediately${paid ? ` and ৳${paid} will be refunded right away` : ''}.`)) return;
    try {
      const res = await cancelMembership();
      flash(res?.message);
      load(true);
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <Loader message="Loading premium membership..." />;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <Alert type="danger" message={error} onClose={() => setError('')} />
      <Alert type="success" message={notice} onClose={() => setNotice('')} />

      {/* ─── Membership status card ─── */}
      {isPremium ? (
        <div
          style={{
            ...panel,
            background: `linear-gradient(135deg, ${currentPlan?.color || '#fbbf24'}26, rgba(22,38,59,0.9) 60%)`,
            borderColor: `${currentPlan?.color || '#fbbf24'}66`,
            display: 'flex',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '1.25rem',
          }}
        >
          <div>
            <span style={pill(currentPlan?.color || '#fbbf24')}>
              <Crown size={12} /> Premium member
            </span>
            <h2 style={{ margin: '0.5rem 0 0.25rem', color: '#fff', fontFamily: 'var(--font-heading)', fontSize: '1.6rem' }}>{membership.planName} Plan</h2>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              <CalendarClock size={14} style={{ verticalAlign: 'middle' }} /> {membership.daysRemaining} days left · renews/ends{' '}
              {new Date(membership.endDate).toLocaleDateString()} · auto-renew {membership.autoRenew ? 'on' : 'off'}
            </p>
            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginTop: '0.75rem' }}>
              <span style={pill('#38bdf8')}>{membership.benefits?.hotelDiscountPct}% off hotels</span>
              <span style={pill('#38bdf8')}>{membership.benefits?.restaurantDiscountPct}% off restaurants</span>
              <span style={pill('#38bdf8')}>{membership.benefits?.vehicleDiscountPct}% off rides</span>
              <span style={pill('#fbbf24')}>
                <Zap size={11} /> Priority booking
              </span>
              {membership.benefits?.freeCancellation && <span style={pill('#10b981')}>Free ride cancellation</span>}
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', alignItems: 'flex-end', justifyContent: 'space-between' }}>
            {savings && (
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                  <PiggyBank size={12} style={{ verticalAlign: 'middle' }} /> Saved on rides
                </div>
                <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#fcd34d' }}>{taka(savings.vehicleSavings)}</div>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{savings.priorityBookings} priority bookings</div>
              </div>
            )}
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <Button variant="secondary" size="sm" icon={RefreshCw} onClick={handleAutoRenew}>
                {membership.autoRenew ? 'Turn off auto-renew' : 'Turn on auto-renew'}
              </Button>
              <Button variant="ghost" size="sm" icon={XCircle} onClick={handleCancel}>
                Cancel
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div style={{ ...panel, background: 'linear-gradient(135deg, rgba(251,191,36,0.15), rgba(22,38,59,0.9) 65%)', borderColor: 'rgba(251,191,36,0.4)' }}>
          <span style={pill('#fbbf24')}>
            <Crown size={12} /> SafetyBeach Premium
          </span>
          <h2 style={{ margin: '0.5rem 0 0.35rem', color: '#fff', fontFamily: 'var(--font-heading)', fontSize: '1.6rem' }}>Travel smarter on every coastal trip</h2>
          <p style={{ margin: 0, color: 'var(--text-secondary)', maxWidth: 720, lineHeight: 1.6, fontSize: '0.92rem' }}>
            Unlock personalized AI travel recommendations, up to 20% off partner hotels and restaurants, priority vehicle booking with instant drivers, and premium services
            like VIP airport pickup, private guides and island charters.
          </p>
        </div>
      )}

      {/* ─── Tabs ─── */}
      <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
        {MEMBER_TABS.map((t) => {
          const Icon = t.icon;
          const locked = !isPremium && ['recommendations', 'services'].includes(t.id);
          return (
            <button key={t.id} type="button" onClick={() => setTab(t.id)} style={tabButton(tab === t.id, '#fbbf24')}>
              <Icon size={15} /> {t.label} {locked && '🔒'}
            </button>
          );
        })}
      </div>

      {tab === 'recommendations' &&
        (isPremium ? (
          <PremiumRecommendations membership={membership} onMembershipUpdate={(m) => m && setMembership(m)} onBookRide={onBookRide} />
        ) : (
          <LockedNotice title="Personalized AI travel recommendations" onUpgrade={() => setTab('plans')} />
        ))}

      {tab === 'deals' && <PremiumDeals isPremium={isPremium} onUpgrade={() => setTab('plans')} />}

      {tab === 'services' &&
        (isPremium ? (
          <PremiumServices services={services} plans={plans} membership={membership} onUpgrade={() => setTab('plans')} />
        ) : (
          <LockedNotice title="Premium travel services" onUpgrade={() => setTab('plans')} />
        ))}

      {tab === 'plans' && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.1rem' }}>
            {plans.map((p) => {
              const isCurrent = currentPlan?.id === p.id;
              const isLower = currentPlan && p.tierRank < currentPlan.tierRank;
              return (
                <div
                  key={p.id}
                  style={{
                    ...panel,
                    position: 'relative',
                    borderColor: isCurrent || p.popular ? `${p.color}99` : 'var(--glass-border)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.75rem',
                  }}
                >
                  {p.popular && !isCurrent && <span style={{ ...pill(p.color), position: 'absolute', top: 14, right: 14 }}>Most popular</span>}
                  {isCurrent && <span style={{ ...pill('#10b981'), position: 'absolute', top: 14, right: 14 }}>Current plan</span>}
                  <div>
                    <h3 style={{ margin: 0, color: p.color, fontFamily: 'var(--font-heading)', fontSize: '1.3rem' }}>
                      <Crown size={18} style={{ verticalAlign: 'middle' }} /> {p.name}
                    </h3>
                    <p style={{ margin: '0.25rem 0 0', color: 'var(--text-muted)', fontSize: '0.84rem' }}>{p.tagline}</p>
                  </div>
                  <div>
                    <span style={{ fontSize: '2rem', fontWeight: 800, color: '#fff' }}>{taka(p.price)}</span>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.86rem' }}> {p.billingLabel}</span>
                  </div>
                  <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: '0.45rem', flex: 1 }}>
                    {p.perks.map((perk) => (
                      <li key={perk} style={{ display: 'flex', gap: '0.5rem', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                        <Check size={15} color={p.color} style={{ flexShrink: 0, marginTop: 2 }} /> {perk}
                      </li>
                    ))}
                  </ul>
                  <Button variant={isCurrent ? 'secondary' : 'primary'} icon={Crown} disabled={Boolean(isLower)} onClick={() => setCheckoutPlan(p)}>
                    {isCurrent ? 'Renew plan' : isLower ? 'Available after current plan' : currentPlan ? `Upgrade to ${p.name}` : `Get ${p.name}`}
                  </Button>
                </div>
              );
            })}
          </div>

          {history.length > 0 && (
            <div style={panel}>
              <h3 style={sectionTitle}>
                <Receipt size={19} color="#38bdf8" /> Billing history
              </h3>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                  <thead>
                    <tr style={{ textAlign: 'left', color: 'var(--text-muted)' }}>
                      {['Date', 'Plan', 'Period', 'Paid', 'Payment', 'Transaction', 'Status', 'Refund'].map((h) => (
                        <th key={h} style={{ padding: '0.5rem', borderBottom: '1px solid rgba(255,255,255,0.08)', fontWeight: 600 }}>
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((h) => (
                      <tr key={h._id}>
                        <td style={{ padding: '0.5rem' }}>{new Date(h.createdAt).toLocaleDateString()}</td>
                        <td style={{ padding: '0.5rem', color: '#fff' }}>{h.planName}</td>
                        <td style={{ padding: '0.5rem' }}>
                          {new Date(h.startDate).toLocaleDateString()} – {new Date(h.endDate).toLocaleDateString()}
                        </td>
                        <td style={{ padding: '0.5rem' }}>
                          {taka(h.pricePaid)}
                          {h.creditApplied > 0 && <span style={{ color: 'var(--text-dim)' }}> (−{taka(h.creditApplied)} credit)</span>}
                        </td>
                        <td style={{ padding: '0.5rem' }}>
                          {h.payment?.maskedAccount}
                          {h.payment?.gatewayMode && <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>{h.payment.gatewayMode}</div>}
                        </td>
                        <td style={{ padding: '0.5rem', fontFamily: 'monospace' }}>{h.payment?.transactionId}</td>
                        <td style={{ padding: '0.5rem' }}>
                          <span style={pill(STATUS_COLORS[h.status] || '#94a3b8')}>{h.status}</span>
                        </td>
                        <td style={{ padding: '0.5rem' }}>
                          {h.refund?.status === 'refunded' ? (
                            <span title={h.refund.note}>
                              <span style={pill('#10b981')}>{taka(h.refund.amount)} refunded</span>
                              {h.refund.refundTrxID && <div style={{ fontFamily: 'monospace', fontSize: '0.72rem', marginTop: 3 }}>{h.refund.refundTrxID}</div>}
                            </span>
                          ) : (
                            '—'
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {checkoutPlan && (
        <PremiumCheckoutModal
          plan={checkoutPlan}
          currentPlan={currentPlan}
          interests={interests}
          bkash={bkash}
          onClose={() => setCheckoutPlan(null)}
          onSuccess={handlePurchaseSuccess}
        />
      )}
    </div>
  );
}

function LockedNotice({ title, onUpgrade }) {
  return (
    <div style={{ ...panel, textAlign: 'center', padding: '2.5rem 1.5rem' }}>
      <Crown size={34} color="#fbbf24" />
      <h3 style={{ color: '#fff', margin: '0.75rem 0 0.4rem' }}>{title} are a Premium benefit</h3>
      <p style={{ color: 'var(--text-muted)', margin: '0 0 1.1rem' }}>Choose a plan to unlock this feature instantly.</p>
      <Button variant="primary" icon={Crown} onClick={onUpgrade}>
        View plans
      </Button>
    </div>
  );
}
