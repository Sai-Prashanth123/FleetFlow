'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

const navItems = [
    {
        section: 'Overview', items: [
            { href: '/dashboard', label: 'Command Center', icon: '📊', roles: ['fleet_manager', 'dispatcher', 'safety_officer', 'financial_analyst'] },
        ]
    },
    {
        section: 'Operations', items: [
            { href: '/vehicles', label: 'Vehicle Registry', icon: '🚛', roles: ['fleet_manager', 'dispatcher'] },
            { href: '/trips', label: 'Trip Dispatcher', icon: '🗺️', roles: ['fleet_manager', 'dispatcher'] },
            { href: '/drivers', label: 'Driver Profiles', icon: '👤', roles: ['fleet_manager', 'dispatcher', 'safety_officer'] },
        ]
    },
    {
        section: 'Maintenance & Finance', items: [
            { href: '/maintenance', label: 'Service Logs', icon: '🔧', roles: ['fleet_manager', 'dispatcher'] },
            { href: '/expenses', label: 'Expense & Fuel', icon: '⛽', roles: ['fleet_manager', 'financial_analyst'] },
        ]
    },
    {
        section: 'Insights', items: [
            { href: '/analytics', label: 'Analytics', icon: '📈', roles: ['fleet_manager', 'financial_analyst'] },
        ]
    },
];

export default function Layout({ children }) {
    const pathname = usePathname();
    const { profile, signOut } = useAuth();

    const userRole = profile?.role || 'fleet_manager';

    return (
        <div className="app-layout">
            <aside className="sidebar" id="sidebar">
                <div className="sidebar-header">
                    <div className="sidebar-logo">
                        <div className="sidebar-logo-icon">🚀</div>
                        <span>FleetFlow</span>
                    </div>
                </div>
                <nav className="sidebar-nav">
                    {navItems.map((section) => {
                        const visibleItems = section.items.filter(item => item.roles.includes(userRole));
                        if (visibleItems.length === 0) return null;
                        return (
                            <div key={section.section}>
                                <div className="nav-section-label">{section.section}</div>
                                {visibleItems.map((item) => (
                                    <Link
                                        key={item.href}
                                        href={item.href}
                                        className={`nav-link ${pathname === item.href ? 'active' : ''}`}
                                    >
                                        <span className="nav-link-icon">{item.icon}</span>
                                        <span>{item.label}</span>
                                    </Link>
                                ))}
                            </div>
                        );
                    })}
                </nav>
                <div className="sidebar-footer">
                    <div className="user-badge">
                        <div className="user-avatar">
                            {(profile?.full_name || 'U')[0].toUpperCase()}
                        </div>
                        <div className="user-info">
                            <div className="user-name">{profile?.full_name || 'User'}</div>
                            <div className="user-role">{userRole.replace('_', ' ')}</div>
                        </div>
                    </div>
                    <button
                        className="btn btn-outline btn-sm"
                        onClick={signOut}
                        style={{ width: '100%', marginTop: '10px', justifyContent: 'center' }}
                    >
                        Sign Out
                    </button>
                </div>
            </aside>

            <button
                className="mobile-menu-btn"
                onClick={() => document.getElementById('sidebar').classList.toggle('open')}
            >
                ☰
            </button>

            <main className="main-content">
                {children}
            </main>
        </div>
    );
}
