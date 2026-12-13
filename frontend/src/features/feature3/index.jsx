import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  LifeBuoy,
  ArrowLeft,
  Search,
  Plus,
  PhoneCall,
  CheckCircle2,
  ShieldAlert,
  Waves,
  ClipboardCheck,
  AlertTriangle,
  Route,
  Car,
  Crown,
} from 'lucide-react';
import { SERVICES } from '../../config/services';
import { useAuth } from '../../auth/AuthContext';
import Alert from '../../components/ui/Alert';
import Loader from '../../components/ui/Loader';
import Button from '../../components/ui/Button';
import SafetyGuideCard, { buildTipKey } from './components/SafetyGuideCard';
import GuideDetailModal from './components/GuideDetailModal';
import EmergencyContactsPanel from './components/EmergencyContactsPanel';
import CreateGuideModal from './components/CreateGuideModal';
import TravelCalculatorPanel from './components/TravelCalculatorPanel';
import VehicleBookingPanel from './components/VehicleBookingPanel';
import PremiumMembershipPanel from './components/PremiumMembershipPanel';
import {
  fetchSafetyGuides,
  fetchEmergencyContacts,
  fetchChecklistProgress,
  toggleChecklistTip,
  createSafetyGuide,
  deleteSafetyGuide,
} from './services/safetyApi';

const service = SERVICES.find((s) => s.id === 'feature3');

// Hero copy & switcher config for all four Feature 3 modules
const MODULES = {
  calculator: {
    label: 'Distance & Time Calculator',
    badge: 'Travel Distance & Journey Time Calculator',
    title: 'Plan Coastal Distances & Travel Times',
    description:
      'Calculate estimated distances, journey durations across transport modes, and discover nearby hotels, hospitals, transport hubs, and restaurants.',
    icon: Route,
    gradient: 'linear-gradient(135deg, #10b981, #059669)',
  },
  safety: {
    label: 'Safety Guide & Hotlines',
    badge: 'Beach Safety Guide',
    title: 'Enjoy the Beach, Stay Safe',
    description:
      'Essential emergency response instructions, swimming & rip-current precautions, pre-visit preparation checklist, and 24/7 lifeguard hotlines.',
    icon: LifeBuoy,
    gradient: 'linear-gradient(135deg, #0284c7, #06b6d4)',
  },
  booking: {
    label: 'Book a Vehicle',
    badge: 'Vehicle Booking System',
    title: 'Book Your Ride Along the Coast',
    description:
      'Choose a vehicle type, pickup location, destination, date and time. Real road distances come from the OSRM routing API, with live fares and availability.',
    icon: Car,
    gradient: 'linear-gradient(135deg, #6366f1, #38bdf8)',
  },
  premium: {
    label: 'Premium Membership',
    badge: 'Premium Membership',
    title: 'Unlock SafetyBeach Premium',
    description:
      'Personalized AI travel recommendations, special discounts on hotels and restaurants, priority vehicle booking, and exclusive premium travel services.',
    icon: Crown,
    gradient: 'linear-gradient(135deg, #f59e0b, #d97706)',
  },
};

const CATEGORY_TABS = [
  { id: 'all', label: 'All Guides', icon: LifeBuoy },
  { id: 'emergency', label: 'Emergency Instructions', icon: ShieldAlert },
  { id: 'swimming_precautions', label: 'Swimming Precautions', icon: Waves },
  { id: 'before_visiting', label: 'Before You Visit', icon: ClipboardCheck },
  { id: 'marine_wildlife', label: 'Marine Wildlife', icon: AlertTriangle },
];

export const Feature3Entry = () => {
  const { user } = useAuth();
  const [imgError, setImgError] = useState(false);
  const [activeModule, setActiveModule] = useState(() => {
    const m = new URLSearchParams(window.location.search).get('module');
    return ['calculator', 'safety', 'booking', 'premium'].includes(m) ? m : 'calculator';
  }); // 'calculator' | 'safety' | 'booking' | 'premium'
  const [bookingDestinationId, setBookingDestinationId] = useState('');
  const activeMeta = MODULES[activeModule];
  const ActiveIcon = activeMeta.icon;

  const [guides, setGuides] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [completedTips, setCompletedTips] = useState([]);

  const [activeCategory, setActiveCategory] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [selectedGuide, setSelectedGuide] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const loadSafetyData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const [guidesRes, contactsRes, checklistRes] = await Promise.all([
        fetchSafetyGuides(),
        fetchEmergencyContacts(),
        fetchChecklistProgress().catch(() => ({ completedTips: [] })),
      ]);
      setGuides(guidesRes?.data || []);
      setContacts(contactsRes?.data || []);
      setCompletedTips(checklistRes?.completedTips || []);
    } catch (err) {
      setError(
        err.message ||
          'Unable to load Beach Safety Guide data. Ensure backend and MongoDB Atlas are connected.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSafetyData();
  }, [loadSafetyData]);

  const filteredGuides = useMemo(() => {
    return guides.filter((guide) => {
      const matchesCat = activeCategory === 'all' || guide.category === activeCategory;
      if (!matchesCat) return false;
      if (!searchTerm.trim()) return true;
      const q = searchTerm.trim().toLowerCase();
      return (
        guide.title?.toLowerCase().includes(q) ||
        guide.subtitle?.toLowerCase().includes(q) ||
        guide.category?.toLowerCase().includes(q) ||
        (guide.tips || []).some((tip) => tip.toLowerCase().includes(q))
      );
    });
  }, [guides, activeCategory, searchTerm]);

  const preVisitStats = useMemo(() => {
    const preVisitGuides = guides.filter((g) => g.category === 'before_visiting');
    const allKeys = preVisitGuides.flatMap((g) => (g.tips || []).map((_, idx) => buildTipKey(g, idx)));
    const done = allKeys.filter((k) => completedTips.includes(k)).length;
    return { total: allKeys.length, done };
  }, [guides, completedTips]);

  const handleToggleTip = async (tipKey) => {
    const optimistic = completedTips.includes(tipKey)
      ? completedTips.filter((t) => t !== tipKey)
      : [...completedTips, tipKey];
    setCompletedTips(optimistic);

    try {
      const res = await toggleChecklistTip(tipKey);
      if (Array.isArray(res?.completedTips)) {
        setCompletedTips(res.completedTips);
      }
    } catch {
      setCompletedTips(completedTips);
      setError('Could not save checklist progress. Please check your connection.');
    }
  };

  const handleCreateGuide = async (payload) => {
    const res = await createSafetyGuide(payload);
    if (res?.data) {
      setGuides((prev) => [...prev, res.data]);
      setNotice('New safety guide published to MongoDB.');
      setTimeout(() => setNotice(''), 3500);
    } else {
      await loadSafetyData();
    }
  };

  const handleDeleteGuide = async (id) => {
    try {
      await deleteSafetyGuide(id);
      setGuides((prev) => prev.filter((g) => g.id !== id));
      setNotice('Custom safety guide removed.');
      setTimeout(() => setNotice(''), 3000);
    } catch (err) {
      setError(err.message || 'Unable to delete safety guide.');
    }
  };

  const scrollToEmergency = () => {
    setActiveModule('safety');
    setTimeout(() => {
      const el = document.getElementById('emergency-contacts');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const readinessPct =
    preVisitStats.total > 0 ? Math.round((preVisitStats.done / preVisitStats.total) * 100) : 0;

  return (
    <div style={{ minHeight: '100%' }}>
      {/* ─── Hero ─── */}
      <div style={{ position: 'relative', minHeight: '340px', overflow: 'hidden', display: 'flex', alignItems: 'flex-end' }}>
        {!imgError ? (
          <img
            src={service?.heroImage}
            alt="Beach Safety & Travel Calculator"
            loading="eager"
            onError={() => setImgError(true)}
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 45%' }}
          />
        ) : (
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(135deg, #0284c7, #10b981)' }} />
        )}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(to bottom, rgba(8,18,30,0.45) 0%, rgba(8,18,30,0.88) 85%, var(--bg-dark) 100%)',
          }}
        />

        <Link
          to="/dashboard"
          style={{
            position: 'absolute',
            top: '1.5rem',
            left: '1.5rem',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.45rem 1rem',
            background: 'rgba(0,0,0,0.45)',
            backdropFilter: 'blur(8px)',
            border: '1px solid rgba(255,255,255,0.18)',
            borderRadius: '100px',
            color: '#fff',
            textDecoration: 'none',
            fontSize: '0.82rem',
            fontWeight: '600',
            zIndex: 10,
          }}
        >
          <ArrowLeft size={14} />
          Back to Dashboard
        </Link>

        <div
          style={{
            position: 'relative',
            zIndex: 2,
            width: '100%',
            maxWidth: '1280px',
            margin: '0 auto',
            padding: '5rem 2rem 2rem',
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '1.5rem',
          }}
        >
          <div>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.35rem 0.9rem',
                borderRadius: '999px',
                background: 'rgba(16, 185, 129, 0.2)',
                border: '1px solid rgba(16, 185, 129, 0.4)',
                color: '#34d399',
                fontSize: '0.78rem',
                fontWeight: '700',
                textTransform: 'uppercase',
                letterSpacing: '0.07em',
                marginBottom: '0.85rem',
              }}
            >
              <ActiveIcon size={14} />
              {activeMeta.badge}
            </div>
            <h1
              style={{
                margin: '0 0 0.5rem',
                fontSize: 'clamp(1.8rem, 4vw, 2.8rem)',
                fontWeight: '800',
                color: '#fff',
                fontFamily: 'var(--font-heading)',
              }}
            >
              {activeMeta.title}
            </h1>
            <p style={{ margin: 0, fontSize: '0.98rem', color: 'rgba(255,255,255,0.74)', maxWidth: '620px', lineHeight: 1.6 }}>
              {activeMeta.description}
            </p>
          </div>

          {/* Module Switcher + Quick Actions */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.75rem' }}>
            <div
              style={{
                display: 'inline-flex',
                background: 'rgba(10, 20, 32, 0.85)',
                border: '1px solid rgba(255,255,255,0.14)',
                borderRadius: '14px',
                padding: '0.3rem',
                gap: '0.3rem',
                flexWrap: 'wrap',
              }}
            >
              {Object.entries(MODULES).map(([id, mod]) => {
                const Icon = mod.icon;
                const active = activeModule === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setActiveModule(id)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.45rem',
                      padding: '0.58rem 1rem',
                      borderRadius: '10px',
                      border: 'none',
                      background: active ? mod.gradient : 'transparent',
                      color: active ? '#fff' : '#cbd5e1',
                      fontWeight: '700',
                      fontSize: '0.85rem',
                      cursor: 'pointer',
                    }}
                  >
                    <Icon size={16} />
                    {mod.label}
                  </button>
                );
              })}
            </div>

            {activeModule === 'safety' && (
              <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
                <Button variant="danger" size="sm" icon={PhoneCall} onClick={scrollToEmergency}>
                  Emergency SOS Numbers
                </Button>
                <Button variant="primary" size="sm" icon={Plus} onClick={() => setShowCreateModal(true)}>
                  Add Safety Notice
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ─── Main Body ─── */}
      <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '1.5rem 2rem 5rem' }}>
        {activeModule === 'calculator' ? (
          <TravelCalculatorPanel />
        ) : activeModule === 'booking' ? (
          <VehicleBookingPanel
            initialDestinationId={bookingDestinationId}
            onUpgrade={() => setActiveModule('premium')}
          />
        ) : activeModule === 'premium' ? (
          <PremiumMembershipPanel
            onBookRide={(place) => {
              setBookingDestinationId(`loc_${place.id}`);
              setActiveModule('booking');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        ) : (
          <>
            <Alert type="danger" message={error} onClose={() => setError('')} />
            <Alert type="success" message={notice} onClose={() => setNotice('')} />

            {/* Pre-Visit Readiness Summary Bar */}
            {preVisitStats.total > 0 && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '1rem',
                  padding: '1.15rem 1.5rem',
                  borderRadius: '16px',
                  background: 'rgba(16, 185, 129, 0.1)',
                  border: '1px solid rgba(16, 185, 129, 0.28)',
                  marginBottom: '2rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
                  <CheckCircle2 size={24} color="#10b981" style={{ flexShrink: 0 }} />
                  <div>
                    <p style={{ margin: 0, fontWeight: '700', color: '#fff', fontSize: '0.98rem' }}>
                      Pre-Visit Safety Readiness: {preVisitStats.done} of {preVisitStats.total} tips completed ({readinessPct}%)
                    </p>
                    <p style={{ margin: '2px 0 0', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                      Click items inside “Before You Visit the Beach” to track your checklist — saved to your account.
                    </p>
                  </div>
                </div>
                <div style={{ width: '180px', height: '8px', background: 'rgba(255,255,255,0.1)', borderRadius: '999px', overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${readinessPct}%`,
                      height: '100%',
                      background: 'linear-gradient(90deg, #10b981, #38bdf8)',
                      transition: 'width 0.3s ease',
                    }}
                  />
                </div>
              </div>
            )}

            {/* Filter & Search Bar */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '1rem',
                marginBottom: '2rem',
              }}
            >
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                {CATEGORY_TABS.map((tab) => {
                  const Icon = tab.icon;
                  const active = activeCategory === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveCategory(tab.id)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.45rem',
                        padding: '0.52rem 1rem',
                        borderRadius: '999px',
                        border: active ? '1px solid rgba(56, 189, 248, 0.55)' : '1px solid rgba(255,255,255,0.1)',
                        background: active ? 'rgba(2, 132, 199, 0.25)' : 'rgba(255,255,255,0.04)',
                        color: active ? '#38bdf8' : 'var(--text-secondary)',
                        fontSize: '0.84rem',
                        fontWeight: '600',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease',
                      }}
                    >
                      <Icon size={15} />
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <div style={{ position: 'relative', minWidth: '250px', flex: '0 1 320px' }}>
                <Search
                  size={16}
                  color="var(--text-muted)"
                  style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }}
                />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search safety tips or emergencies..."
                  style={{
                    width: '100%',
                    padding: '0.6rem 0.9rem 0.6rem 2.3rem',
                    background: 'var(--surface-input)',
                    border: '1px solid var(--glass-border)',
                    borderRadius: '12px',
                    color: '#fff',
                    fontSize: '0.88rem',
                    outline: 'none',
                  }}
                />
              </div>
            </div>

            {/* Safety Guides Grid */}
            {loading ? (
              <Loader message="Loading beach safety guides from database..." />
            ) : filteredGuides.length === 0 ? (
              <div
                style={{
                  padding: '3rem 1.5rem',
                  textAlign: 'center',
                  background: 'var(--surface-card)',
                  border: '1px solid var(--glass-border)',
                  borderRadius: '20px',
                }}
              >
                <p style={{ margin: '0 0 0.75rem', color: '#fff', fontWeight: '700', fontSize: '1.05rem' }}>
                  No safety guides matched your filter.
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setActiveCategory('all');
                    setSearchTerm('');
                  }}
                >
                  Reset Filters
                </Button>
              </div>
            ) : (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
                  gap: '1.5rem',
                  alignItems: 'stretch',
                }}
              >
                {filteredGuides.map((guide) => (
                  <SafetyGuideCard
                    key={guide.id}
                    guide={guide}
                    onSelectGuide={setSelectedGuide}
                    onDeleteGuide={handleDeleteGuide}
                    completedTips={completedTips}
                    onToggleTip={handleToggleTip}
                    currentUserId={user?.id || user?._id}
                  />
                ))}
              </div>
            )}

            {/* Emergency Contacts Section */}
            <EmergencyContactsPanel contacts={contacts} />
          </>
        )}
      </div>

      {/* Modals */}
      {selectedGuide && (
        <GuideDetailModal
          initialGuide={selectedGuide}
          onClose={() => setSelectedGuide(null)}
          completedTips={completedTips}
          onToggleTip={handleToggleTip}
          onJumpToEmergency={scrollToEmergency}
        />
      )}

      {showCreateModal && (
        <CreateGuideModal
          onClose={() => setShowCreateModal(false)}
          onSubmit={handleCreateGuide}
        />
      )}
    </div>
  );
};

export default Feature3Entry;
