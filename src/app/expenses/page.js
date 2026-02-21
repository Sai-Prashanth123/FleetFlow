'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import Layout from '@/components/Layout';

export default function ExpensesPage() {
    const { user, loading: authLoading } = useAuth();
    const router = useRouter();
    const [expenses, setExpenses] = useState([]);
    const [vehicles, setVehicles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [filterVehicle, setFilterVehicle] = useState('');
    const [form, setForm] = useState({
        vehicle_id: '', category: 'fuel', amount: '',
        fuel_liters: '', expense_date: new Date().toISOString().split('T')[0], notes: '',
    });

    useEffect(() => {
        if (!authLoading && !user) router.replace('/login');
    }, [authLoading, user, router]);

    useEffect(() => { if (user) fetchAll(); }, [user]);

    const fetchAll = async () => {
        try {
            const [expRes, vehRes] = await Promise.all([
                fetch('/api/expenses'), fetch('/api/vehicles'),
            ]);
            setExpenses(await expRes.json());
            setVehicles(await vehRes.json());
        } catch (err) { console.error(err); }
        finally { setLoading(false); }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        try {
            const res = await fetch('/api/expenses', {
                method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error);
            setSuccess('Expense recorded!');
            setShowModal(false);
            setForm({ vehicle_id: '', category: 'fuel', amount: '', fuel_liters: '', expense_date: new Date().toISOString().split('T')[0], notes: '' });
            fetchAll();
            setTimeout(() => setSuccess(''), 3000);
        } catch (err) { setError(err.message); }
    };

    // Compute Total Operational Cost per vehicle
    const expenseArr = Array.isArray(expenses) ? expenses : [];
    const vehicleOperationalCosts = {};
    expenseArr.forEach(e => {
        if (!vehicleOperationalCosts[e.vehicle_id]) {
            vehicleOperationalCosts[e.vehicle_id] = { fuel: 0, maintenance: 0, other: 0, total: 0 };
        }
        const amt = Number(e.amount || 0);
        if (e.category === 'fuel') vehicleOperationalCosts[e.vehicle_id].fuel += amt;
        else if (e.category === 'maintenance') vehicleOperationalCosts[e.vehicle_id].maintenance += amt;
        else vehicleOperationalCosts[e.vehicle_id].other += amt;
        vehicleOperationalCosts[e.vehicle_id].total += amt;
    });

    const filteredExpenses = filterVehicle
        ? expenseArr.filter(e => e.vehicle_id === filterVehicle)
        : expenseArr;

    if (authLoading || !user) return <div className="loading-page"><div className="spinner" /></div>;

    return (
        <Layout>
            <div className="page-container">
                <div className="page-header">
                    <div>
                        <h1 className="page-title">Expense & Fuel Logging</h1>
                        <p className="page-subtitle">Track fuel consumption, costs, and operational expenses</p>
                    </div>
                    <button className="btn btn-primary" onClick={() => { setError(''); setShowModal(true); }}>+ Add Expense</button>
                </div>

                {success && <div className="alert alert-success">✅ {success}</div>}
                {error && !showModal && <div className="alert alert-error">⚠️ {error}</div>}

                {/* Operational Cost Summary Cards */}
                {Array.isArray(vehicles) && vehicles.length > 0 && (
                    <div className="chart-section" style={{ marginBottom: '24px' }}>
                        <h3 className="chart-title">Total Operational Cost per Vehicle (Fuel + Maintenance)</h3>
                        {vehicles.map(v => {
                            const costs = vehicleOperationalCosts[v.id];
                            if (!costs) return null;
                            return (
                                <div className="metric-bar" key={v.id}>
                                    <div className="metric-bar-label">{v.name_model}<br /><span className="text-muted font-mono" style={{ fontSize: '0.7rem' }}>{v.license_plate}</span></div>
                                    <div className="metric-bar-track">
                                        <div
                                            className="metric-bar-fill"
                                            style={{
                                                width: `${Math.min(100, (costs.total / Math.max(...Object.values(vehicleOperationalCosts).map(c => c.total), 1)) * 100)}%`,
                                                background: 'linear-gradient(90deg, var(--accent-orange), var(--accent-red))',
                                            }}
                                        />
                                    </div>
                                    <div className="metric-bar-value">₹{costs.total.toLocaleString()}</div>
                                </div>
                            );
                        })}
                    </div>
                )}

                <div className="filters-bar">
                    <select className="filter-input" value={filterVehicle} onChange={e => setFilterVehicle(e.target.value)}>
                        <option value="">All Vehicles</option>
                        {Array.isArray(vehicles) && vehicles.map(v => (
                            <option key={v.id} value={v.id}>{v.name_model} ({v.license_plate})</option>
                        ))}
                    </select>
                </div>

                {loading ? (
                    <div className="loading-page"><div className="spinner" /></div>
                ) : (
                    <div className="table-container">
                        <div className="table-header">
                            <span className="table-title">Expense Records ({filteredExpenses.length})</span>
                        </div>
                        <div style={{ overflowX: 'auto' }}>
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th>Vehicle</th>
                                        <th>Category</th>
                                        <th>Amount (₹)</th>
                                        <th>Fuel (L)</th>
                                        <th>Date</th>
                                        <th>Notes</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredExpenses.length === 0 ? (
                                        <tr><td colSpan={6} style={{ textAlign: 'center', padding: '40px' }}>No expenses recorded.</td></tr>
                                    ) : filteredExpenses.map((e) => (
                                        <tr key={e.id}>
                                            <td>
                                                <div style={{ fontWeight: 600 }}>{e.vehicles?.name_model || '—'}</div>
                                                <div className="text-muted font-mono" style={{ fontSize: '0.75rem' }}>{e.vehicles?.license_plate}</div>
                                            </td>
                                            <td><span className={`status-pill ${e.category === 'fuel' ? 'on_trip' : e.category === 'maintenance' ? 'in_shop' : 'draft'}`}>{e.category}</span></td>
                                            <td style={{ fontWeight: 600 }}>₹{Number(e.amount).toLocaleString()}</td>
                                            <td>{e.fuel_liters ? `${Number(e.fuel_liters).toFixed(1)} L` : '—'}</td>
                                            <td>{e.expense_date}</td>
                                            <td style={{ maxWidth: '200px', whiteSpace: 'normal' }}>{e.notes || '—'}</td>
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
                                <h2 className="modal-title">Record Expense</h2>
                                <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
                            </div>
                            <form onSubmit={handleSubmit}>
                                <div className="modal-body">
                                    {error && <div className="alert alert-error">⚠️ {error}</div>}
                                    <div className="form-group">
                                        <label className="form-label">Vehicle *</label>
                                        <select className="form-select" value={form.vehicle_id} onChange={e => setForm({ ...form, vehicle_id: e.target.value })} required>
                                            <option value="">— Select vehicle —</option>
                                            {Array.isArray(vehicles) && vehicles.map(v => (
                                                <option key={v.id} value={v.id}>{v.name_model} ({v.license_plate})</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="form-row">
                                        <div className="form-group">
                                            <label className="form-label">Category *</label>
                                            <select className="form-select" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
                                                <option value="fuel">Fuel</option>
                                                <option value="maintenance">Maintenance</option>
                                                <option value="toll">Toll</option>
                                                <option value="other">Other</option>
                                            </select>
                                        </div>
                                        <div className="form-group">
                                            <label className="form-label">Amount (₹) *</label>
                                            <input className="form-input" type="number" min="0" step="0.01" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} required />
                                        </div>
                                    </div>
                                    {form.category === 'fuel' && (
                                        <div className="form-group">
                                            <label className="form-label">Fuel Liters</label>
                                            <input className="form-input" type="number" min="0" step="0.1" value={form.fuel_liters} onChange={e => setForm({ ...form, fuel_liters: e.target.value })} placeholder="e.g. 50.0" />
                                        </div>
                                    )}
                                    <div className="form-row">
                                        <div className="form-group">
                                            <label className="form-label">Date</label>
                                            <input className="form-input" type="date" value={form.expense_date} onChange={e => setForm({ ...form, expense_date: e.target.value })} />
                                        </div>
                                        <div className="form-group">
                                            <label className="form-label">Notes</label>
                                            <input className="form-input" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="Optional notes" />
                                        </div>
                                    </div>
                                </div>
                                <div className="modal-footer">
                                    <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
                                    <button type="submit" className="btn btn-primary">Record Expense</button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
            </div>
        </Layout>
    );
}
