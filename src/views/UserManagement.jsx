import React, { useState, useEffect } from 'react';
import { Search, Filter, Download, MoreVertical, Plus, ExternalLink, Trash2, ShieldOff, ShieldCheck, Eye, Loader2, Pencil, X, Save } from 'lucide-react';
import { supabase } from '../supabase';

const UserManagement = () => {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [openDropdownId, setOpenDropdownId] = useState(null);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [editingUser, setEditingUser] = useState(null);
    const [isSaving, setIsSaving] = useState(false);

    const fetchUsers = async () => {
        setLoading(true);
        try {
            const { data, error } = await supabase
                .from('users')
                .select('*')
                .order('created_at', { ascending: false });

            const { data: scansData, error: scansError } = await supabase
                .from('scans')
                .select('user_id');

            if (!error) {
                // Calculate scan counts
                const scanCounts = (scansData || []).reduce((acc, scan) => {
                    acc[scan.user_id] = (acc[scan.user_id] || 0) + 1;
                    return acc;
                }, {});

                const formattedUsers = data.map(u => ({
                    id: u.id,
                    fullname: u.fullname || 'N/A',
                    phone: u.phone || 'N/A',
                    position: u.position || 'N/A',
                    company: u.company || 'N/A',
                    email: u.email || 'N/A',
                    website: u.website || 'N/A',
                    address: u.address || 'N/A',
                    profileImage: u.profile_image_url || null,
                    qrImage: u.qr_image_url || null,
                    telephone: u.telephone || 'N/A',
                    status: u.status || 'Active',
                    scanCount: scanCounts[u.id] || 0
                }));
                setUsers(formattedUsers);
            }
        } catch (error) {
            console.error('Error fetching users:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchUsers();

        // Close dropdown when clicking outside
        const handleClickOutside = () => setOpenDropdownId(null);
        window.addEventListener('click', handleClickOutside);
        return () => window.removeEventListener('click', handleClickOutside);
    }, []);

    const handleAction = async (action, userId, currentStatus) => {
        setOpenDropdownId(null);
        if (action === 'delete') {
            if (!window.confirm('Are you sure you want to PERMANENTLY delete this user? This action cannot be reversed.')) return;
            try {
                const { error } = await supabase
                    .from('users')
                    .delete()
                    .eq('id', userId);

                if (!error) {
                    fetchUsers();
                } else {
                    alert(error.message);
                }
            } catch (error) {
                alert('Deletion failed');
            }
            return;
        }

        const newStatus = action === 'deactivate' ? 'Deactivated' : 'Active';
        try {
            const { error } = await supabase
                .from('users')
                .update({ status: newStatus })
                .eq('id', userId);

            if (!error) {
                fetchUsers();
            } else {
                alert(error.message);
            }
        } catch (error) {
            alert('Operation failed');
        }
    };

    const handleOpenEdit = (e, user) => {
        e.stopPropagation();
        setOpenDropdownId(null);
        setEditingUser({ ...user });
        setIsEditModalOpen(true);
    };

    const handleEditChange = (e) => {
        const { name, value } = e.target;
        setEditingUser(prev => ({ ...prev, [name]: value }));
    };

    const handleUpdateUser = async (e) => {
        e.preventDefault();
        setIsSaving(true);
        try {
            const { error } = await supabase
                .from('users')
                .update({
                    fullname: editingUser.fullname,
                    email: editingUser.email,
                    phone: editingUser.phone,
                    position: editingUser.position,
                    company: editingUser.company,
                    website: editingUser.website,
                    address: editingUser.address,
                    telephone: editingUser.telephone
                })
                .eq('id', editingUser.id);

            if (error) throw error;

            setIsEditModalOpen(false);
            fetchUsers();
        } catch (error) {
            alert('Update failed: ' + error.message);
        } finally {
            setIsSaving(false);
        }
    };

    const handleDownloadCard = (e, user) => {
        e.stopPropagation();
        setOpenDropdownId(null);
        if (!user.qrImage) {
            alert('No card image available for this user. You might need to re-generate it.');
            return;
        }

        const link = document.createElement('a');
        link.href = user.qrImage;
        link.download = `pertua-card-${user.fullname.replace(/\s+/g, '-')}.png`;
        link.target = "_blank";
        link.setAttribute('crossorigin', 'anonymous');
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const generateProfileLink = (user) => {
        const baseUrl = window.location.origin + window.location.pathname;
        const params = new URLSearchParams({ mode: 'scan', id: user.id });
        return `${baseUrl}?${params.toString()}`;
    };

    const filteredUsers = users.filter(u =>
        u.fullname.toLowerCase().includes(search.toLowerCase()) ||
        u.email.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <div className="animate-fade-in dashboard-view-container">
            <header style={{ marginBottom: '2.5rem' }}>
                <div>
                    <h1 style={{ fontSize: '2.5rem', fontWeight: '800', color: 'var(--text-main)', marginBottom: '0.75rem', letterSpacing: '-0.025em' }}>
                        User Management
                    </h1>
                    <p style={{ color: 'var(--text-muted)', fontSize: '1.125rem' }}>Manage your team and their digital business cards.</p>
                </div>
            </header>

            <div className="glass-card" style={{ border: '1px solid rgba(255,255,255,0.5)' }}>
                <div className="card-title-bar" style={{ padding: '1.5rem 2rem', background: 'rgba(248, 250, 252, 0.5)', borderBottom: '1px solid #e2e8f0' }}>
                    <div style={{ position: 'relative', flex: 1, maxWidth: '400px' }}>
                        <Search style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} size={18} />
                        <input
                            type="text"
                            placeholder="Search by name or email..."
                            className="form-input"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            style={{ paddingLeft: '3rem', height: '45px', borderRadius: '0.75rem' }}
                        />
                    </div>
                </div>

                <div className="table-container">
                    {loading ? (
                        <div style={{ textAlign: 'center', padding: '4rem' }}>
                            <Loader2 className="animate-spin" size={32} style={{ margin: '0 auto', color: 'var(--primary)' }} />
                            <p style={{ marginTop: '1rem', color: '#64748b' }}>Fetching team members...</p>
                        </div>
                    ) : (
                        <table>
                            <thead>
                                <tr>
                                    <th>Name</th>
                                    <th>Region/Company</th>
                                    <th>Contact</th>
                                    <th style={{ textAlign: 'center' }}>Total Scans</th>
                                    <th>Status</th>
                                    <th style={{ textAlign: 'center' }}>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredUsers.map((user, index) => {
                                    // Only pop UP if there are enough items above it to avoid top-clipping
                                    const isLastItems = index >= filteredUsers.length - 2 && index > 3;
                                    return (
                                        <tr key={user.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                            <td>
                                                <div className="user-cell" style={{ padding: '0.5rem 0' }}>
                                                    <div className="user-avatar" style={{
                                                        width: '42px',
                                                        height: '42px',
                                                        borderRadius: '12px',
                                                        overflow: 'hidden',
                                                        boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)'
                                                    }}>
                                                        {user.profileImage ? (
                                                            <img src={user.profileImage} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                                        ) : (
                                                            <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--primary)', color: 'white', fontWeight: '700' }}>
                                                                {user.fullname.split(' ').map(n => n[0]).join('')}
                                                            </div>
                                                        )}
                                                    </div>
                                                    <div>
                                                        <div style={{ fontWeight: '700', color: 'var(--text-main)' }}>{user.fullname}</div>
                                                        <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{user.email}</div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td>
                                                <div style={{ fontWeight: '500', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                    {user.company || user.address}
                                                </div>
                                            </td>
                                            <td>
                                                <div style={{ color: '#475569', fontWeight: '600' }}>{user.phone}</div>
                                            </td>
                                            <td style={{ textAlign: 'center' }}>
                                                <div style={{
                                                    display: 'inline-flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    background: '#eff6ff',
                                                    color: '#3b82f6',
                                                    minWidth: '32px',
                                                    height: '32px',
                                                    borderRadius: '99px',
                                                    fontSize: '0.875rem',
                                                    fontWeight: '700'
                                                }}>
                                                    {user.scanCount}
                                                </div>
                                            </td>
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
                                            <td>
                                                <div style={{
                                                    position: 'relative',
                                                    display: 'flex',
                                                    justifyContent: 'center',
                                                    zIndex: openDropdownId === user.id ? 1000 : 1
                                                }}>
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            setOpenDropdownId(openDropdownId === user.id ? null : user.id);
                                                        }}
                                                        className="btn-action-more"
                                                        style={{
                                                            width: '40px',
                                                            height: '40px',
                                                            borderRadius: '12px',
                                                            background: openDropdownId === user.id ? 'var(--primary)' : '#f1f5f9',
                                                            color: openDropdownId === user.id ? 'white' : '#64748b',
                                                            border: 'none',
                                                            cursor: 'pointer',
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'center',
                                                            transition: 'all 0.2s'
                                                        }}
                                                    >
                                                        <MoreVertical size={20} />
                                                    </button>

                                                    {openDropdownId === user.id && (
                                                        <div
                                                            className="glass-card animate-scale-in"
                                                            style={{
                                                                position: 'absolute',
                                                                top: isLastItems ? 'auto' : '100%',
                                                                bottom: isLastItems ? '100%' : 'auto',
                                                                marginTop: isLastItems ? '0' : '0.5rem',
                                                                marginBottom: isLastItems ? '0.5rem' : '0',
                                                                right: '0',
                                                                width: '240px',
                                                                zIndex: 100,
                                                                padding: '0.5rem',
                                                                boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
                                                                border: '1px solid rgba(255,255,255,0.8)',
                                                                textAlign: 'left'
                                                            }}
                                                            onClick={e => e.stopPropagation()}
                                                        >
                                                            <a
                                                                href={generateProfileLink(user)}
                                                                target="_blank"
                                                                className="dropdown-item"
                                                                style={{ textDecoration: 'none' }}
                                                            >
                                                                <Eye size={16} /> View Verification Page
                                                            </a>
                                                            <button
                                                                className="dropdown-item"
                                                                onClick={(e) => handleOpenEdit(e, user)}
                                                            >
                                                                <Pencil size={16} /> Edit Information
                                                            </button>
                                                            <button
                                                                className="dropdown-item"
                                                                onClick={(e) => handleDownloadCard(e, user)}
                                                                disabled={!user.qrImage}
                                                                style={{ opacity: user.qrImage ? 1 : 0.5 }}
                                                            >
                                                                <Download size={16} /> Download Front Card
                                                            </button>
                                                            <div style={{ height: '1px', background: '#f1f5f9', margin: '0.5rem 0' }} />
                                                            <button
                                                                className="dropdown-item"
                                                                onClick={() => handleAction(user.status === 'Active' ? 'deactivate' : 'activate', user.id, user.status)}
                                                                style={{ color: user.status === 'Active' ? '#f59e0b' : '#10b981' }}
                                                            >
                                                                {user.status === 'Active' ? (
                                                                    <><ShieldOff size={16} /> Deactivate User</>
                                                                ) : (
                                                                    <><ShieldCheck size={16} /> Activate User</>
                                                                )}
                                                            </button>
                                                            <button
                                                                className="dropdown-item delete"
                                                                onClick={() => handleAction('delete', user.id)}
                                                                style={{ color: '#ef4444' }}
                                                            >
                                                                <Trash2 size={16} /> Delete Permanently
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>

            {/* Edit Modal */}
            {isEditModalOpen && (
                <div style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'rgba(15, 23, 42, 0.4)',
                    backdropFilter: 'blur(8px)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 1000,
                    padding: '2rem'
                }} onClick={() => setIsEditModalOpen(false)}>
                    <div className="glass-card" style={{
                        maxWidth: '800px',
                        width: '100%',
                        maxHeight: '90vh',
                        overflowY: 'auto',
                        padding: 0
                    }} onClick={e => e.stopPropagation()}>
                        <header style={{
                            padding: '1.5rem 2rem',
                            borderBottom: '1px solid #f1f5f9',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            background: 'white'
                        }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                <div style={{ background: '#ecfdf5', color: '#10b981', padding: '0.75rem', borderRadius: '0.75rem' }}>
                                    <Pencil size={20} />
                                </div>
                                <div>
                                    <h2 style={{ fontSize: '1.25rem', fontWeight: '800', margin: 0 }}>Edit User Profile</h2>
                                    <p style={{ fontSize: '0.875rem', color: '#64748b', margin: 0 }}>ID: {editingUser.id.substring(0, 8)}...</p>
                                </div>
                            </div>
                            <button
                                onClick={() => setIsEditModalOpen(false)}
                                style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: '0.5rem' }}
                            >
                                <X size={24} />
                            </button>
                        </header>

                        <form onSubmit={handleUpdateUser} style={{ padding: '2rem' }}>
                            <div className="form-grid">
                                <div className="form-group">
                                    <label>Full Name</label>
                                    <input type="text" name="fullname" className="form-input" value={editingUser.fullname} onChange={handleEditChange} required />
                                </div>
                                <div className="form-group">
                                    <label>Email Address</label>
                                    <input type="email" name="email" className="form-input" value={editingUser.email} onChange={handleEditChange} required />
                                </div>
                                <div className="form-group">
                                    <label>Position</label>
                                    <input type="text" name="position" className="form-input" value={editingUser.position} onChange={handleEditChange} required />
                                </div>
                                <div className="form-group">
                                    <label>Company / Territory</label>
                                    <input type="text" name="company" className="form-input" value={editingUser.company} onChange={handleEditChange} required />
                                </div>
                                <div className="form-group">
                                    <label>Mobile Number</label>
                                    <input type="text" name="phone" className="form-input" value={editingUser.phone} onChange={handleEditChange} />
                                </div>
                                <div className="form-group">
                                    <label>Telephone</label>
                                    <input type="text" name="telephone" className="form-input" value={editingUser.telephone} onChange={handleEditChange} />
                                </div>
                                <div className="form-group">
                                    <label>Website</label>
                                    <input type="text" name="website" className="form-input" value={editingUser.website} onChange={handleEditChange} />
                                </div>
                                <div className="form-group full-width">
                                    <label>Office Address</label>
                                    <textarea
                                        name="address"
                                        className="form-input"
                                        rows="2"
                                        style={{ resize: 'none' }}
                                        value={editingUser.address}
                                        onChange={handleEditChange}
                                    ></textarea>
                                </div>
                            </div>

                            <div style={{ marginTop: '2.5rem', display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                                <button
                                    type="button"
                                    onClick={() => setIsEditModalOpen(false)}
                                    className="btn btn-secondary"
                                    style={{ width: 'auto', padding: '0.75rem 1.5rem' }}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSaving}
                                    className="btn btn-primary"
                                    style={{ width: 'auto', padding: '0.75rem 2.5rem' }}
                                >
                                    {isSaving ? (
                                        <Loader2 className="animate-spin" size={18} />
                                    ) : (
                                        <>Save Changes <Save size={18} style={{ marginLeft: '8px' }} /></>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default UserManagement;
