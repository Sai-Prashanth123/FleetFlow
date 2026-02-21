'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import Layout from '@/components/Layout';

export default function DashboardPage() {
    const { user, profile, loading: authLoading } = useAuth();
    const router = useRouter();
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [filterType, setFilterType] = useState('');
    const [filterStatus, setFilterStatus] = useState('');

    useEffect(() => {
        if (!authLoading && !user) router.replace('/login');
    }, [authLoading, user, router]);

    useEffect(() => {
        if (user) fetchDashboard();
    }, [user]);

    const fetchDashboard = async () => {
        try {
            const res = await fetch('/api/dashboard');
            const data = await res.json();
            setStats(data);
        } catch (err) {
            console.error('Dashboard fetch error:', err);
        } finally {
            setLoading(false);
        }
    };

    if (authLoading || !user) return <div className="loading-page"><div className="spinner" /></div>;

    return (
        <Layout>
            <div className="page-container">
                <div className="page-header">
                    <div>
                        <h1 className="page-title">Command Center</h1>
                        <p className="page-subtitle">
                            Welcome back, {profile?.full_name || 'User'}. Here&apos;s your fleet overview.
                        </p>
                    </div>
                    <div className="filters-bar">
                        <select className="filter-input" value={filterType} onChange={e => setFilterType(e.target.value)}>
                            <option value="">All Types</option>
                            <option value="truck">Truck</option>
                            <option value="van">Van</option>
                            <option value="bike">Bike</option>
                        </select>
                        <select className="filter-input" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
                            <option value="">All Status</option>
                            <option value="available">Available</option>
                            <option value="on_trip">On Trip</option>
                            <option value="in_shop">In Shop</option>
                            <option value="out_of_service">Out of Service</option>
                        </select>
                    </div>
                </div>

                {loading ? (
                    <div className="loading-page"><div className="spinner" /></div>
                ) : stats ? (
                    <>
                        <div className="stats-grid">
                            <div className="stat-card blue">
                                <div className="stat-card-header">
                                    <div className="stat-card-icon">🚛</div>
                                </div>
                                <div className="stat-card-value">{stats.activeFleet}</div>
                                <div className="stat-card-label">Active Fleet</div>
                            </div>

                            <div className="stat-card orange">
                                <div className="stat-card-header">
                                    <div className="stat-card-icon">🔧</div>
                                </div>
                                <div className="stat-card-value">{stats.maintenanceAlerts}</div>
                                <div className="stat-card-label">Maintenance Alerts</div>
                            </div>

                            <div className="stat-card green">
                                <div className="stat-card-header">
                                    <div className="stat-card-icon">📊</div>
                                </div>
                                <div className="stat-card-value">{stats.utilizationRate}%</div>
                                <div className="stat-card-label">Utilization Rate</div>
                            </div>

                            <div className="stat-card purple">
                                <div className="stat-card-header">
                                    <div className="stat-card-icon">📦</div>
                                </div>
                                <div className="stat-card-value">{stats.pendingCargo}</div>
                                <div className="stat-card-label">Pending Cargo</div>
                            </div>
                        </div>

                        <div className="stats-grid">
                            <div className="stat-card green">
                                <div className="stat-card-header">
                                    <div className="stat-card-icon">💰</div>
                                </div>
                                <div className="stat-card-value">₹{stats.totalRevenue?.toLocaleString()}</div>
                                <div className="stat-card-label">Total Revenue</div>
                            </div>

                            <div className="stat-card red">
                                <div className="stat-card-header">
                                    <div className="stat-card-icon">💸</div>
                                </div>
                                <div className="stat-card-value">₹{stats.totalExpenses?.toLocaleString()}</div>
                                <div className="stat-card-label">Total Expenses</div>
                            </div>

                            <div className="stat-card blue">
                                <div className="stat-card-header">
                                    <div className="stat-card-icon">👤</div>
                                </div>
                                <div className="stat-card-value">{stats.activeDrivers}</div>
                                <div className="stat-card-label">Active Drivers</div>
                            </div>

                            <div className="stat-card green">
                                <div className="stat-card-header">
                                    <div className="stat-card-icon">✅</div>
                                </div>
                                <div className="stat-card-value">{stats.completedTrips}</div>
                                <div className="stat-card-label">Completed Trips</div>
                            </div>
                        </div>

                        {/* Vehicle Status Breakdown */}
                        <div className="chart-section">
                            <h3 className="chart-title">Fleet Status Breakdown</h3>
                            {stats.vehiclesByStatus && Object.entries(stats.vehiclesByStatus).map(([status, count]) => (
                                <div className="metric-bar" key={status}>
                                    <div className="metric-bar-label">
                                        <span className={`status-pill ${status}`}>{status.replace('_', ' ')}</span>
                                    </div>
                                    <div className="metric-bar-track">
                                        <div
                                            className="metric-bar-fill"
                                            style={{
                                                width: `${stats.totalVehicles > 0 ? (count / stats.totalVehicles) * 100 : 0}%`,
                                                background: status === 'available' ? 'var(--accent-green)' :
                                                    status === 'on_trip' ? 'var(--accent-blue)' :
                                                        status === 'in_shop' ? 'var(--accent-orange)' : 'var(--accent-red)',
                                            }}
                                        />
                                    </div>
                                    <div className="metric-bar-value">{count} vehicles</div>
                                </div>
                            ))}
                        </div>
                    </>
                ) : (
                    <div className="empty-state">
                        <div className="empty-state-icon">📊</div>
                        <p className="empty-state-title">No data available</p>
                    </div>
                )}
            </div>
        </Layout>
    );
}
