'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import Layout from '@/components/Layout';

export default function DriversPage() {
    const { user, loading: authLoading } = useAuth();
    const router = useRouter();
    const [drivers, setDrivers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [editingDriver, setEditingDriver] = useState(null);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [form, setForm] = useState({
        full_name: '', license_number: '', license_expiry: '',
        safety_score: '100', status: 'off_duty',
    });

    useEffect(() => {
        if (!authLoading && !user) router.replace('/login');
    }, [authLoading, user, router]);

    useEffect(() => { if (user) fetchDrivers(); }, [user]);

    const fetchDrivers = async () => {
        try {
            const res = await fetch('/api/drivers');
            setDrivers(await res.json());
        } catch (err) { console.error(err); }
        finally { setLoading(false); }
    };

    const resetForm = () => {
        setForm({ full_name: '', license_number: '', license_expiry: '', safety_score: '100', status: 'off_duty' });
        setEditingDriver(null);
        setError('');
    };

    const openCreate = () => { resetForm(); setShowModal(true); };
    const openEdit = (d) => {
        setForm({
            full_name: d.full_name, license_number: d.license_number,
            license_expiry: d.license_expiry, safety_score: String(d.safety_score), status: d.status,
        });
        setEditingDriver(d);
        setShowModal(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        try {
            const url = editingDriver ? `/api/drivers/${editingDriver.id}` : '/api/drivers';
            const method = editingDriver ? 'PUT' : 'POST';
            const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error);
            setSuccess(editingDriver ? 'Driver updated!' : 'Driver added!');
            setShowModal(false);
            resetForm();
            fetchDrivers();
            setTimeout(() => setSuccess(''), 3000);
        } catch (err) { setError(err.message); }
    };

    const toggleStatus = async (d, newStatus) => {
        try {
            await fetch(`/api/drivers/${d.id}`, {
                method: 'PUT', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: newStatus }),
            });
            fetchDrivers();
            setSuccess(`Driver status changed to ${newStatus.replace('_', ' ')}`);
            setTimeout(() => setSuccess(''), 3000);
        } catch (err) { console.error(err); }
    };

    const isExpired = (date) => {
        const today = new Date(); today.setHours(0, 0, 0, 0);
        const exp = new Date(date); exp.setHours(0, 0, 0, 0);
        return exp < today;
    };

    const driversArr = Array.isArray(drivers) ? drivers : [];

    if (authLoading || !user) return <div className="loading-page"><div className="spinner" /></div>;

    return (
        <Layout>
            <div className="page-container">
                <div className="page-header">
                    <div>
                        <h1 className="page-title">Driver Profiles</h1>
                        <p className="page-subtitle">Manage drivers, compliance, and duty status</p>
                    </div>
                    <button className="btn btn-primary" onClick={openCreate}>+ Add Driver</button>
                </div>

                {success && <div className="alert alert-success">✅ {success}</div>}
                {error && !showModal && <div className="alert alert-error">⚠️ {error}</div>}

                {/* Quick Stats */}
                <div className="stats-grid" style={{ marginBottom: '24px' }}>
                    <div className="stat-card green">
                        <div className="stat-card-value">{driversArr.filter(d => d.status === 'on_duty').length}</div>
                        <div className="stat-card-label">On Duty</div>
                    </div>
                    <div className="stat-card orange">
                        <div className="stat-card-value">{driversArr.filter(d => d.status === 'off_duty').length}</div>
                        <div className="stat-card-label">Off Duty</div>
                    </div>
                    <div className="stat-card red">
                        <div className="stat-card-value">{driversArr.filter(d => d.status === 'suspended').length}</div>
                        <div className="stat-card-label">Suspended</div>
                    </div>
                    <div className="stat-card purple">
                        <div className="stat-card-value">{driversArr.filter(d => isExpired(d.license_expiry)).length}</div>
                        <div className="stat-card-label">Expired Licenses</div>
                    </div>
                </div>

                {loading ? (
                    <div className="loading-page"><div className="spinner" /></div>
                ) : (
                    <div className="table-container">
                        <div className="table-header">
                            <span className="table-title">All Drivers ({driversArr.length})</span>
                        </div>
                        <div style={{ overflowX: 'auto' }}>
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th>Name</th>
                                        <th>License #</th>
                                        <th>License Expiry</th>
                                        <th>Safety Score</th>
                                        <th>Trips Done</th>
                                        <th>Status</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {driversArr.length === 0 ? (
                                        <tr><td colSpan={7} style={{ textAlign: 'center', padding: '40px' }}>No drivers found.</td></tr>
                                    ) : driversArr.map((d) => (
                                        <tr key={d.id}>
                                            <td style={{ fontWeight: 600 }}>{d.full_name}</td>
                                            <td className="font-mono">{d.license_number}</td>
                                            <td>
                                                <span style={{ color: isExpired(d.license_expiry) ? 'var(--accent-red)' : 'var(--text-primary)', fontWeight: isExpired(d.license_expiry) ? 600 : 400 }}>
                                                    {d.license_expiry}
                                                    {isExpired(d.license_expiry) && ' ⚠️'}
                                                </span>
                                            </td>
                                            <td>
                                                <span style={{
                                                    color: d.safety_score >= 90 ? 'var(--accent-green)' :
                                                        d.safety_score >= 75 ? 'var(--accent-orange)' : 'var(--accent-red)',
                                                    fontWeight: 600,
                                                }}>
                                                    {Number(d.safety_score).toFixed(1)}
                                                </span>
                                            </td>
                                            <td>{d.total_trips_completed}</td>
                                            <td><span className={`status-pill ${d.status}`}>{d.status.replace('_', ' ')}</span></td>
                                            <td>
                                                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                                                    <button className="btn btn-outline btn-sm" onClick={() => openEdit(d)}>Edit</button>
                                                    {d.status !== 'on_duty' && (
                                                        <button className="btn btn-success btn-sm" onClick={() => toggleStatus(d, 'on_duty')}>On Duty</button>
                                                    )}
                                                    {d.status !== 'off_duty' && (
                                                        <button className="btn btn-outline btn-sm" onClick={() => toggleStatus(d, 'off_duty')}>Off Duty</button>
                                                    )}
                                                    {d.status !== 'suspended' && (
                                                        <button className="btn btn-danger btn-sm" onClick={() => toggleStatus(d, 'suspended')}>Suspend</button>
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
                                <h2 className="modal-title">{editingDriver ? 'Edit Driver' : 'Add New Driver'}</h2>
                                <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
                            </div>
                            <form onSubmit={handleSubmit}>
                                <div className="modal-body">
                                    {error && <div className="alert alert-error">⚠️ {error}</div>}
                                    <div className="form-row">
                                        <div className="form-group">
                                            <label className="form-label">Full Name *</label>
                                            <input className="form-input" value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} required />
                                        </div>
                                        <div className="form-group">
                                            <label className="form-label">License Number *</label>
                                            <input className="form-input" value={form.license_number} onChange={e => setForm({ ...form, license_number: e.target.value })} required />
                                        </div>
                                    </div>
                                    <div className="form-row">
                                        <div className="form-group">
                                            <label className="form-label">License Expiry *</label>
                                            <input className="form-input" type="date" value={form.license_expiry} onChange={e => setForm({ ...form, license_expiry: e.target.value })} required />
                                        </div>
                                        <div className="form-group">
                                            <label className="form-label">Safety Score (0-100)</label>
                                            <input className="form-input" type="number" min="0" max="100" step="0.01" value={form.safety_score} onChange={e => setForm({ ...form, safety_score: e.target.value })} />
                                        </div>
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Status</label>
                                        <select className="form-select" value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
                                            <option value="on_duty">On Duty</option>
                                            <option value="off_duty">Off Duty</option>
                                            <option value="suspended">Suspended</option>
                                        </select>
                                    </div>
                                </div>
                                <div className="modal-footer">
                                    <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
                                    <button type="submit" className="btn btn-primary">{editingDriver ? 'Update Driver' : 'Add Driver'}</button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
            </div>
        </Layout>
    );
}
