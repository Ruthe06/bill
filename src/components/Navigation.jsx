import React, { useState, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ShoppingCart, Package, FileBarChart, Bell } from 'lucide-react';
import { db } from '../services/db';
import NotificationCenter from './NotificationCenter';
import './Navigation.css';

const Navigation = () => {
    const [isNotifOpen, setIsNotifOpen] = useState(false);
    const [hasLowStock, setHasLowStock] = useState(false);

    useEffect(() => {
        const checkStock = async () => {
            const allProducts = await db.products.toArray();
            const low = allProducts.some(p => p.stock <= (p.lowStockThreshold || 5));
            setHasLowStock(low);
        };
        checkStock();
        // Re-check periodically or on interval
        const interval = setInterval(checkStock, 30000);
        return () => clearInterval(interval);
    }, []);

    const { user } = useAuth();

    return (
        <>
            <nav className="bottom-nav">
                {user.role === 'business_owner' && (
                    <>
                        <NavLink to="/dashboard" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                            <ShoppingCart size={24} />
                            <span>Billing</span>
                        </NavLink>
                        <NavLink to="/inventory" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                            <Package size={24} />
                            <span>Inventory</span>
                        </NavLink>
                        <button
                            className={`nav-item ${hasLowStock ? 'has-notification' : ''}`}
                            onClick={() => setIsNotifOpen(true)}
                            style={{ background: 'none', border: 'none', padding: '0', cursor: 'pointer' }}
                        >
                            <Bell size={24} />
                            <span>Alerts</span>
                        </button>
                    </>
                )}

                {user.role === 'admin' && (
                    <NavLink to="/admin/dashboard" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                        <Package size={24} /> {/* Using Package icon for Admin dashboard for now */}
                        <span>Admin</span>
                    </NavLink>
                )}

                <NavLink to="/reports" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                    <FileBarChart size={24} />
                    <span>Reports</span>
                </NavLink>
            </nav>
            <NotificationCenter isOpen={isNotifOpen} onClose={() => setIsNotifOpen(false)} />
        </>
    );
};

export default Navigation;
