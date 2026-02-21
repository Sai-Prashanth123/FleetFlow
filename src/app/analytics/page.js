'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import Layout from '@/components/Layout';

export default function AnalyticsPage() {
    const { user, loading: authLoading } = useAuth();
    const router = useRouter();
    const [analytics, setAnalytics] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!authLoading && !user) router.replace('/login');
    }, [authLoading, user, router]);

    useEffect(() => { if (user) fetchAnalytics(); }, [user]);

    const fetchAnalytics = async () => {
        try {
            const res = await fetch('/api/analytics');
            setAnalytics(await res.json());
        } catch (err) { console.error(err); }
        finally { setLoading(false); }
    };

    const exportCSV = () => {
        if (!analytics?.vehicleAnalytics) return;
        const headers = ['Vehicle', 'License Plate', 'Status', 'Trips', 'Distance (km)', 'Revenue (₹)', 'Fuel Cost (₹)', 'Fuel (L)', 'Maintenance Cost (₹)', 'Operational Cost (₹)', 'Fuel Efficiency (km/L)', 'ROI (%)'];
        const rows = analytics.vehicleAnalytics.map(v => [
            v.name_model, v.license_plate, v.status, v.totalTrips, v.totalDistance,
            v.totalRevenue, v.totalFuelCost, v.totalFuelLiters, v.totalMaintenanceCost,
            v.totalOperationalCost, v.fuelEfficiency, v.roi,
        ]);
        const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `fleetflow_analytics_${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
        URL.revokeObjectURL(url);
    };

    const exportPDF = () => {
        if (!analytics?.vehicleAnalytics) return;
        const printWindow = window.open('', '_blank');
        const html = `
      <html><head><title>FleetFlow Analytics Report</title>
      <style>
        body { font-family: 'Inter', Arial, sans-serif; padding: 40px; color: #1a1a1a; }
        h1 { color: #3b82f6; margin-bottom: 8px; }
        h2 { color: #374151; margin-top: 24px; }
        .subtitle { color: #6b7280; margin-bottom: 24px; }
        table { width: 100%; border-collapse: collapse; margin-top: 16px; font-size: 12px; }
        th { background: #f3f4f6; text-align: left; padding: 10px 8px; border-bottom: 2px solid #d1d5db; font-weight: 600; }
        td { padding: 8px; border-bottom: 1px solid #e5e7eb; }
        .totals { background: #eff6ff; padding: 16px; border-radius: 8px; margin-top: 24px; }
        .totals span { display: inline-block; margin-right: 32px; }
        .totals strong { color: #3b82f6; }
        @media print { body { padding: 20px; } }
      </style></head><body>
      <h1>🚀 FleetFlow Analytics Report</h1>
      <p class="subtitle">Generated on ${new Date().toLocaleDateString('en-IN', { dateStyle: 'long' })}</p>
      
      <div class="totals">
        <h3>Fleet Totals</h3>
        <span>Revenue: <strong>₹${analytics.fleetTotals.totalRevenue.toLocaleString()}</strong></span>
        <span>Fuel Cost: <strong>₹${analytics.fleetTotals.totalFuelCost.toLocaleString()}</strong></span>
        <span>Maintenance: <strong>₹${analytics.fleetTotals.totalMaintenanceCost.toLocaleString()}</strong></span>
        <span>Total Trips: <strong>${analytics.fleetTotals.totalTrips}</strong></span>
        <span>Total Distance: <strong>${analytics.fleetTotals.totalDistance.toLocaleString()} km</strong></span>
      </div>

      <h2>Vehicle Performance</h2>
      <table>
        <thead><tr>
          <th>Vehicle</th><th>License</th><th>Trips</th><th>Distance</th><th>Revenue</th>
          <th>Fuel Cost</th><th>Maint. Cost</th><th>Fuel Eff.</th><th>ROI</th>
        </tr></thead>
        <tbody>
          ${analytics.vehicleAnalytics.map(v => `<tr>
            <td>${v.name_model}</td><td>${v.license_plate}</td><td>${v.totalTrips}</td>
            <td>${v.totalDistance} km</td><td>₹${v.totalRevenue.toLocaleString()}</td>
            <td>₹${v.totalFuelCost.toLocaleString()}</td><td>₹${v.totalMaintenanceCost.toLocaleString()}</td>
            <td>${v.fuelEfficiency} km/L</td><td>${v.roi}%</td>
          </tr>`).join('')}
        </tbody>
      </table>
      <script>setTimeout(() => window.print(), 500);</script>
      </body></html>`;
        printWindow.document.write(html);
        printWindow.document.close();
    };

    if (authLoading || !user) return <div className="loading-page"><div className="spinner" /></div>;

    return (
        <Layout>
            <div className="page-container">
                <div className="page-header">
                    <div>
                        <h1 className="page-title">Operational Analytics</h1>
                        <p className="page-subtitle">Fuel efficiency, vehicle ROI, and financial performance</p>
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                        <button className="btn btn-outline" onClick={exportCSV}>📥 Export CSV</button>
                        <button className="btn btn-primary" onClick={exportPDF}>📄 Export PDF</button>
                    </div>
                </div>

                {loading ? (
                    <div className="loading-page"><div className="spinner" /></div>
                ) : analytics ? (
                    <>
                        {/* Fleet Totals */}
                        <div className="stats-grid">
                            <div className="stat-card green">
                                <div className="stat-card-value">₹{analytics.fleetTotals?.totalRevenue?.toLocaleString()}</div>
                                <div className="stat-card-label">Total Revenue</div>
                            </div>
                            <div className="stat-card red">
                                <div className="stat-card-value">₹{analytics.fleetTotals?.totalOperationalCost?.toLocaleString()}</div>
                                <div className="stat-card-label">Operational Cost (Fuel + Maint.)</div>
                            </div>
                            <div className="stat-card blue">
                                <div className="stat-card-value">{analytics.fleetTotals?.totalDistance?.toLocaleString()} km</div>
                                <div className="stat-card-label">Total Distance</div>
                            </div>
                            <div className="stat-card purple">
                                <div className="stat-card-value">{analytics.fleetTotals?.totalTrips}</div>
                                <div className="stat-card-label">Completed Trips</div>
                            </div>
                        </div>

                        {/* Fuel Efficiency Chart */}
                        <div className="chart-section">
                            <h3 className="chart-title">Fuel Efficiency (km per Liter)</h3>
                            {analytics.vehicleAnalytics?.filter(v => v.fuelEfficiency !== 'N/A').length === 0 ? (
                                <p className="text-muted" style={{ padding: '20px 0' }}>No fuel efficiency data available. Add fuel expenses with liters and complete trips with distance to see this metric.</p>
                            ) : analytics.vehicleAnalytics?.filter(v => v.fuelEfficiency !== 'N/A').map(v => (
                                <div className="metric-bar" key={v.id}>
                                    <div className="metric-bar-label">{v.name_model}</div>
                                    <div className="metric-bar-track">
                                        <div
                                            className="metric-bar-fill"
                                            style={{
                                                width: `${Math.min(100, Number(v.fuelEfficiency) * 5)}%`,
                                                background: Number(v.fuelEfficiency) >= 8 ? 'var(--accent-green)' :
                                                    Number(v.fuelEfficiency) >= 4 ? 'var(--accent-orange)' : 'var(--accent-red)',
                                            }}
                                        />
                                    </div>
                                    <div className="metric-bar-value">{v.fuelEfficiency} km/L</div>
                                </div>
                            ))}
                        </div>

                        {/* Vehicle ROI Chart */}
                        <div className="chart-section">
                            <h3 className="chart-title">Vehicle ROI (Revenue - Costs) / Acquisition Cost</h3>
                            {analytics.vehicleAnalytics?.filter(v => v.roi !== 'N/A').length === 0 ? (
                                <p className="text-muted" style={{ padding: '20px 0' }}>No ROI data available. Ensure vehicles have acquisition costs and completed trips with revenue.</p>
                            ) : analytics.vehicleAnalytics?.filter(v => v.roi !== 'N/A').map(v => (
                                <div className="metric-bar" key={v.id}>
                                    <div className="metric-bar-label">{v.name_model}</div>
                                    <div className="metric-bar-track">
                                        <div
                                            className="metric-bar-fill"
                                            style={{
                                                width: `${Math.min(100, Math.max(0, Number(v.roi) * 5))}%`,
                                                background: Number(v.roi) >= 0 ? 'var(--accent-green)' : 'var(--accent-red)',
                                            }}
                                        />
                                    </div>
                                    <div className="metric-bar-value" style={{ color: Number(v.roi) >= 0 ? 'var(--accent-green)' : 'var(--accent-red)' }}>
                                        {v.roi}%
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Detailed Table */}
                        <div className="table-container">
                            <div className="table-header">
                                <span className="table-title">Vehicle Performance Breakdown</span>
                            </div>
                            <div style={{ overflowX: 'auto' }}>
                                <table className="data-table">
                                    <thead>
                                        <tr>
                                            <th>Vehicle</th>
                                            <th>License</th>
                                            <th>Trips</th>
                                            <th>Distance</th>
                                            <th>Revenue</th>
                                            <th>Fuel Cost</th>
                                            <th>Maint. Cost</th>
                                            <th>Op. Cost</th>
                                            <th>Fuel Eff.</th>
                                            <th>ROI</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {analytics.vehicleAnalytics?.map(v => (
                                            <tr key={v.id}>
                                                <td style={{ fontWeight: 600 }}>{v.name_model}</td>
                                                <td className="font-mono">{v.license_plate}</td>
                                                <td>{v.totalTrips}</td>
                                                <td>{v.totalDistance.toLocaleString()} km</td>
                                                <td style={{ color: 'var(--accent-green)' }}>₹{v.totalRevenue.toLocaleString()}</td>
                                                <td>₹{v.totalFuelCost.toLocaleString()}</td>
                                                <td>₹{v.totalMaintenanceCost.toLocaleString()}</td>
                                                <td style={{ fontWeight: 600 }}>₹{v.totalOperationalCost.toLocaleString()}</td>
                                                <td>{v.fuelEfficiency !== 'N/A' ? `${v.fuelEfficiency} km/L` : '—'}</td>
                                                <td style={{ color: v.roi !== 'N/A' && Number(v.roi) >= 0 ? 'var(--accent-green)' : 'var(--accent-red)', fontWeight: 600 }}>
                                                    {v.roi !== 'N/A' ? `${v.roi}%` : '—'}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </>
                ) : (
                    <div className="empty-state">
                        <div className="empty-state-icon">📈</div>
                        <p className="empty-state-title">No analytics data</p>
                    </div>
                )}
            </div>
        </Layout>
    );
}
