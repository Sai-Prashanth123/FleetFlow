'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import Layout from '@/components/Layout';

export default function TripsPage() {
    const { user, loading: authLoading } = useAuth();
    const router = useRouter();
    const [trips, setTrips] = useState([]);
    const [vehicles, setVehicles] = useState([]);
    const [drivers, setDrivers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [form, setForm] = useState({
        vehicle_id: '', driver_id: '', origin: '', destination: '',
        cargo_weight_kg: '', cargo_description: '', revenue: '0', distance_km: '0',
    });

    useEffect(() => {
        if (!authLoading && !user) router.replace('/login');
    }, [authLoading, user, router]);

    useEffect(() => { if (user) fetchAll(); }, [user]);

    const fetchAll = async () => {
        try {
            const [tripsRes, vehiclesRes, driversRes] = await Promise.all([
                fetch('/api/trips'), fetch('/api/vehicles'), fetch('/api/drivers'),
            ]);
            const [tripsData, vehiclesData, driversData] = await Promise.all([
                tripsRes.json(), vehiclesRes.json(), driversRes.json(),
            ]);
            setTrips(Array.isArray(tripsData) ? tripsData : []);
            setVehicles(Array.isArray(vehiclesData) ? vehiclesData : []);
            setDrivers(Array.isArray(driversData) ? driversData : []);
        } catch (err) { console.error(err); }
        finally { setLoading(false); }
    };

    const availableVehicles = vehicles.filter(v => v.status === 'available');
    const eligibleDrivers = drivers.filter(d => {
        if (d.status === 'suspended') return false;
        const today = new Date(); today.setHours(0, 0, 0, 0);
        const exp = new Date(d.license_expiry); exp.setHours(0, 0, 0, 0);
        return exp >= today;
    });

    const selectedVehicle = vehicles.find(v => v.id === form.vehicle_id);

    const handleCreate = async (e) => {
        e.preventDefault();
        setError('');
        try {
            const res = await fetch('/api/trips', {
                method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error);
            setSuccess('Trip created as draft!');
            setShowModal(false);
            setForm({ vehicle_id: '', driver_id: '', origin: '', destination: '', cargo_weight_kg: '', cargo_description: '', revenue: '0', distance_km: '0' });
            fetchAll();
            setTimeout(() => setSuccess(''), 3000);
        } catch (err) { setError(err.message); }
    };

    const handleAction = async (tripId, action, extra = {}) => {
        try {
            const res = await fetch(`/api/trips/${tripId}`, {
                method: 'PUT', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action, ...extra }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error);
            setSuccess(`Trip ${action}ed successfully!`);
            fetchAll();
            setTimeout(() => setSuccess(''), 3000);
        } catch (err) {
            setError(err.message);
            setTimeout(() => setError(''), 5000);
        }
    };

    if (authLoading || !user) return <div className="loading-page"><div className="spinner" /></div>;

    return (
        <Layout>
            <div className="page-container">
                <div className="page-header">
                    <div>
                        <h1 className="page-title">Trip Dispatcher</h1>
                        <p className="page-subtitle">Create, dispatch, and manage delivery trips</p>
                    </div>
                    <button className="btn btn-primary" onClick={() => { setError(''); setShowModal(true); }}>+ New Trip</button>
                </div>

                {success && <div className="alert alert-success">✅ {success}</div>}
                {error && !showModal && <div className="alert alert-error">⚠️ {error}</div>}

                {loading ? (
                    <div className="loading-page"><div className="spinner" /></div>
                ) : (
                    <div className="table-container">
                        <div className="table-header">
                            <span className="table-title">All Trips ({trips.length})</span>
                        </div>
                        <div style={{ overflowX: 'auto' }}>
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th>Route</th>
                                        <th>Vehicle</th>
                                        <th>Driver</th>
                                        <th>Cargo (kg)</th>
                                        <th>Distance (km)</th>
                                        <th>Revenue (₹)</th>
                                        <th>Status</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {trips.length === 0 ? (
                                        <tr><td colSpan={8} style={{ textAlign: 'center', padding: '40px' }}>No trips yet. Create your first trip.</td></tr>
                                    ) : trips.map((t) => (
                                        <tr key={t.id}>
                                            <td>
                                                <div style={{ fontWeight: 600 }}>{t.origin}</div>
                                                <div className="text-muted" style={{ fontSize: '0.78rem' }}>→ {t.destination}</div>
                                            </td>
                                            <td>{t.vehicles?.name_model || '—'}<br /><span className="text-muted font-mono" style={{ fontSize: '0.75rem' }}>{t.vehicles?.license_plate}</span></td>
                                            <td>{t.drivers?.full_name || '—'}</td>
                                            <td>{Number(t.cargo_weight_kg).toLocaleString()}</td>
                                            <td>{Number(t.distance_km).toLocaleString()}</td>
                                            <td>₹{Number(t.revenue).toLocaleString()}</td>
                                            <td><span className={`status-pill ${t.status}`}>{t.status}</span></td>
                                            <td>
                                                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                                                    {t.status === 'draft' && (
                                                        <button className="btn btn-primary btn-sm" onClick={() => handleAction(t.id, 'dispatch')}>Dispatch</button>
                                                    )}
                                                    {t.status === 'dispatched' && (
                                                        <button className="btn btn-success btn-sm" onClick={() => handleAction(t.id, 'complete')}>Complete</button>
                                                    )}
                                                    {(t.status === 'draft' || t.status === 'dispatched') && (
                                                        <button className="btn btn-danger btn-sm" onClick={() => handleAction(t.id, 'cancel')}>Cancel</button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {showModal && (
                    <div className="modal-overlay" onClick={() => setShowModal(false)}>
                        <div className="modal" onClick={e => e.stopPropagation()}>
                            <div className="modal-header">
                                <h2 className="modal-title">Create New Trip</h2>
                                <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
                            </div>
                            <form onSubmit={handleCreate}>
                                <div className="modal-body">
                                    {error && <div className="alert alert-error">⚠️ {error}</div>}

                                    <div className="form-group">
                                        <label className="form-label">Select Vehicle * (Available only)</label>
                                        <select className="form-select" value={form.vehicle_id} onChange={e => setForm({ ...form, vehicle_id: e.target.value })} required>
                                            <option value="">— Choose a vehicle —</option>
                                            {availableVehicles.map(v => (
                                                <option key={v.id} value={v.id}>
                                                    {v.name_model} ({v.license_plate}) — Max: {v.max_load_capacity_kg} kg
                                                </option>
                                            ))}
                                        </select>
                                        {availableVehicles.length === 0 && <div className="form-error">No available vehicles. All are on trip, in shop, or out of service.</div>}
                                    </div>

                                    <div className="form-group">
                                        <label className="form-label">Select Driver * (Eligible only)</label>
                                        <select className="form-select" value={form.driver_id} onChange={e => setForm({ ...form, driver_id: e.target.value })} required>
                                            <option value="">— Choose a driver —</option>
                                            {eligibleDrivers.map(d => (
                                                <option key={d.id} value={d.id}>
                                                    {d.full_name} — License exp: {d.license_expiry} — Score: {d.safety_score}
                                                </option>
                                            ))}
                                        </select>
                                        {eligibleDrivers.length === 0 && <div className="form-error">No eligible drivers. All are suspended or have expired licenses.</div>}
                                    </div>

                                    <div className="form-row">
                                        <div className="form-group">
                                            <label className="form-label">Origin *</label>
                                            <input className="form-input" value={form.origin} onChange={e => setForm({ ...form, origin: e.target.value })} placeholder="e.g. Mumbai" required />
                                        </div>
                                        <div className="form-group">
                                            <label className="form-label">Destination *</label>
                                            <input className="form-input" value={form.destination} onChange={e => setForm({ ...form, destination: e.target.value })} placeholder="e.g. Pune" required />
                                        </div>
                                    </div>

                                    <div className="form-row">
                                        <div className="form-group">
                                            <label className="form-label">
                                                Cargo Weight (kg) *
                                                {selectedVehicle && <span className="text-muted"> — Max: {selectedVehicle.max_load_capacity_kg} kg</span>}
                                            </label>
                                            <input className="form-input" type="number" min="0.01" step="0.01"
                                                value={form.cargo_weight_kg} onChange={e => setForm({ ...form, cargo_weight_kg: e.target.value })} required />
                                            {selectedVehicle && Number(form.cargo_weight_kg) > Number(selectedVehicle.max_load_capacity_kg) && (
                                                <div className="form-error">⚠️ Cargo exceeds vehicle capacity!</div>
                                            )}
                                        </div>
                                        <div className="form-group">
                                            <label className="form-label">Distance (km)</label>
                                            <input className="form-input" type="number" min="0" value={form.distance_km} onChange={e => setForm({ ...form, distance_km: e.target.value })} />
                                        </div>
                                    </div>

                                    <div className="form-row">
                                        <div className="form-group">
                                            <label className="form-label">Revenue (₹)</label>
                                            <input className="form-input" type="number" min="0" value={form.revenue} onChange={e => setForm({ ...form, revenue: e.target.value })} />
                                        </div>
                                        <div className="form-group">
                                            <label className="form-label">Cargo Description</label>
                                            <input className="form-input" value={form.cargo_description} onChange={e => setForm({ ...form, cargo_description: e.target.value })} placeholder="e.g. Electronics" />
                                        </div>
                                    </div>
                                </div>
                                <div className="modal-footer">
                                    <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
                                    <button type="submit" className="btn btn-primary">Create Trip (Draft)</button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
            </div>
        </Layout>
    );
}
