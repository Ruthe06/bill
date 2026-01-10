import React from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import Navigation from '../components/Navigation';
import { useAuth } from '../context/AuthContext';
import { LogOut, User } from 'lucide-react';

const AppLayout = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <div className="app-container" style={{ paddingBottom: '70px', paddingTop: '60px' }}>
            <header className="app-header" style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                height: '60px',
                background: 'white',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '0 20px',
                boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                zIndex: 1000
            }}>
                <div className="user-info" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <User size={20} color="#667eea" />
                    <span style={{ fontWeight: '600', color: '#4a5568' }}>
                        {user.role === 'admin' ? 'Admin' : (user.ownerName || user.username)}
                    </span>
                </div>
                <button
                    onClick={handleLogout}
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '5px',
                        background: '#fff5f5',
                        color: '#c53030',
                        border: '1px solid #feb2b2',
                        padding: '6px 12px',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        fontWeight: '500'
                    }}
                >
                    <LogOut size={18} />
                    Logout
                </button>
            </header>
            <main className="main-content">
                <Outlet />
            </main>
            <Navigation />
        </div>
    );
};

export default AppLayout;
