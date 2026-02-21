'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import Layout from '@/components/Layout';

export default function VehiclesPage() {
    const { user, loading: authLoading } = useAuth();
    const router = useRouter();
    const [vehicles, setVehicles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [editingVehicle, setEditingVehicle] = useState(null);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [form, setForm] = useState({
        name_model: '', license_plate: '', max_load_capacity_kg: '',
        odometer_km: '0', vehicle_type: 'truck', region: '', acquisition_cost: '0',
    });

    useEffect(() => {
        if (!authLoading && !user) router.replace('/login');
    }, [authLoading, user, router]);

    useEffect(() => { if (user) fetchVehicles(); }, [user]);

    const fetchVehicles = async () => {
        try {
            const res = await fetch('/api/vehicles');
            const data = await res.json();
            setVehicles(Array.isArray(data) ? data : []);
        } catch (err) { console.error(err); }
        finally { setLoading(false); }
    };

    const resetForm = () => {
        setForm({ name_model: '', license_plate: '', max_load_capacity_kg: '', odometer_km: '0', vehicle_type: 'truck', region: '', acquisition_cost: '0' });
        setEditingVehicle(null);
        setError('');
    };

    const openCreate = () => { resetForm(); setShowModal(true); };

    const openEdit = (v) => {
        setForm({
            name_model: v.name_model, license_plate: v.license_plate,
            max_load_capacity_kg: String(v.max_load_capacity_kg), odometer_km: String(v.odometer_km),
            vehicle_type: v.vehicle_type, region: v.region || '', acquisition_cost: String(v.acquisition_cost || 0),
        });
        setEditingVehicle(v);
        setShowModal(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        try {
            const url = editingVehicle ? `/api/vehicles/${editingVehicle.id}` : '/api/vehicles';
            const method = editingVehicle ? 'PUT' : 'POST';
            const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error);
            setSuccess(editingVehicle ? 'Vehicle updated!' : 'Vehicle created!');
            setShowModal(false);
            resetForm();
            fetchVehicles();
            setTimeout(() => setSuccess(''), 3000);
        } catch (err) { setError(err.message); }
    };

    const toggleOutOfService = async (v) => {
        const newStatus = v.status === 'out_of_service' ? 'available' : 'out_of_service';
        try {
            await fetch(`/api/vehicles/${v.id}`, {
                method: 'PUT', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: newStatus }),
            });
            fetchVehicles();
            setSuccess(`Vehicle marked as ${newStatus.replace('_', ' ')}`);
            setTimeout(() => setSuccess(''), 3000);
        } catch (err) { console.error(err); }
    };

    const deleteVehicle = async (id) => {
        if (!confirm('Are you sure you want to delete this vehicle?')) return;
        try {
            const res = await fetch(`/api/vehicles/${id}`, { method: 'DELETE' });
            if (!res.ok) { const d = await res.json(); throw new Error(d.error); }
            fetchVehicles();
            setSuccess('Vehicle deleted');
            setTimeout(() => setSuccess(''), 3000);
        } catch (err) { setError(err.message); }
    };

    if (authLoading || !user) return <div className="loading-page"><div className="spinner" /></div>;

    return (
        <Layout>
            <div className="page-container">
                <div className="page-header">
                    <div>
                        <h1 className="page-title">Vehicle Registry</h1>
                        <p className="page-subtitle">Manage your fleet&apos;s physical assets</p>
                    </div>
                    <button className="btn btn-primary" onClick={openCreate}>+ Add Vehicle</button>
                </div>

                {success && <div className="alert alert-success">✅ {success}</div>}
                {error && !showModal && <div className="alert alert-error">⚠️ {error}</div>}

                {loading ? (
                    <div className="loading-page"><div className="spinner" /></div>
                ) : (
                    <div className="table-container">
                        <div className="table-header">
                            <span className="table-title">All Vehicles ({vehicles.length})</span>
                        </div>
                        <div style={{ overflowX: 'auto' }}>
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th>Vehicle</th>
                                        <th>License Plate</th>
                                        <th>Type</th>
                                        <th>Max Load (kg)</th>
                                        <th>Odometer (km)</th>
                                        <th>Region</th>
                                        <th>Status</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {vehicles.length === 0 ? (
                                        <tr><td colSpan={8} style={{ textAlign: 'center', padding: '40px' }}>No vehicles found. Add one to get started.</td></tr>
                                    ) : vehicles.map((v) => (
                                        <tr key={v.id}>
                                            <td style={{ fontWeight: 600 }}>{v.name_model}</td>
                                            <td className="font-mono">{v.license_plate}</td>
                                            <td style={{ textTransform: 'capitalize' }}>{v.vehicle_type}</td>
                                            <td>{Number(v.max_load_capacity_kg).toLocaleString()}</td>
                                            <td>{Number(v.odometer_km).toLocaleString()}</td>
                                            <td>{v.region}</td>
                                            <td><span className={`status-pill ${v.status}`}>{v.status.replace('_', ' ')}</span></td>
                                            <td>
                                                <div style={{ display: 'flex', gap: '6px' }}>
                                                    <button className="btn btn-outline btn-sm" onClick={() => openEdit(v)}>Edit</button>
                                                    <button
                                                        className={`btn btn-sm ${v.status === 'out_of_service' ? 'btn-success' : 'btn-danger'}`}
                                                        onClick={() => toggleOutOfService(v)}
                                                    >
                                                        {v.status === 'out_of_service' ? 'Activate' : 'Decommission'}
                                                    </button>
                                                    <button className="btn btn-outline btn-sm" onClick={() => deleteVehicle(v.id)}>🗑️</button>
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
                                <h2 className="modal-title">{editingVehicle ? 'Edit Vehicle' : 'Add New Vehicle'}</h2>
                                <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
                            </div>
                            <form onSubmit={handleSubmit}>
                                <div className="modal-body">
                                    {error && <div className="alert alert-error">⚠️ {error}</div>}
                                    <div className="form-row">
                                        <div className="form-group">
                                            <label className="form-label">Name / Model *</label>
                                            <input className="form-input" value={form.name_model} onChange={e => setForm({ ...form, name_model: e.target.value })} required />
                                        </div>
                                        <div className="form-group">
                                            <label className="form-label">License Plate *</label>
                                            <input className="form-input" value={form.license_plate} onChange={e => setForm({ ...form, license_plate: e.target.value })} required />
                                        </div>
                                    </div>
                                    <div className="form-row">
                                        <div className="form-group">
                                            <label className="form-label">Max Load Capacity (kg) *</label>
                                            <input className="form-input" type="number" min="0.01" step="0.01" value={form.max_load_capacity_kg} onChange={e => setForm({ ...form, max_load_capacity_kg: e.target.value })} required />
                                        </div>
                                        <div className="form-group">
                                            <label className="form-label">Odometer (km)</label>
                                            <input className="form-input" type="number" min="0" value={form.odometer_km} onChange={e => setForm({ ...form, odometer_km: e.target.value })} />
                                        </div>
                                    </div>
                                    <div className="form-row">
                                        <div className="form-group">
                                            <label className="form-label">Vehicle Type</label>
                                            <select className="form-select" value={form.vehicle_type} onChange={e => setForm({ ...form, vehicle_type: e.target.value })}>
                                                <option value="truck">Truck</option>
                                                <option value="van">Van</option>
                                                <option value="bike">Bike</option>
                                            </select>
                                        </div>
                                        <div className="form-group">
                                            <label className="form-label">Region</label>
                                            <input className="form-input" value={form.region} onChange={e => setForm({ ...form, region: e.target.value })} placeholder="e.g. Mumbai" />
                                        </div>
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Acquisition Cost (₹)</label>
                                        <input className="form-input" type="number" min="0" value={form.acquisition_cost} onChange={e => setForm({ ...form, acquisition_cost: e.target.value })} />
                                    </div>
                                </div>
                                <div className="modal-footer">
                                    <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
                                    <button type="submit" className="btn btn-primary">{editingVehicle ? 'Update Vehicle' : 'Create Vehicle'}</button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
            </div>
        </Layout>
    );
}
