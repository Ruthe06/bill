import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = ({ allowedRoles }) => {
    const { user, loading } = useAuth();
    const location = window.location.hash;

    if (loading) {
        return <div>Loading...</div>;
    }

    if (!user) {
        // Redirection logic based on path
        if (location.startsWith('#/admin')) {
            return <Navigate to="/admin/login" replace />;
        }
        return <Navigate to="/login" replace />;
    }

    if (allowedRoles && !allowedRoles.includes(user.role)) {
        const redirectPath = user.role === 'admin' ? '/admin/dashboard' : '/dashboard';
        // Prevent infinite loop if already at target
        if (location.includes(redirectPath)) {
            return <Outlet />;
        }
        return <Navigate to={redirectPath} replace />;
    }

    return <Outlet />;
};

export default ProtectedRoute;
