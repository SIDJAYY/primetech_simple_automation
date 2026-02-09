import React from 'react';
import { LayoutDashboard, QrCode, Users, LogOut, Settings, BarChart3, User, History } from 'lucide-react';

const Sidebar = ({ activeTab, setActiveTab, onLogout }) => {
    const menuItems = [
        { id: 'overview', label: 'Overview', icon: LayoutDashboard },
        { id: 'generator', label: 'Card Generator', icon: QrCode },
        { id: 'users', label: 'User Management', icon: Users },
        { id: 'id-creation', label: 'ID Creation', icon: User },
    ];

    return (
        <aside className="sidebar">
            <div className="sidebar-logo" style={{ marginBottom: '2.0rem', padding: '0.0rem' }}>
                <img
                    src="/sidebar.png"
                    alt="Pertua Logo"
                    style={{
                        maxWidth: '100%',
                        height: 'auto',
                        maxHeight: '45px',
                        display: 'block',
                        objectFit: 'contain'
                    }}
                />
            </div>

            <nav className="sidebar-nav">
                {menuItems.map((item) => (
                    <button
                        key={item.id}
                        onClick={() => setActiveTab(item.id)}
                        className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
                    >
                        <item.icon className="nav-icon" />
                        <span className="nav-text">{item.label}</span>
                    </button>
                ))}
            </nav>

            <div className="sidebar-footer">
                <button className="nav-item" onClick={() => {
                    Object.keys(localStorage).forEach(key => {
                        if (key.startsWith('pertua_scanned_')) {
                            localStorage.removeItem(key);
                        }
                    });
                    alert('Scan cache cleared!');
                }}>
                    <History className="nav-icon" />
                    <span className="nav-text">Clear Scan</span>
                </button>
                <button className="nav-item" onClick={onLogout}>
                    <LogOut className="nav-icon" />
                    <span className="nav-text">Logout</span>
                </button>
            </div>
        </aside>
    );
};

export default Sidebar;
