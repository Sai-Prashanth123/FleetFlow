'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

export default function LoginPage() {
    const [isSignUp, setIsSignUp] = useState(false);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [fullName, setFullName] = useState('');
    const [role, setRole] = useState('dispatcher');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [loading, setLoading] = useState(false);
    const router = useRouter();
    const { signIn, signUp } = useAuth();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');
        setLoading(true);

        try {
            if (isSignUp) {
                if (!fullName.trim()) {
                    setError('Full name is required');
                    setLoading(false);
                    return;
                }
                await signUp(email, password, fullName, role);
                setSuccess('Account created! You can now sign in.');
                setIsSignUp(false);
            } else {
                await signIn(email, password);
                router.push('/dashboard');
            }
        } catch (err) {
            setError(err.message || 'An error occurred');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="login-page">
            <div className="login-card">
                <div className="login-header">
                    <div className="login-logo">
                        <div className="login-logo-icon">🚀</div>
                        <span className="login-logo-text">FleetFlow</span>
                    </div>
                    <p className="login-subtitle">Fleet & Logistics Management System</p>
                </div>

                <div className="login-tabs">
                    <button
                        className={`login-tab ${!isSignUp ? 'active' : ''}`}
                        onClick={() => { setIsSignUp(false); setError(''); setSuccess(''); }}
                    >
                        Sign In
                    </button>
                    <button
                        className={`login-tab ${isSignUp ? 'active' : ''}`}
                        onClick={() => { setIsSignUp(true); setError(''); setSuccess(''); }}
                    >
                        Sign Up
                    </button>
                </div>

                {error && <div className="alert alert-error">⚠️ {error}</div>}
                {success && <div className="alert alert-success">✅ {success}</div>}

                <form onSubmit={handleSubmit}>
                    {isSignUp && (
                        <div className="form-group">
                            <label className="form-label">Full Name</label>
                            <input
                                type="text"
                                className="form-input"
                                placeholder="Enter your full name"
                                value={fullName}
                                onChange={(e) => setFullName(e.target.value)}
                                required
                            />
                        </div>
                    )}

                    <div className="form-group">
                        <label className="form-label">Email Address</label>
                        <input
                            type="email"
                            className="form-input"
                            placeholder="you@company.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label">Password</label>
                        <input
                            type="password"
                            className="form-input"
                            placeholder="Enter your password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            minLength={6}
                        />
                    </div>

                    {isSignUp && (
                        <div className="form-group">
                            <label className="form-label">Role</label>
                            <select
                                className="form-select"
                                value={role}
                                onChange={(e) => setRole(e.target.value)}
                            >
                                <option value="fleet_manager">Fleet Manager</option>
                                <option value="dispatcher">Dispatcher</option>
                                <option value="safety_officer">Safety Officer</option>
                                <option value="financial_analyst">Financial Analyst</option>
                            </select>
                        </div>
                    )}

                    <button
                        type="submit"
                        className="btn btn-primary"
                        disabled={loading}
                        style={{ width: '100%', justifyContent: 'center', marginTop: '8px', padding: '12px' }}
                    >
                        {loading ? (
                            <span className="spinner" style={{ width: '18px', height: '18px', borderWidth: '2px' }} />
                        ) : (
                            isSignUp ? 'Create Account' : 'Sign In'
                        )}
                    </button>
                </form>
            </div>
        </div>
    );
}
