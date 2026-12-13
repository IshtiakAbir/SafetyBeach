import React, { useState } from 'react';
import { X, CreditCard, Smartphone, Crown, Lock, ShieldCheck } from 'lucide-react';
import Alert from '../../../components/ui/Alert';
import Button from '../../../components/ui/Button';
import { purchaseMembership, startBkashCheckout } from '../services/premiumApi';
import { input, label, pill, tabButton, taka } from './f3ui';

const INTEREST_LABELS = {
  beaches: 'Beaches',
  food: 'Food & Seafood',
  adventure: 'Adventure',
  relaxation: 'Relaxation',
  culture: 'Culture',
  family: 'Family fun',
  photography: 'Photography',
};

const formatCardNumber = (v) =>
  v
    .replace(/\D/g, '')
    .slice(0, 19)
    .replace(/(\d{4})(?=\d)/g, '$1 ');

const formatExpiry = (v) => {
  const d = v.replace(/\D/g, '').slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
};

export default function PremiumCheckoutModal({ plan, currentPlan, interests = [], bkash, onClose, onSuccess }) {
  const [method, setMethod] = useState('bkash');
  const [card, setCard] = useState({ number: '', expiry: '', cvc: '', name: '' });
  const [wallet, setWallet] = useState({ phone: '', pin: '' });
  const [selectedInterests, setSelectedInterests] = useState(['beaches', 'food']);
  const [budget, setBudget] = useState('moderate');
  const [travelStyle, setTravelStyle] = useState('couple');
  const [autoRenew, setAutoRenew] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const isRenewal = currentPlan?.id === plan.id;
  const isUpgrade = currentPlan && !isRenewal;

  const toggleInterest = (id) =>
    setSelectedInterests((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (method === 'bkash') {
        const res = await startBkashCheckout({
          plan: plan.id,
          preferences: currentPlan ? undefined : { interests: selectedInterests, budget, travelStyle },
          autoRenew,
        });
        if (res?.bkashURL) {
          // Hand over to bKash's own payment page (wallet number → OTP → PIN).
          window.location.href = res.bkashURL;
          return;
        }
        onSuccess(res); // upgrade fully covered by credit — nothing to pay
        return;
      }
      const res = await purchaseMembership({
        plan: plan.id,
        paymentMethod: method,
        ...(method === 'card' ? { card } : { wallet }),
        preferences: currentPlan ? undefined : { interests: selectedInterests, budget, travelStyle },
        autoRenew,
      });
      onSuccess(res);
    } catch (err) {
      setError(err.message || 'Payment failed.');
      setSubmitting(false);
    }
  };

  return (
    <div
      onClick={onClose}
      style={{ position: 'fixed', inset: 0, zIndex: 500, background: 'rgba(2,6,12,0.75)', backdropFilter: 'blur(6px)', display: 'grid', placeItems: 'center', padding: '1rem' }}
    >
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
        style={{
          width: '100%',
          maxWidth: '520px',
          maxHeight: '92vh',
          overflowY: 'auto',
          background: '#0f1d2e',
          border: `1px solid ${plan.color}66`,
          borderRadius: '22px',
          padding: '1.6rem',
          boxShadow: '0 30px 80px rgba(0,0,0,0.6)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
          <div>
            <span style={pill(plan.color)}>
              <Crown size={12} /> {isUpgrade ? 'Upgrade' : isRenewal ? 'Renew' : 'Subscribe'}
            </span>
            <h3 style={{ margin: '0.5rem 0 0.2rem', color: '#fff', fontSize: '1.35rem', fontFamily: 'var(--font-heading)' }}>
              SafetyBeach Premium {plan.name}
            </h3>
            <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.88rem' }}>
              {taka(plan.price)} {plan.billingLabel} · {plan.durationDays} days
              {isUpgrade && ' · unused days of your current plan are credited'}
            </p>
          </div>
          <button type="button" onClick={onClose} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}>
            <X size={20} />
          </button>
        </div>

        <Alert type="danger" message={error} onClose={() => setError('')} />

        {!currentPlan && (
          <div style={{ marginBottom: '1.1rem' }}>
            <label style={label}>Your travel interests (for AI recommendations)</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '0.75rem' }}>
              {(interests.length ? interests : Object.keys(INTEREST_LABELS)).map((id) => (
                <button key={id} type="button" onClick={() => toggleInterest(id)} style={tabButton(selectedInterests.includes(id), plan.color)}>
                  {INTEREST_LABELS[id] || id}
                </button>
              ))}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div>
                <label style={label}>Budget</label>
                <select value={budget} onChange={(e) => setBudget(e.target.value)} style={input}>
                  <option value="budget">Budget</option>
                  <option value="moderate">Moderate</option>
                  <option value="luxury">Luxury</option>
                </select>
              </div>
              <div>
                <label style={label}>Travelling as</label>
                <select value={travelStyle} onChange={(e) => setTravelStyle(e.target.value)} style={input}>
                  <option value="solo">Solo</option>
                  <option value="couple">Couple</option>
                  <option value="family">Family</option>
                  <option value="group">Group</option>
                </select>
              </div>
            </div>
          </div>
        )}

        <label style={label}>Payment method</label>
        <div style={{ display: 'flex', gap: '0.4rem', marginBottom: '0.9rem' }}>
          <button type="button" onClick={() => setMethod('bkash')} style={tabButton(method === 'bkash', '#e2136e')}>
            <Smartphone size={14} /> bKash
          </button>
          <button type="button" onClick={() => setMethod('card')} style={tabButton(method === 'card')}>
            <CreditCard size={14} /> Card (demo)
          </button>
          <button type="button" onClick={() => setMethod('nagad')} style={tabButton(method === 'nagad', '#f97316')}>
            <Smartphone size={14} /> Nagad (demo)
          </button>
        </div>

        {method === 'bkash' ? (
          <div style={{ padding: '0.85rem 1rem', borderRadius: 12, background: 'rgba(226,19,110,0.1)', border: '1px solid rgba(226,19,110,0.35)', color: '#f9a8d4', fontSize: '0.84rem', lineHeight: 1.55, marginBottom: '0.9rem' }}>
            You will be taken to the official <strong>bKash payment page</strong> to enter your bKash number, OTP and PIN. The money is deducted only after you confirm there,
            and you come back here automatically.
            {bkash && !bkash.configured && (
              <div style={{ marginTop: '0.5rem', color: '#fca5a5' }}>⚠️ bKash credentials are not set on the server yet (see backend/.env).</div>
            )}
            {bkash?.configured && bkash.mode === 'sandbox' && (
              <div style={{ marginTop: '0.5rem', color: '#fcd34d' }}>Sandbox mode: use a bKash test wallet — real money is not moved.</div>
            )}
          </div>
        ) : method === 'card' ? (
          <div style={{ display: 'grid', gap: '0.7rem', marginBottom: '0.9rem' }}>
            <input
              style={input}
              placeholder="Card number"
              inputMode="numeric"
              autoComplete="cc-number"
              value={card.number}
              onChange={(e) => setCard({ ...card, number: formatCardNumber(e.target.value) })}
              required
            />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.7rem' }}>
              <input
                style={input}
                placeholder="MM/YY"
                autoComplete="cc-exp"
                value={card.expiry}
                onChange={(e) => setCard({ ...card, expiry: formatExpiry(e.target.value) })}
                required
              />
              <input
                style={input}
                placeholder="CVC"
                inputMode="numeric"
                autoComplete="cc-csc"
                value={card.cvc}
                onChange={(e) => setCard({ ...card, cvc: e.target.value.replace(/\D/g, '').slice(0, 4) })}
                required
              />
            </div>
            <input style={input} placeholder="Name on card" autoComplete="cc-name" value={card.name} onChange={(e) => setCard({ ...card, name: e.target.value })} required />
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr', gap: '0.7rem', marginBottom: '0.9rem' }}>
            <input style={input} placeholder="Wallet number (01XXXXXXXXX)" value={wallet.phone} onChange={(e) => setWallet({ ...wallet, phone: e.target.value })} required />
            <input
              style={input}
              type="password"
              placeholder="PIN"
              inputMode="numeric"
              value={wallet.pin}
              onChange={(e) => setWallet({ ...wallet, pin: e.target.value.replace(/\D/g, '').slice(0, 5) })}
              required
            />
          </div>
        )}

        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.86rem', marginBottom: '1rem', cursor: 'pointer' }}>
          <input type="checkbox" checked={autoRenew} onChange={(e) => setAutoRenew(e.target.checked)} /> Auto-renew when my plan ends
        </label>

        <div style={{ display: 'grid' }}>
          <Button type="submit" variant="primary" icon={Lock} loading={submitting} disabled={submitting}>
            {submitting
              ? method === 'bkash'
                ? 'Opening bKash…'
                : 'Processing payment…'
              : `${method === 'bkash' ? 'Pay with bKash' : 'Pay (demo)'} ${isUpgrade ? '— unused days credited' : taka(plan.price)}`}
          </Button>
        </div>

        <p style={{ margin: '0.8rem 0 0', fontSize: '0.74rem', color: 'var(--text-dim)', lineHeight: 1.5 }}>
          <ShieldCheck size={12} style={{ verticalAlign: 'middle' }} /> bKash is processed by bKash itself; SafetyBeach never sees your PIN. Card and Nagad are demo-only
          (no money moves): test card 4242 4242 4242 4242, any future expiry, any CVC. Cancelling your membership refunds the amount you paid immediately.
        </p>
      </form>
    </div>
  );
}
