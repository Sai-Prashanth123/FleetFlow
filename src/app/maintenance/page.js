'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import Layout from '@/components/Layout';

export default function MaintenancePage() {
    const { user, loading: authLoading } = useAuth();
    const router = useRouter();
    const [logs, setLogs] = useState([]);
    const [vehicles, setVehicles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [form, setForm] = useState({
        vehicle_id: '', type: 'preventative', description: '',
        cost: '0', service_date: new Date().toISOString().split('T')[0], next_due_date: '',
    });

    useEffect(() => {
        if (!authLoading && !user) router.replace('/login');
    }, [authLoading, user, router]);

    useEffect(() => { if (user) fetchAll(); }, [user]);

    const fetchAll = async () => {
        try {
            const [logsRes, vehiclesRes] = await Promise.all([
                fetch('/api/maintenance'), fetch('/api/vehicles'),
            ]);
            setLogs(await logsRes.json());
            setVehicles(await vehiclesRes.json());
        } catch (err) { console.error(err); }
        finally { setLoading(false); }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        try {
            const res = await fetch('/api/maintenance', {
                method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error);
            setSuccess('Maintenance log created! Vehicle status set to "In Shop".');
            setShowModal(false);
            setForm({ vehicle_id: '', type: 'preventative', description: '', cost: '0', service_date: new Date().toISOString().split('T')[0], next_due_date: '' });
            fetchAll();
            setTimeout(() => setSuccess(''), 4000);
        } catch (err) { setError(err.message); }
    };

    if (authLoading || !user) return <div className="loading-page"><div className="spinner" /></div>;

    return (
        <Layout>
            <div className="page-container">
                <div className="page-header">
                    <div>
                        <h1 className="page-title">Maintenance & Service Logs</h1>
                        <p className="page-subtitle">Track preventative and reactive vehicle health</p>
                    </div>
                    <button className="btn btn-primary" onClick={() => { setError(''); setShowModal(true); }}>+ Log Maintenance</button>
                </div>

                {success && <div className="alert alert-success">✅ {success}</div>}
                {error && !showModal && <div className="alert alert-error">⚠️ {error}</div>}

                {loading ? (
                    <div className="loading-page"><div className="spinner" /></div>
                ) : (
                    <div className="table-container">
                        <div className="table-header">
                            <span className="table-title">Service Records ({Array.isArray(logs) ? logs.length : 0})</span>
                        </div>
                        <div style={{ overflowX: 'auto' }}>
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th>Vehicle</th>
                                        <th>Type</th>
                                        <th>Description</th>
                                        <th>Cost (₹)</th>
                                        <th>Service Date</th>
                                        <th>Next Due</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {(!Array.isArray(logs) || logs.length === 0) ? (
                                        <tr><td colSpan={6} style={{ textAlign: 'center', padding: '40px' }}>No maintenance logs yet.</td></tr>
                                    ) : logs.map((l) => (
                                        <tr key={l.id}>
                                            <td>
                                                <div style={{ fontWeight: 600 }}>{l.vehicles?.name_model || '—'}</div>
                                                <div className="text-muted font-mono" style={{ fontSize: '0.75rem' }}>{l.vehicles?.license_plate}</div>
                                            </td>
                                            <td><span className={`status-pill ${l.type === 'preventative' ? 'available' : 'out_of_service'}`}>{l.type}</span></td>
                                            <td style={{ maxWidth: '300px', whiteSpace: 'normal' }}>{l.description}</td>
                                            <td>₹{Number(l.cost).toLocaleString()}</td>
                                            <td>{l.service_date}</td>
                                            <td>{l.next_due_date || '—'}</td>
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
                                <h2 className="modal-title">Log Maintenance Service</h2>
                                <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
                            </div>
                            <form onSubmit={handleSubmit}>
                                <div className="modal-body">
                                    {error && <div className="alert alert-error">⚠️ {error}</div>}
                                    <div className="alert alert-warning">⚠️ Logging maintenance will automatically set the vehicle status to &quot;In Shop&quot;</div>
                                    <div className="form-group">
                                        <label className="form-label">Vehicle *</label>
                                        <select className="form-select" value={form.vehicle_id} onChange={e => setForm({ ...form, vehicle_id: e.target.value })} required>
                                            <option value="">— Select vehicle —</option>
                                            {Array.isArray(vehicles) && vehicles.filter(v => v.status !== 'out_of_service').map(v => (
                                                <option key={v.id} value={v.id}>{v.name_model} ({v.license_plate})</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Maintenance Type</label>
                                        <select className="form-select" value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>
                                            <option value="preventative">Preventative</option>
                                            <option value="reactive">Reactive</option>
                                        </select>
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Description *</label>
                                        <textarea className="form-textarea" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} required placeholder="Describe the service performed..." />
                                    </div>
                                    <div className="form-row">
                                        <div className="form-group">
                                            <label className="form-label">Cost (₹)</label>
                                            <input className="form-input" type="number" min="0" value={form.cost} onChange={e => setForm({ ...form, cost: e.target.value })} />
                                        </div>
                                        <div className="form-group">
                                            <label className="form-label">Service Date</label>
                                            <input className="form-input" type="date" value={form.service_date} onChange={e => setForm({ ...form, service_date: e.target.value })} />
                                        </div>
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Next Due Date</label>
                                        <input className="form-input" type="date" value={form.next_due_date} onChange={e => setForm({ ...form, next_due_date: e.target.value })} />
                                    </div>
                                </div>
                                <div className="modal-footer">
                                    <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
                                    <button type="submit" className="btn btn-primary">Log Maintenance</button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
            </div>
        </Layout>
    );
}
