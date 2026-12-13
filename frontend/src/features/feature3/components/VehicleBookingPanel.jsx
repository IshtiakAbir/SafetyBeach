import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Car,
  Bike,
  Bus,
  Ship,
  Truck,
  Navigation,
  MapPin,
  CalendarDays,
  Clock,
  Users,
  Phone,
  Crown,
  Zap,
  XCircle,
  RefreshCw,
  ArrowRightLeft,
  LocateFixed,
  CheckCircle2,
  Route,
  Ticket,
  Moon,
  History,
} from 'lucide-react';
import Alert from '../../../components/ui/Alert';
import Button from '../../../components/ui/Button';
import Loader from '../../../components/ui/Loader';
import {
  fetchBookingLocations,
  fetchFareQuote,
  createVehicleBooking,
  fetchMyBookings,
  cancelVehicleBooking,
} from '../services/vehicleApi';
import {
  panel,
  label,
  input,
  sectionTitle,
  pill,
  tabButton,
  taka,
  todayBD,
  defaultPickupDate,
  defaultPickupTime,
  STATUS_COLORS,
} from './f3ui';

const ICONS = { Car, Bike, Bus, Ship, Truck, Navigation };
const BD_PHONE_REGEX = /^(?:\+?880|0)1[3-9]\d{8}$/;
const POLL_MS = 5000; // check every 5s so the ~30s driver confirmation appears promptly

const fmtTime = (d) =>
  new Date(d).toLocaleString([], { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

const BOOKING_TABS = [
  { id: 'active', label: 'My Bookings' },
  { id: 'cancelled', label: 'Cancellation History' },
];

const DEFAULT_REASONS = [
  'Change of travel plans',
  'Booked by mistake',
  'Found another ride',
  'Wrong pickup time or location',
  'Driver is taking too long',
  'Weather or safety concerns',
];

export default function VehicleBookingPanel({ onUpgrade, initialDestinationId = '' }) {
  const [points, setPoints] = useState([]);
  const [loadingPoints, setLoadingPoints] = useState(true);

  const [pickupId, setPickupId] = useState('');
  const [gpsPickup, setGpsPickup] = useState(null);
  const [destinationId, setDestinationId] = useState('');
  const [date, setDate] = useState(defaultPickupDate());
  const [time, setTime] = useState(defaultPickupTime());
  const [passengers, setPassengers] = useState(1);
  const [contactPhone, setContactPhone] = useState('');
  const [notes, setNotes] = useState('');

  const [quote, setQuote] = useState(null);
  const [quoting, setQuoting] = useState(false);
  const [selectedType, setSelectedType] = useState('');
  const [booking, setBooking] = useState(false);
  const [lastBooking, setLastBooking] = useState(null);

  const [bookings, setBookings] = useState([]);
  const [stats, setStats] = useState(null);
  const [bookingTab, setBookingTab] = useState('active');
  const [cancelReasons, setCancelReasons] = useState(DEFAULT_REASONS);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState(DEFAULT_REASONS[0]);
  const [cancelOther, setCancelOther] = useState('');
  const [cancelling, setCancelling] = useState(false);
  const [loadingBookings, setLoadingBookings] = useState(false);

  const [error, setError] = useState('');
  const [errorPlace, setErrorPlace] = useState('top'); // where to show the error: top | form | quote | list
  const [notice, setNotice] = useState('');
  const confirmRef = useRef(null);

  const showError = (msg, place = 'top') => {
    setError(msg);
    setErrorPlace(place);
  };

  const flash = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 4000);
  };

  useEffect(() => {
    (async () => {
      try {
        const res = await fetchBookingLocations();
        const pts = res?.data || [];
        setPoints(pts);
        const laboni = pts.find((p) => /laboni/i.test(p.name)) || pts[0];
        const preset = initialDestinationId && pts.find((p) => p.pointId === initialDestinationId);
        const inani = preset || pts.find((p) => /inani beach/i.test(p.name)) || pts[1];
        if (laboni && laboni.pointId !== inani?.pointId) setPickupId(laboni.pointId);
        else if (pts.length > 1) setPickupId(pts.find((p) => p.pointId !== inani?.pointId)?.pointId || '');
        if (inani) setDestinationId(inani.pointId);
      } catch (err) {
        showError(err.message || 'Unable to load pickup locations.', 'top');
      } finally {
        setLoadingPoints(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadBookings = useCallback(async (tab, { silent = false } = {}) => {
    try {
      if (!silent) setLoadingBookings(true);
      const res = await fetchMyBookings(tab);
      setBookings(res?.data || []);
      setStats(res?.stats || null);
      if (res?.cancellationReasons?.length) setCancelReasons(res.cancellationReasons);
    } catch (err) {
      showError(err.message || 'Unable to load your bookings.', 'list');
    } finally {
      setLoadingBookings(false);
    }
  }, []);

  useEffect(() => {
    loadBookings(bookingTab);
  }, [bookingTab, loadBookings]);

  // While any booking is waiting for a driver, refresh quietly so the status flips to "confirmed" on its own.
  const hasPending = bookings.some((b) => b.status === 'pending');
  useEffect(() => {
    if (!hasPending) return undefined;
    const id = setInterval(() => loadBookings(bookingTab, { silent: true }), POLL_MS);
    return () => clearInterval(id);
  }, [hasPending, bookingTab, loadBookings]);

  // Any change to the trip invalidates the current quote.
  useEffect(() => {
    setQuote(null);
    setSelectedType('');
  }, [pickupId, gpsPickup, destinationId, date, time]);

  const groupedPoints = useMemo(() => {
    const groups = {};
    for (const pt of points) {
      (groups[pt.category || 'Other'] ||= []).push(pt);
    }
    return groups;
  }, [points]);

  const pickupPayload = gpsPickup ? { pickupCoords: gpsPickup } : { pickupId };

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      showError('Geolocation is not available in this browser.', 'form');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsPickup({
          name: 'My Current Location',
          category: 'GPS Pin',
          latitude: Number(pos.coords.latitude.toFixed(6)),
          longitude: Number(pos.coords.longitude.toFixed(6)),
        });
        flash('Your GPS location will be used as the pickup point.');
      },
      () => showError('Could not read your location. Please choose a pickup point from the list.', 'form'),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSwap = () => {
    if (gpsPickup) {
      showError('Choose a named pickup point before swapping.', 'form');
      return;
    }
    setPickupId(destinationId);
    setDestinationId(pickupId);
  };

  const handleGetQuote = async (e) => {
    e?.preventDefault();
    setError('');
    setLastBooking(null);
    if ((!pickupId && !gpsPickup) || !destinationId) {
      showError('Please choose both a pickup location and a destination.', 'form');
      return;
    }
    setQuoting(true);
    try {
      const res = await fetchFareQuote({ ...pickupPayload, destinationId, date, time });
      setQuote(res?.data || null);
      const firstAvailable = res?.data?.quotes?.find((q) => q.availability.available);
      setSelectedType(firstAvailable?.vehicleType || '');
    } catch (err) {
      showError(err.message || 'Could not get fare quotes.', 'form');
    } finally {
      setQuoting(false);
    }
  };

  const selectedQuote = quote?.quotes?.find((q) => q.vehicleType === selectedType);

  const handleBook = async () => {
    if (!selectedQuote) return;
    setError('');
    if (Number(passengers) < 1 || Number(passengers) > selectedQuote.seats) {
      showError(`${selectedQuote.label} carries 1 to ${selectedQuote.seats} passengers. Change the passenger count on the left.`, 'quote');
      return;
    }
    if (!BD_PHONE_REGEX.test(String(contactPhone).replace(/[\s-]/g, ''))) {
      showError('Enter a valid Bangladeshi mobile number in "Contact number" (e.g. 01712345678) before confirming.', 'quote');
      return;
    }
    setBooking(true);
    try {
      const res = await createVehicleBooking({
        vehicleType: selectedType,
        ...pickupPayload,
        destinationId,
        date,
        time,
        passengers: Number(passengers),
        contactPhone,
        notes,
      });
      setLastBooking(res?.data || null);
      flash(res?.message || 'Booking created.');
      setTimeout(() => confirmRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 100);
      setQuote(null);
      setNotes('');
      setBookingTab('active');
      loadBookings('active');
    } catch (err) {
      showError(err.message || 'Booking failed.', 'quote');
      if (err?.data?.code === 'PRIORITY_ONLY' || err?.data?.code === 'FULLY_BOOKED') handleGetQuote();
    } finally {
      setBooking(false);
    }
  };

  const openCancel = (b) => {
    setCancelTarget(b);
    setCancelReason(cancelReasons[0]);
    setCancelOther('');
  };

  const confirmCancel = async () => {
    const reason = cancelReason === 'Other' ? cancelOther.trim() : cancelReason;
    if (reason.length < 3) {
      showError('Please type a reason for cancelling.', 'list');
      return;
    }
    setCancelling(true);
    try {
      const res = await cancelVehicleBooking(cancelTarget._id, reason);
      setCancelTarget(null);
      if (lastBooking?._id === cancelTarget._id) setLastBooking(null);
      flash(`${res?.message || 'Booking cancelled.'} It has moved to Cancellation History.`);
      loadBookings(bookingTab);
    } catch (err) {
      showError(err.message || 'Could not cancel booking.', 'list');
    } finally {
      setCancelling(false);
    }
  };

  if (loadingPoints) return <Loader message="Loading pickup locations..." />;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {errorPlace === 'top' && <Alert type="danger" message={error} onClose={() => setError('')} />}
      <Alert type="success" message={notice} onClose={() => setNotice('')} />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1.5rem', alignItems: 'start' }}>
        {/* ─── Booking Form ─── */}
        <form onSubmit={handleGetQuote} style={panel}>
          <h2 style={sectionTitle}>
            <Car size={20} color="#38bdf8" /> Book a Vehicle
          </h2>

          <label style={label}>Pickup location</label>
          <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.9rem' }}>
            {gpsPickup ? (
              <div style={{ ...input, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span>
                  <LocateFixed size={14} style={{ verticalAlign: 'middle' }} /> My GPS location ({gpsPickup.latitude}, {gpsPickup.longitude})
                </span>
                <button type="button" onClick={() => setGpsPickup(null)} style={{ background: 'none', border: 'none', color: '#f87171', cursor: 'pointer' }}>
                  <XCircle size={16} />
                </button>
              </div>
            ) : (
              <select value={pickupId} onChange={(e) => setPickupId(e.target.value)} style={input} required>
                <option value="">Select pickup point…</option>
                {Object.entries(groupedPoints).map(([cat, pts]) => (
                  <optgroup key={cat} label={cat}>
                    {pts.map((p) => (
                      <option key={p.pointId} value={p.pointId}>
                        {p.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            )}
            <Button type="button" variant="secondary" size="sm" icon={LocateFixed} onClick={handleUseGps} title="Use my GPS location">
              GPS
            </Button>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', margin: '-0.4rem 0 0.4rem' }}>
            <button type="button" onClick={handleSwap} style={{ ...pill('#94a3b8'), cursor: 'pointer', background: 'transparent' }}>
              <ArrowRightLeft size={12} /> Swap
            </button>
          </div>

          <label style={label}>Destination</label>
          <select value={destinationId} onChange={(e) => setDestinationId(e.target.value)} style={{ ...input, marginBottom: '0.9rem' }} required>
            <option value="">Select destination…</option>
            {Object.entries(groupedPoints).map(([cat, pts]) => (
              <optgroup key={cat} label={cat}>
                {pts.map((p) => (
                  <option key={p.pointId} value={p.pointId}>
                    {p.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.9rem' }}>
            <div>
              <label style={label}>
                <CalendarDays size={12} style={{ verticalAlign: 'middle' }} /> Date
              </label>
              <input type="date" value={date} min={todayBD()} max={todayBD(60)} onChange={(e) => setDate(e.target.value)} style={input} required />
            </div>
            <div>
              <label style={label}>
                <Clock size={12} style={{ verticalAlign: 'middle' }} /> Time
              </label>
              <input type="time" value={time} onChange={(e) => setTime(e.target.value)} style={input} required />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.6fr', gap: '0.75rem', marginBottom: '0.9rem' }}>
            <div>
              <label style={label}>
                <Users size={12} style={{ verticalAlign: 'middle' }} /> Passengers
              </label>
              <input type="number" min={1} max={25} value={passengers} onChange={(e) => setPassengers(e.target.value)} style={input} />
            </div>
            <div>
              <label style={label}>
                <Phone size={12} style={{ verticalAlign: 'middle' }} /> Contact number
              </label>
              <input type="tel" placeholder="01712345678" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} style={input} />
            </div>
          </div>

          <label style={label}>Notes for driver (optional)</label>
          <input
            type="text"
            maxLength={300}
            placeholder="e.g. Waiting at hotel lobby, 2 large suitcases"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            style={{ ...input, marginBottom: '1.1rem' }}
          />

          {errorPlace === 'form' && <Alert type="danger" message={error} onClose={() => setError('')} />}
          <div style={{ display: 'grid' }}>
            <Button type="submit" variant="primary" icon={Route} loading={quoting} disabled={quoting}>
              {quoting ? 'Checking routes & fares…' : 'See vehicles & fares'}
            </Button>
          </div>
          <p style={{ margin: '0.6rem 0 0', fontSize: '0.75rem', color: 'var(--text-dim)' }}>
            Pickup must be at least 30 minutes from now. Rides between 10 PM and 6 AM include a 20% night surcharge.
          </p>
        </form>

        {/* ─── Quotes ─── */}
        <div style={panel}>
          <h2 style={sectionTitle}>
            <Ticket size={20} color="#a78bfa" /> Choose Your Vehicle
          </h2>

          {!quote && !lastBooking && (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: 1.6 }}>
              Pick your route, date and time, then press <strong>See vehicles &amp; fares</strong>. We calculate the real road distance with the OSRM routing service and show the fare, travel time and availability for each vehicle type.
            </p>
          )}

          {lastBooking && (
            <div ref={confirmRef}>
              <BookingConfirmation booking={lastBooking} />
            </div>
          )}

          {quote && (
            <>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1rem' }}>
                <span style={pill('#38bdf8')}>
                  <MapPin size={12} /> {quote.pickup.name} → {quote.destination.name}
                </span>
                {quote.roadRoute && (
                  <span style={pill('#10b981')}>
                    <Route size={12} /> {quote.roadRoute.distanceKm} km by road
                  </span>
                )}
                <span style={pill(quote.roadRoute?.source === 'osrm' ? '#10b981' : '#f59e0b')}>{quote.externalApi}</span>
              </div>

              {quote.isPremium ? (
                <div style={{ ...pill('#fbbf24'), marginBottom: '1rem', padding: '0.45rem 0.8rem' }}>
                  <Crown size={13} /> Premium: {quote.vehicleDiscountPct}% off + priority booking with instant driver
                </div>
              ) : (
                <button
                  type="button"
                  onClick={onUpgrade}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    padding: '0.75rem 1rem',
                    marginBottom: '1rem',
                    borderRadius: '12px',
                    border: '1px dashed rgba(251,191,36,0.5)',
                    background: 'rgba(251,191,36,0.08)',
                    color: '#fcd34d',
                    fontSize: '0.84rem',
                    cursor: 'pointer',
                  }}
                >
                  <Crown size={14} style={{ verticalAlign: 'middle' }} /> Go Premium for up to 15% off every ride, priority booking in busy hours and instant driver assignment →
                </button>
              )}

              {quote.quotes.length === 0 && <p style={{ color: 'var(--text-muted)' }}>No vehicle types are available on this route.</p>}

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', maxHeight: '470px', overflowY: 'auto', paddingRight: '0.25rem' }}>
                {quote.quotes.map((q) => {
                  const Icon = ICONS[q.icon] || Car;
                  const active = selectedType === q.vehicleType;
                  const disabled = !q.availability.available;
                  return (
                    <button
                      key={q.vehicleType}
                      type="button"
                      disabled={disabled}
                      onClick={() => setSelectedType(q.vehicleType)}
                      style={{
                        display: 'flex',
                        gap: '0.85rem',
                        alignItems: 'center',
                        textAlign: 'left',
                        padding: '0.85rem 1rem',
                        borderRadius: '14px',
                        border: active ? '1px solid #38bdf8' : '1px solid rgba(255,255,255,0.08)',
                        background: active ? 'rgba(2,132,199,0.18)' : 'rgba(255,255,255,0.03)',
                        color: '#fff',
                        cursor: disabled ? 'not-allowed' : 'pointer',
                        opacity: disabled ? 0.5 : 1,
                      }}
                    >
                      <div style={{ width: 42, height: 42, borderRadius: 12, background: 'rgba(56,189,248,0.15)', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                        <Icon size={20} color="#38bdf8" />
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>
                          {q.label} <span style={{ color: 'var(--text-dim)', fontWeight: 500 }}>· {q.seats} seats</span>
                        </div>
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: 2 }}>
                          {q.route.distanceKm} km · {q.route.durationFormatted}
                          {q.fare.nightSurcharge > 0 && (
                            <span style={{ color: '#a5b4fc' }}>
                              {' '}
                              · <Moon size={10} /> night +{taka(q.fare.nightSurcharge)}
                            </span>
                          )}
                        </div>
                        <div style={{ marginTop: 4 }}>
                          {disabled ? (
                            <span style={pill('#ef4444')}>{q.availability.onlyPriorityLeft ? 'Premium priority only' : 'Fully booked'}</span>
                          ) : q.availability.onlyPriorityLeft ? (
                            <span style={pill('#fbbf24')}>
                              <Zap size={11} /> Priority slot reserved for you
                            </span>
                          ) : (
                            <span style={pill('#10b981')}>{q.availability.vehiclesLeft} available</span>
                          )}
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        {q.fare.premiumDiscount > 0 && (
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', textDecoration: 'line-through' }}>{taka(q.fare.subtotal)}</div>
                        )}
                        <div style={{ fontWeight: 800, fontSize: '1.1rem', color: '#fff' }}>{taka(q.fare.total)}</div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {selectedQuote && (
                <div style={{ marginTop: '1rem', padding: '1rem', borderRadius: '14px', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
                  <FareRow label="Base fare" value={taka(selectedQuote.fare.baseFare)} />
                  <FareRow label={`Distance (${selectedQuote.route.distanceKm} km)`} value={taka(selectedQuote.fare.distanceFare)} />
                  <FareRow label={`Time (${selectedQuote.route.durationFormatted})`} value={taka(selectedQuote.fare.timeFare)} />
                  {selectedQuote.fare.minimumApplied && <FareRow label="Minimum fare applied" value="✓" />}
                  {selectedQuote.fare.nightSurcharge > 0 && <FareRow label="Night surcharge (20%)" value={taka(selectedQuote.fare.nightSurcharge)} />}
                  {selectedQuote.fare.premiumDiscount > 0 && (
                    <FareRow label={`Premium discount (${selectedQuote.fare.premiumDiscountPct}%)`} value={`−${taka(selectedQuote.fare.premiumDiscount)}`} color="#fbbf24" />
                  )}
                  <div style={{ borderTop: '1px solid rgba(255,255,255,0.1)', margin: '0.5rem 0' }} />
                  <FareRow label="Total (pay driver in cash or bKash)" value={taka(selectedQuote.fare.total)} bold />
                  {errorPlace === 'quote' && (
                    <div style={{ marginTop: '0.75rem' }}>
                      <Alert type="danger" message={error} onClose={() => setError('')} />
                    </div>
                  )}
                  <div style={{ display: 'grid', marginTop: '0.75rem' }}>
                    <Button variant="primary" icon={CheckCircle2} loading={booking} disabled={booking} onClick={handleBook}>
                      {booking ? 'Booking…' : `Confirm ${selectedQuote.label}`}
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* ─── My Bookings ─── */}
      <div style={panel}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
          <h2 style={{ ...sectionTitle, margin: 0 }}>
            <Ticket size={20} color="#10b981" /> My Vehicle Bookings
          </h2>
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
            {BOOKING_TABS.map((t) => (
              <button key={t.id} type="button" onClick={() => setBookingTab(t.id)} style={tabButton(bookingTab === t.id)}>
                {t.label}
              </button>
            ))}
            <Button variant="ghost" size="sm" icon={RefreshCw} onClick={() => loadBookings(bookingTab)}>
              Refresh
            </Button>
          </div>
        </div>

        {errorPlace === 'list' && <Alert type="danger" message={error} onClose={() => setError('')} />}
        {hasPending && (
          <p style={{ margin: '0 0 0.75rem', fontSize: '0.8rem', color: '#fcd34d' }}>
            A booking is waiting for a driver — it will be confirmed within about 30 seconds. This list updates automatically.
          </p>
        )}
        {stats && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '0.75rem', marginBottom: '1rem' }}>
            <Stat label="Total bookings" value={stats.totalBookings} />
            <Stat label="Active" value={stats.active ?? 0} />
            <Stat label="Cancelled" value={stats.cancelled ?? 0} color="#f87171" />
            <Stat label="Total spent" value={taka(stats.totalSpent)} />
            <Stat label="Premium savings" value={taka(stats.totalSaved)} color="#fbbf24" />
          </div>
        )}

        {loadingBookings ? (
          <Loader message="Loading bookings..." />
        ) : bookings.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            {bookingTab === 'cancelled' ? 'You have not cancelled any bookings.' : 'No active bookings. Book a vehicle above.'}
          </p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '0.9rem' }}>
            {bookings.map((b) => (
              <div key={b._id} style={{ padding: '1rem', borderRadius: '14px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem', gap: '0.5rem' }}>
                  <strong style={{ color: '#fff', fontSize: '0.88rem' }}>{b.bookingRef}</strong>
                  <div style={{ display: 'flex', gap: '0.35rem' }}>
                    {b.isPriority && (
                      <span style={pill('#fbbf24')}>
                        <Crown size={11} /> Priority
                      </span>
                    )}
                    <span style={pill(STATUS_COLORS[b.status])}>{b.status}</span>
                  </div>
                </div>
                <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                  <div>
                    <strong style={{ color: '#fff' }}>{b.vehicleLabel}</strong> · {b.passengers} pax
                  </div>
                  <div>
                    <MapPin size={12} style={{ verticalAlign: 'middle' }} /> {b.pickup.name} → {b.destination.name}
                  </div>
                  <div>
                    <CalendarDays size={12} style={{ verticalAlign: 'middle' }} /> {b.pickupDate} at {b.pickupTime} · {b.route.distanceKm} km
                  </div>
                  {b.driver?.name ? (
                    <div>
                      <Car size={12} style={{ verticalAlign: 'middle' }} /> {b.driver.name} · {b.driver.phone} · {b.driver.vehiclePlate}
                    </div>
                  ) : (
                    b.status === 'pending' && <div style={{ color: '#fcd34d' }}>Assigning a driver… (about 30 seconds)</div>
                  )}
                </div>
                {b.status === 'cancelled' && (
                  <div style={{ marginTop: '0.6rem', padding: '0.6rem 0.75rem', borderRadius: 10, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.3)', fontSize: '0.8rem', color: '#fca5a5', lineHeight: 1.55 }}>
                    <strong>Cancelled</strong>
                    {b.cancelledAt ? ` on ${fmtTime(b.cancelledAt)}` : ''}
                    {b.cancelledBy ? ` by ${b.cancelledBy}` : ''}
                    <br />
                    Reason: {b.cancellationReason || 'Not given'}
                    <br />
                    {b.fare.cancellationFee > 0 ? `Late cancellation fee: ${taka(b.fare.cancellationFee)}` : 'No cancellation fee'}
                  </div>
                )}
                <StatusTimeline history={b.statusHistory} />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.65rem' }}>
                  <span style={{ fontWeight: 800, color: '#fff' }}>
                    {taka(b.fare.total)}
                    {b.fare.cancellationFee > 0 && <span style={{ fontSize: '0.75rem', color: '#f87171' }}> (fee {taka(b.fare.cancellationFee)})</span>}
                  </span>
                  {['pending', 'confirmed'].includes(b.status) && (
                    <Button variant="ghost" size="sm" icon={XCircle} onClick={() => openCancel(b)}>
                      Cancel
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {cancelTarget && (
        <div
          onClick={() => !cancelling && setCancelTarget(null)}
          style={{ position: 'fixed', inset: 0, zIndex: 500, background: 'rgba(2,6,12,0.75)', backdropFilter: 'blur(6px)', display: 'grid', placeItems: 'center', padding: '1rem' }}
        >
          <div onClick={(e) => e.stopPropagation()} style={{ ...panel, width: '100%', maxWidth: 460, background: '#0f1d2e', borderColor: 'rgba(239,68,68,0.45)' }}>
            <h3 style={sectionTitle}>
              <XCircle size={19} color="#f87171" /> Cancel booking {cancelTarget.bookingRef}?
            </h3>
            <p style={{ margin: '0 0 0.9rem', color: 'var(--text-secondary)', fontSize: '0.86rem' }}>
              {cancelTarget.vehicleLabel} · {cancelTarget.pickup.name} → {cancelTarget.destination.name} · {cancelTarget.pickupDate} at {cancelTarget.pickupTime}
            </p>
            <label style={label}>Why are you cancelling?</label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', marginBottom: '0.8rem' }}>
              {[...cancelReasons, 'Other'].map((r) => (
                <label key={r} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', fontSize: '0.86rem', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                  <input type="radio" name="cancel-reason" checked={cancelReason === r} onChange={() => setCancelReason(r)} /> {r}
                </label>
              ))}
            </div>
            {cancelReason === 'Other' && (
              <input
                style={{ ...input, marginBottom: '0.8rem' }}
                maxLength={200}
                placeholder="Type your reason"
                value={cancelOther}
                onChange={(e) => setCancelOther(e.target.value)}
                autoFocus
              />
            )}
            <p style={{ margin: '0 0 1rem', fontSize: '0.76rem', color: 'var(--text-dim)' }}>
              Cancelling less than 2 hours before pickup costs 20% of the fare (free for Voyager and higher Premium plans).
            </p>
            <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'flex-end' }}>
              <Button variant="ghost" onClick={() => setCancelTarget(null)} disabled={cancelling}>
                Keep booking
              </Button>
              <Button variant="primary" icon={XCircle} onClick={confirmCancel} loading={cancelling} disabled={cancelling}>
                Cancel booking
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatusTimeline({ history = [] }) {
  if (!history.length) return null;
  return (
    <div style={{ marginTop: '0.7rem', paddingTop: '0.6rem', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.35rem' }}>
        <History size={11} style={{ verticalAlign: 'middle' }} /> Status history
      </div>
      {history.map((h, i) => (
        <div key={`${h.status}-${i}`} style={{ display: 'flex', gap: '0.55rem', alignItems: 'flex-start', fontSize: '0.78rem', marginBottom: '0.25rem' }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', marginTop: 5, flexShrink: 0, background: STATUS_COLORS[h.status] || '#94a3b8' }} />
          <span style={{ color: 'var(--text-secondary)' }}>
            <strong style={{ color: STATUS_COLORS[h.status] || '#fff', textTransform: 'capitalize' }}>{h.status}</strong>
            {h.at ? ` · ${fmtTime(h.at)}` : ''}
            {h.by ? (
              <>
                {' '}· by <span style={{ color: '#fff' }}>{h.by}</span>
              </>
            ) : null}
            {h.note ? <div style={{ color: 'var(--text-dim)' }}>{h.note}</div> : null}
          </span>
        </div>
      ))}
    </div>
  );
}

function FareRow({ label: text, value, bold, color }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: bold ? '0.95rem' : '0.84rem', fontWeight: bold ? 800 : 500, color: color || (bold ? '#fff' : 'var(--text-secondary)'), padding: '0.15rem 0' }}>
      <span>{text}</span>
      <span>{value}</span>
    </div>
  );
}

function Stat({ label: text, value, color = '#fff' }) {
  return (
    <div style={{ padding: '0.75rem 0.9rem', borderRadius: '12px', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }}>
      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{text}</div>
      <div style={{ fontSize: '1.2rem', fontWeight: 800, color }}>{value}</div>
    </div>
  );
}

function BookingConfirmation({ booking }) {
  return (
    <div style={{ padding: '1.1rem', borderRadius: '14px', background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.35)', marginBottom: '1rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#34d399', fontWeight: 800, marginBottom: '0.5rem' }}>
        <CheckCircle2 size={18} /> {booking.status === 'confirmed' ? 'Booking confirmed' : 'Booking received'} — {booking.bookingRef}
      </div>
      <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
        {booking.vehicleLabel} from <strong>{booking.pickup.name}</strong> to <strong>{booking.destination.name}</strong> on {booking.pickupDate} at {booking.pickupTime}.
        <br />
        {booking.driver?.name
          ? `Driver: ${booking.driver.name} (${booking.driver.phone}), ${booking.driver.vehiclePlate}.`
          : 'A driver will be assigned within about 30 seconds — watch My Bookings below.'}
        <br />
        Fare: <strong style={{ color: '#fff' }}>{taka(booking.fare.total)}</strong>
      </div>
    </div>
  );
}
