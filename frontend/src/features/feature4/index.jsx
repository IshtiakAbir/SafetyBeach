
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  LifeBuoy, ArrowLeft, Calculator, Bus, Car, Users,
  MapPin, FileText, AlertTriangle, History, ShieldCheck,
  Send, RefreshCw
} from 'lucide-react';
import { SERVICES } from '../../config/services';
import { api } from '../../services/api.js';
import { useAuth } from '../../auth/AuthContext.jsx';

const service = SERVICES.find((s) => s.id === 'feature4');

const tabs = [
  { id: 'transport', label: 'Transport Cost', icon: Calculator },
  { id: 'complaint', label: 'Submit Complaint', icon: FileText },
  { id: 'incident', label: 'Incident Report', icon: AlertTriangle },
  { id: 'history', label: 'My Reports', icon: History }
];

const statuses = ['Pending', 'Under Review', 'Resolved', 'Rejected'];

const cardStyle = {
  background: 'rgba(255,255,255,0.05)',
  border: '1px solid rgba(255,255,255,0.12)',
  borderRadius: '14px',
  padding: '1.4rem',
  marginBottom: '1.2rem'
};

const inputStyle = {
  width: '100%',
  boxSizing: 'border-box',
  padding: '12px',
  marginTop: '7px',
  borderRadius: '8px',
  border: '1px solid rgba(255,255,255,0.2)',
  background: '#172536',
  color: '#fff',
  fontSize: '15px'
};

const labelStyle = {
  display: 'block',
  color: '#ddd',
  fontWeight: 600,
  marginBottom: '16px'
};

const buttonStyle = {
  padding: '12px 20px',
  border: 'none',
  borderRadius: '9px',
  background: '#f59e0b',
  color: '#111',
  fontWeight: 800,
  cursor: 'pointer'
};

export const Feature4Entry = ({ module = 'module1' }) => {
  const { user, isAuthenticated } = useAuth();
  const isModule1 = module === 'module1';
  const visibleTabs = isModule1 ? tabs.filter((tab) => tab.id === 'transport') : tabs.filter((tab) => tab.id !== 'transport');

  const [activeTab, setActiveTab] = useState(module === 'module1' ? 'transport' : 'complaint');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [imgError, setImgError] = useState(false);

  const isAdmin = user?.role === 'admin';

  // Transport form
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [distanceKm, setDistanceKm] = useState('');
  const [passengers, setPassengers] = useState('1');
  const [busType, setBusType] = useState('Non-AC');
  const [budget, setBudget] = useState('');
  const [transportResults, setTransportResults] = useState(null);
  const [transportHistory, setTransportHistory] = useState([]);

  // Complaint form
  const [complaint, setComplaint] = useState({
    title: '',
    category: 'Safety',
    description: '',
    location: ''
  });

  // Incident form
  const [incident, setIncident] = useState({
    incidentType: 'Accident',
    description: '',
    location: '',
    incidentDate: new Date().toISOString().slice(0, 10)
  });

  // Report history
  const [complaints, setComplaints] = useState([]);
  const [incidents, setIncidents] = useState([]);

  const updateComplaint = (e) => {
    setComplaint({ ...complaint, [e.target.name]: e.target.value });
  };

  const updateIncident = (e) => {
    setIncident({ ...incident, [e.target.name]: e.target.value });
  };

  const loadReports = async () => {
    if (!isAuthenticated) return;

    setLoading(true);
    setError('');

    try {
      const [complaintData, incidentData] = await Promise.all([
        api.get(isAdmin
          ? '/feature4/admin/complaints'
          : '/feature4/complaints/mine'
        ),
        api.get(isAdmin
          ? '/feature4/admin/incidents'
          : '/feature4/incidents/mine'
        )
      ]);

      setComplaints(
        Array.isArray(complaintData)
          ? complaintData
          : complaintData.complaints || []
      );

      setIncidents(
        Array.isArray(incidentData)
          ? incidentData
          : incidentData.incidents || []
      );
    } catch (err) {
      setError(err.message || 'Could not load reports.');
    } finally {
      setLoading(false);
    }
  };

  const loadTransportHistory = async () => {
    if (!isAuthenticated) {
      setTransportHistory([]);
      return;
    }

    try {
      const data = await api.get('/feature4/estimates/mine');
      setTransportHistory(data.estimates || []);
    } catch (err) {
      setError(err.message || 'Could not load transport history.');
    }
  };

  useEffect(() => {
    setActiveTab(isModule1 ? 'transport' : 'complaint');
    setError('');
    setSuccess('');
    if (isModule1) {
      loadTransportHistory();
    } else {
      loadReports();
    }
  }, [isAuthenticated, isAdmin, isModule1]);

  const submitComplaint = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      await api.post('/feature4/complaints', complaint);

      setComplaint({
        title: '',
        category: 'Safety',
        description: '',
        location: ''
      });

      setSuccess('Complaint submitted successfully!');
      await loadReports();
      setActiveTab('history');
    } catch (err) {
      setError(err.message || 'Complaint submission failed.');
    } finally {
      setLoading(false);
    }
  };

  const submitIncident = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      await api.post('/feature4/incidents', incident);

      setIncident({
        incidentType: 'Accident',
        description: '',
        location: '',
        incidentDate: new Date().toISOString().slice(0, 10)
      });

      setSuccess('Incident report submitted successfully!');
      await loadReports();
      setActiveTab('history');
    } catch (err) {
      setError(err.message || 'Incident submission failed.');
    } finally {
      setLoading(false);
    }
  };

  const updateReportStatus = async (type, id, status) => {
    const adminNote = window.prompt('Enter an optional admin note:');

    if (adminNote === null) return;

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      await api.patch(
        `/feature4/admin/${type}/${id}/status`,
        { status, adminNote }
      );

      setSuccess('Report status updated successfully!');
      await loadReports();
    } catch (err) {
      setError(err.message || 'Could not update report status.');
    } finally {
      setLoading(false);
    }
  };

  const handleCalculate = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setTransportResults(null);

    if (!origin.trim() || !destination.trim()) {
      setError('Please enter starting point and destination.');
      return;
    }

    if (Number(distanceKm) <= 0 || Number(passengers) <= 0) {
      setError('Please enter valid distance and passenger count.');
      return;
    }

    setLoading(true);

    try {
      const data = await api.post('/feature4/estimate', {
        origin,
        destination,
        distanceKm: Number(distanceKm),
        passengers: Number(passengers),
        busType,
        ...(budget !== '' ? { budget: Number(budget) } : {})
      });

      setTransportResults(data);
      await loadTransportHistory();
    } catch (err) {
      setError(err.message || 'Transport calculation failed.');
    } finally {
      setLoading(false);
    }
  };

  const showMessage = () => (
    <>
      {error && (
        <div style={{
          ...cardStyle,
          color: '#ff8b8b',
          borderColor: '#ef4444'
        }}>
          {error}
        </div>
      )}

      {success && (
        <div style={{
          ...cardStyle,
          color: '#4ade80',
          borderColor: '#22c55e'
        }}>
          {success}
        </div>
      )}
    </>
  );

  const renderReport = (item, type) => {
    const title = type === 'complaints'
      ? item.title
      : item.incidentType;

    return (
      <div key={item._id} style={cardStyle}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '10px'
        }}>
          <h3 style={{ color: '#fff', marginTop: 0 }}>
            {title}
          </h3>

          <span style={{
            color: '#fbbf24',
            fontWeight: 700
          }}>
            {item.status || 'Pending'}
          </span>
        </div>

        <p style={{ color: '#ddd' }}>
          <strong>Location:</strong> {item.location}
        </p>

        {type === 'complaints' && (
          <p style={{ color: '#ccc' }}>
            <strong>Category:</strong> {item.category}
          </p>
        )}

        <p style={{ color: '#ccc' }}>
          {item.description}
        </p>

        {type === 'incidents' && (
          <p style={{ color: '#ccc' }}>
            <strong>Incident date:</strong>{' '}
            {item.incidentDate
              ? new Date(item.incidentDate).toLocaleDateString()
              : 'Not provided'}
          </p>
        )}

        {item.adminNote && (
          <p style={{ color: '#4ade80' }}>
            <strong>Admin note:</strong> {item.adminNote}
          </p>
        )}

        {item.user && (
          <p style={{ color: '#aaa', fontSize: '13px' }}>
            Submitted by: {item.user.name || item.user.email}
          </p>
        )}

        <p style={{ color: '#999', fontSize: '12px' }}>
          Submitted: {item.createdAt
            ? new Date(item.createdAt).toLocaleString()
            : 'N/A'}
        </p>

        {isAdmin && (
          <label style={labelStyle}>
            Update Status
            <select
              style={inputStyle}
              value={item.status || 'Pending'}
              disabled={loading}
              onChange={(e) =>
                updateReportStatus(type, item._id, e.target.value)
              }
            >
              {statuses.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
    );
  };

  if (!isAuthenticated) {
    return (
      <div style={{ padding: '60px 20px', color: '#fff', textAlign: 'center' }}>
        <h2>Please login to access Travel Assistance.</h2>
        <Link to="/login" style={{ color: '#f59e0b' }}>
          Go to Login
        </Link>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100%', background: '#0d1b2a' }}>

      {/* Hero */}
      <div style={{
        position: 'relative',
        height: '260px',
        overflow: 'hidden'
      }}>
        {!imgError && service?.heroImage ? (
          <img
            src={service.heroImage}
            alt="Beach"
            onError={() => setImgError(true)}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover'
            }}
          />
        ) : (
          <div style={{
            height: '100%',
            background: 'linear-gradient(135deg,#075985,#0d1b2a)'
          }} />
        )}

        <div style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(transparent,rgba(5,15,28,0.95))'
        }} />

        <Link
          to="/dashboard"
          style={{
            position: 'absolute',
            top: '20px',
            left: '20px',
            padding: '10px 15px',
            borderRadius: '25px',
            background: 'rgba(0,0,0,.6)',
            color: '#fff',
            textDecoration: 'none'
          }}
        >
          <ArrowLeft size={16} style={{ verticalAlign: 'middle' }} />
          {' '}Back to Dashboard
        </Link>

        <div style={{
          position: 'absolute',
          bottom: '25px',
          left: '25px',
          color: '#fff'
        }}>
          <LifeBuoy size={35} color="#f59e0b" />
          <h1 style={{ margin: '8px 0', fontSize: '2rem' }}>
            {isModule1 ? 'Module 1: Transport Cost Estimation' : 'Module 2: Traveller Reports & Complaint Management'}
          </h1>
          <p style={{ color: '#ddd' }}>
            {isModule1 ? 'Estimate transport costs and compare travel options.' : 'Submit complaints, report incidents and track your reports.'}
          </p>
        </div>
      </div>

      <div style={{
        maxWidth: '1050px',
        margin: 'auto',
        padding: '25px 18px 60px'
      }}>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '20px' }}>
          <Link to="/dashboard/feature4/module1" style={{ ...buttonStyle, textDecoration: 'none', background: isModule1 ? '#f59e0b' : '#23384d', color: isModule1 ? '#111' : '#fff' }}>
            Module 1: Transport Cost
          </Link>
          <Link to="/dashboard/feature4/module2" style={{ ...buttonStyle, textDecoration: 'none', background: !isModule1 ? '#f59e0b' : '#23384d', color: !isModule1 ? '#111' : '#fff' }}>
            Module 2: Reports & Complaints
          </Link>
          <Link to="/dashboard/feature4/module3" style={{ ...buttonStyle, textDecoration: 'none', background: '#23384d', color: '#fff' }}>
            Module 3: Trip Planner
          </Link>
          <Link to="/dashboard/feature4/module4" style={{ ...buttonStyle, textDecoration: 'none', background: '#23384d', color: '#fff' }}>
            Module 4: Safety Map
          </Link>
        </div>
        {/* Tabs */}
        <div style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '10px',
          marginBottom: '25px'
        }}>
          {visibleTabs.map((tab) => {
            const Icon = tab.icon;

            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id);
                  setError('');
                  setSuccess('');
                  if (tab.id === 'history') loadReports();
                }}
                style={{
                  ...buttonStyle,
                  background: activeTab === tab.id ? '#f59e0b' : '#23384d',
                  color: activeTab === tab.id ? '#111' : '#fff'
                }}
              >
                <Icon size={16} style={{ verticalAlign: 'middle' }} />
                {' '}{tab.label}
              </button>
            );
          })}
        </div>

        {showMessage()}

        {/* Transport */}
        {activeTab === 'transport' && (
          <div style={cardStyle}>
            <h2 style={{ color: '#fff' }}>
              <Calculator size={22} /> Calculate Transport Cost
            </h2>

            <form onSubmit={handleCalculate}>
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))',
                gap: '15px'
              }}>
                <label style={labelStyle}>
                  <MapPin size={15} /> Starting Point
                  <input
                    style={inputStyle}
                    value={origin}
                    onChange={(e) => setOrigin(e.target.value)}
                    placeholder="e.g. Dhaka"
                    required
                  />
                </label>

                <label style={labelStyle}>
                  <MapPin size={15} /> Destination
                  <input
                    style={inputStyle}
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    placeholder="e.g. Cox's Bazar"
                    required
                  />
                </label>

                <label style={labelStyle}>
                  Distance (KM)
                  <input
                    style={inputStyle}
                    type="number"
                    min="1"
                    value={distanceKm}
                    onChange={(e) => setDistanceKm(e.target.value)}
                    required
                  />
                </label>

                <label style={labelStyle}>
                  <Users size={15} /> Number of Passengers
                  <input
                    style={inputStyle}
                    type="number"
                    min="1"
                    value={passengers}
                    onChange={(e) => setPassengers(e.target.value)}
                    required
                  />
                </label>

                <label style={labelStyle}>
                  Bus Type
                  <select
                    style={inputStyle}
                    value={busType}
                    onChange={(e) => setBusType(e.target.value)}
                  >
                    <option value="Non-AC">Non-AC</option>
                    <option value="AC Business">AC Business</option>
                    <option value="AC Economy">AC Economy</option>
                    <option value="AC Sleeper">AC Sleeper</option>
                  </select>
                </label>

                <label style={labelStyle}>
                  Budget (BDT, optional)
                  <input
                    style={inputStyle}
                    type="number"
                    min="0"
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                    placeholder="e.g. 5000"
                  />
                </label>
              </div>

              <button style={buttonStyle} disabled={loading}>
                {loading ? 'Calculating...' : 'Calculate Transport Cost'}
              </button>
            </form>

            {transportResults && (
              <div style={{ marginTop: '25px' }}>
                <h3 style={{ color: '#fff' }}>Estimated Transport Options</h3>

                <p style={{ color: '#ccc' }}>
                  {transportResults.route.origin} to{' '}
                  {transportResults.route.destination}
                  {' | '}{transportResults.passengers} passengers
                  {' | '}{transportResults.route.distanceKm} KM
                </p>

                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit,minmax(210px,1fr))',
                  gap: '15px'
                }}>
                  {transportResults.estimates.map((option) => {
                    const recommended =
                      option.type === transportResults.recommendation?.type;

                    return (
                      <div
                        key={option.type}
                        style={{
                          ...cardStyle,
                          border: recommended
                            ? '2px solid #f59e0b'
                            : '1px solid #ffffff22'
                        }}
                      >
                        {recommended && (
                          <p style={{ color: '#f59e0b' }}>
                            Recommended Option
                          </p>
                        )}

                        <h3 style={{ color: '#fff' }}>
                          {option.type === 'bus' ? <Bus /> : <Car />}
                          {' '}{option.vehicle}
                        </h3>

                        <h2 style={{ color: '#f59e0b' }}>
                          {'\u09F3'}{option.totalCost.toLocaleString('en-BD')}
                        </h2>

                        <p style={{ color: '#ccc' }}>
                          Per person: {'\u09F3'}{option.costPerPerson.toLocaleString('en-BD')}
                        </p>

                        <p style={{ color: '#ccc' }}>
                          Capacity: {option.capacity} passengers
                        </p>

                        {option.withinBudget !== null && (
                          <p style={{
                            color: option.withinBudget ? '#4ade80' : '#ff7777'
                          }}>
                            {option.withinBudget
                              ? 'Within your budget'
                              : 'Over your budget'}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>

                <p style={{ color: '#aaa', fontSize: '13px' }}>
                  {transportResults.note || 'Estimated fares are not confirmed live transport prices.'}
                </p>
              </div>
            )}
            <div style={{ marginTop: '28px', borderTop: '1px solid #ffffff22', paddingTop: '20px' }}>
              <h3 style={{ color: '#fff' }}>
                <History size={18} /> Saved Transport History
              </h3>
              {!isAuthenticated ? (
                <p style={{ color: '#aaa' }}>Please log in to save and view estimates.</p>
              ) : transportHistory.length === 0 ? (
                <p style={{ color: '#aaa' }}>No saved transport estimates yet.</p>
              ) : (
                <div style={{ display: 'grid', gap: '12px' }}>
                  {transportHistory.map((item) => (
                    <div key={item._id} style={{ ...cardStyle, border: '1px solid #ffffff22' }}>
                      <h4 style={{ color: '#fff' }}>{item.origin} to {item.destination}</h4>
                      <p style={{ color: '#ccc' }}>{item.distanceKm} KM | {item.passengers} passengers</p>
                      <p style={{ color: '#aaa', fontSize: '13px' }}>
                        Saved: {new Date(item.createdAt).toLocaleString()}
                      </p>
                      {(item.estimates || []).map((option, index) => (
                        <p key={option.type || index} style={{ color: '#f59e0b' }}>
                          {option.vehicle || option.type}: {'\u09F3'}{Number(option.totalCost || 0).toLocaleString('en-BD')}
                        </p>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Complaint */}
        {activeTab === 'complaint' && (
          <div style={cardStyle}>
            <h2 style={{ color: '#fff' }}>
              <FileText color="#f59e0b" /> Submit a Complaint
            </h2>

            <p style={{ color: '#aaa' }}>
              Report beach facilities, service or safety-related problems.
            </p>

            <form onSubmit={submitComplaint}>
              <label style={labelStyle}>
                Complaint Title
                <input
                  style={inputStyle}
                  name="title"
                  value={complaint.title}
                  onChange={updateComplaint}
                  maxLength="120"
                  placeholder="Enter complaint title"
                  required
                />
              </label>

              <label style={labelStyle}>
                Category
                <select
                  style={inputStyle}
                  name="category"
                  value={complaint.category}
                  onChange={updateComplaint}
                >
                  <option>Safety</option>
                  <option>Beach Facilities</option>
                  <option>Transport</option>
                  <option>Accommodation</option>
                  <option>Cleanliness</option>
                  <option>Other</option>
                </select>
              </label>

              <label style={labelStyle}>
                Location
                <input
                  style={inputStyle}
                  name="location"
                  value={complaint.location}
                  onChange={updateComplaint}
                  maxLength="200"
                  placeholder="Enter beach or location name"
                  required
                />
              </label>

              <label style={labelStyle}>
                Description
                <textarea
                  style={{ ...inputStyle, minHeight: '120px' }}
                  name="description"
                  value={complaint.description}
                  onChange={updateComplaint}
                  maxLength="3000"
                  placeholder="Describe your complaint..."
                  required
                />
              </label>

              <button style={buttonStyle} disabled={loading}>
                <Send size={16} /> {loading ? 'Submitting...' : 'Submit Complaint'}
              </button>
            </form>
          </div>
        )}

        {/* Incident */}
        {activeTab === 'incident' && (
          <div style={cardStyle}>
            <h2 style={{ color: '#fff' }}>
              <AlertTriangle color="#f59e0b" /> Submit Incident Report
            </h2>

            <p style={{ color: '#aaa' }}>
              Report accidents, emergencies and other incidents at beaches.
            </p>

            <form onSubmit={submitIncident}>
              <label style={labelStyle}>
                Incident Type
                <select
                  style={inputStyle}
                  name="incidentType"
                  value={incident.incidentType}
                  onChange={updateIncident}
                >
                  <option>Accident</option>
                  <option>Drowning Risk</option>
                  <option>Missing Person</option>
                  <option>Medical Emergency</option>
                  <option>Unsafe Beach Condition</option>
                  <option>Other</option>
                </select>
              </label>

              <label style={labelStyle}>
                Location
                <input
                  style={inputStyle}
                  name="location"
                  value={incident.location}
                  onChange={updateIncident}
                  maxLength="200"
                  placeholder="Incident location"
                  required
                />
              </label>

              <label style={labelStyle}>
                Incident Date
                <input
                  style={inputStyle}
                  type="date"
                  name="incidentDate"
                  value={incident.incidentDate}
                  onChange={updateIncident}
                  required
                />
              </label>

              <label style={labelStyle}>
                Incident Description
                <textarea
                  style={{ ...inputStyle, minHeight: '120px' }}
                  name="description"
                  value={incident.description}
                  onChange={updateIncident}
                  maxLength="3000"
                  placeholder="Describe what happened..."
                  required
                />
              </label>

              <button style={buttonStyle} disabled={loading}>
                <Send size={16} /> {loading ? 'Submitting...' : 'Submit Incident Report'}
              </button>
            </form>
          </div>
        )}

        {/* History and Admin */}
        {activeTab === 'history' && (
          <div>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '10px'
            }}>
              <h2 style={{ color: '#fff' }}>
                {isAdmin ? (
                  <><ShieldCheck /> Admin Report Management</>
                ) : (
                  <><History /> My Reports</>
                )}
              </h2>

              <button
                style={buttonStyle}
                onClick={loadReports}
                disabled={loading}
              >
                <RefreshCw size={15} /> Refresh
              </button>
            </div>

            {loading && (
              <p style={{ color: '#f59e0b' }}>Loading reports...</p>
            )}

            <h3 style={{ color: '#fff', marginTop: '25px' }}>
              Complaints ({complaints.length})
            </h3>

            {complaints.length === 0 && !loading && (
              <p style={{ color: '#aaa' }}>No complaints found.</p>
            )}

            {complaints.map((item) => renderReport(item, 'complaints'))}

            <h3 style={{ color: '#fff', marginTop: '30px' }}>
              Incident Reports ({incidents.length})
            </h3>

            {incidents.length === 0 && !loading && (
              <p style={{ color: '#aaa' }}>No incident reports found.</p>
            )}

            {incidents.map((item) => renderReport(item, 'incidents'))}
          </div>
        )}

        <div style={{
          textAlign: 'center',
          color: '#999',
          marginTop: '35px',
          fontSize: '13px'
        }}>
          SafetyBeach | CSE471 Collaborative MERN Application
        </div>
      </div>
    </div>
  );
};

export default Feature4Entry;
