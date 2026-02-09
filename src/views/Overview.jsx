import React, { useState, useEffect } from 'react';
import { Users, QrCode, TrendingUp, ShieldCheck, Loader2 } from 'lucide-react';
import { supabase } from '../supabase';

const Overview = () => {
    const [stats, setStats] = useState([
        { label: 'Total Cards', value: '...', icon: QrCode, color: '#1a4a3a', bg: '#dcfce7' },
        { label: 'Active Users', value: '...', icon: Users, color: '#ce2228', bg: '#fee2e2' },
        { label: 'Scans Today', value: '...', icon: TrendingUp, color: '#2563eb', bg: '#dbeafe' },
        { label: 'Verified', value: '...', icon: ShieldCheck, color: '#844d19', bg: '#fef3c7' },
    ]);
    const [recentUsers, setRecentUsers] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const { data: allUsers, error: userError } = await supabase
                    .from('users')
                    .select('*');

                // Get Scans
                const { data: allScans, error: scanError } = await supabase
                    .from('scans')
                    .select('user_id, scanned_at');

                if (!userError && allUsers) {
                    const activeUsers = allUsers.filter(u => u.status === 'Active');
                    const verifiedRate = allUsers.length > 0
                        ? Math.round((activeUsers.length / allUsers.length) * 100)
                        : 0;

                    // Calculate today's scans
                    const today = new Date();
                    today.setHours(0, 0, 0, 0);

                    const todayScansCount = allScans ? allScans.filter(s => new Date(s.scanned_at) >= today).length : 0;

                    // Calculate scans per user
                    const scanCounts = (allScans || []).reduce((acc, scan) => {
                        acc[scan.user_id] = (acc[scan.user_id] || 0) + 1;
                        return acc;
                    }, {});

                    setStats([
                        { label: 'Total Cards', value: allUsers.length.toString(), icon: QrCode, color: '#1a4a3a', bg: '#dcfce7' },
                        { label: 'Active Personnel', value: activeUsers.length.toString(), icon: Users, color: '#ce2228', bg: '#fee2e2' },
                        { label: 'Scans Today', value: todayScansCount.toString(), icon: TrendingUp, color: '#2563eb', bg: '#dbeafe' },
                        { label: 'Verification Rate', value: `${verifiedRate}%`, icon: ShieldCheck, color: '#844d19', bg: '#fef3c7' },
                    ]);

                    // Get last 5 users formatted
                    const latest = [...allUsers]
                        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
                        .slice(0, 5)
                        .map(u => ({
                            fullname: u.fullname,
                            position: u.position,
                            status: u.status,
                            profileImage: u.profile_image_url,
                            date: new Date(u.created_at).toLocaleDateString(),
                            scanCount: scanCounts[u.id] || 0
                        }));

                    setRecentUsers(latest);
                }
            } catch (error) {
                console.error('Overview fetch error:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchStats();
    }, []);

    return (
        <div className="animate-fade-in dashboard-view-container">
            <header style={{ marginBottom: '2.5rem' }}>
                <h1 style={{ fontSize: '2.5rem', fontWeight: '800', color: 'var(--text-main)', marginBottom: '0.75rem', letterSpacing: '-0.025em' }}>
                    Dashboard Overview
                </h1>
                <p style={{ color: 'var(--text-muted)', fontSize: '1.125rem' }}>Monitor your digital card ecosystem in real-time.</p>
            </header>

            <div className="stats-grid" style={{ marginBottom: '3rem' }}>
                {stats.map((stat, index) => (
                    <div key={index} className="glass-card" style={{ padding: '1.75rem', display: 'flex', alignItems: 'center', gap: '1.5rem', border: '1px solid rgba(255,255,255,0.5)' }}>
                        <div className="stats-icon" style={{ backgroundColor: stat.bg, width: '64px', height: '64px', borderRadius: '1.25rem' }}>
                            <stat.icon size={28} color={stat.color} />
                        </div>
                        <div className="stats-info">
                            <h3 style={{ fontSize: '0.875rem', fontWeight: '600', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>{stat.label}</h3>
                            <p style={{ fontSize: '1.75rem', fontWeight: '800', color: 'var(--text-main)', margin: 0 }}>{stat.value}</p>
                        </div>
                    </div>
                ))}
            </div>

            <div className="glass-card" style={{ border: '1px solid rgba(255,255,255,0.5)' }}>
                <div className="card-title-bar" style={{ padding: '1.75rem 2rem' }}>
                    <h2 style={{ fontSize: '1.25rem', fontWeight: '800', color: 'var(--text-main)' }}>Recent Activity</h2>
                    <div style={{ padding: '0.5rem 1rem', background: '#f1f5f9', borderRadius: '0.75rem', fontSize: '0.75rem', fontWeight: '700', color: '#64748b' }}>
                        LIVE UPDATE
                    </div>
                </div>
                <div className="table-container">
                    {loading ? (
                        <div style={{ textAlign: 'center', padding: '4rem' }}>
                            <Loader2 className="animate-spin" size={32} style={{ margin: '0 auto', color: 'var(--primary)' }} />
                            <p style={{ marginTop: '1rem', color: '#64748b', fontWeight: '500' }}>Syncing data...</p>
                        </div>
                    ) : (
                        <table>
                            <thead>
                                <tr>
                                    <th>Card Holder</th>
                                    <th>Position</th>
                                    <th>Status</th>
                                    <th>Total Scans</th>
                                    <th>Date Generated</th>
                                </tr>
                            </thead>
                            <tbody>
                                {recentUsers.map((user, i) => (
                                    <tr key={i} style={{ transition: 'background 0.2s' }}>
                                        <td>
                                            <div className="user-cell">
                                                <div className="user-avatar" style={{
                                                    width: '40px',
                                                    height: '40px',
                                                    borderRadius: '12px',
                                                    overflow: 'hidden',
                                                    boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)'
                                                }}>
                                                    {user.profileImage ? (
                                                        <img src={user.profileImage} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                                    ) : (
                                                        <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--primary)', color: 'white' }}>
                                                            {user.fullname.split(' ').map(n => n[0]).join('')}
                                                        </div>
                                                    )}
                                                </div>
                                                <div style={{ fontWeight: '700' }}>{user.fullname}</div>
                                            </div>
                                        </td>
                                        <td>{user.position}</td>
                                        <td>
                                            <span className={`status-badge`} style={{
                                                background: user.status === 'Active' ? '#f0fdf4' : '#fef2f2',
                                                color: user.status === 'Active' ? '#16a34a' : '#dc2626',
                                                padding: '0.4rem 1rem',
                                                borderRadius: '2rem',
                                                fontSize: '0.75rem',
                                                fontWeight: '700'
                                            }}>
                                                {user.status}
                                            </span>
                                        </td>
                                        <td style={{ textAlign: 'center' }}>
                                            <div style={{
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                gap: '0.5rem',
                                                background: '#f8fafc',
                                                padding: '0.25rem 0.75rem',
                                                borderRadius: '2rem',
                                                fontSize: '0.875rem',
                                                fontWeight: '700',
                                                color: '#475569'
                                            }}>
                                                {user.scanCount}
                                            </div>
                                        </td>
                                        <td style={{ color: 'var(--text-muted)' }}>{user.date.split(',')[0]}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Overview;
