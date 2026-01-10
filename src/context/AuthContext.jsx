import React, { createContext, useContext, useState, useEffect } from 'react';
import { db } from '../services/db';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const initAuth = async () => {
            // Check if user is logged in (session storage for demo)
            const savedUser = sessionStorage.getItem('currentUser');
            if (savedUser) {
                setUser(JSON.parse(savedUser));
            }

            // Seed default admin if not exists
            const adminCount = await db.admin.count();
            if (adminCount === 0) {
                await db.admin.add({
                    username: 'admin',
                    password: 'admin123' // In a real app, this would be hashed
                });
            }
            setLoading(false);
        };

        initAuth();
    }, []);

    const login = async (username, password, requiredRole) => {
        // Check Admin table if required role is admin
        if (requiredRole === 'admin') {
            const foundAdmin = await db.admin.where({ username, password }).first();
            if (foundAdmin) {
                const userSession = { id: foundAdmin.id, username: foundAdmin.username, role: 'admin' };
                setUser(userSession);
                sessionStorage.setItem('currentUser', JSON.stringify(userSession));
                return { success: true, role: 'admin' };
            }
            throw new Error('Invalid admin credentials');
        }

        // Check Business Users table
        const foundUser = await db.business_users.where({ username, password }).first();
        if (foundUser) {
            if (foundUser.status === 'disabled') {
                throw new Error('This account has been disabled.');
            }
            if (requiredRole === 'business_owner') {
                const userSession = {
                    id: foundUser.id,
                    username: foundUser.username,
                    ownerName: foundUser.ownerName,
                    upiId: foundUser.upiId,
                    role: 'business_owner'
                };
                setUser(userSession);
                sessionStorage.setItem('currentUser', JSON.stringify(userSession));
                return { success: true, role: 'business_owner' };
            }
        }

        throw new Error('Invalid username or password');
    };

    const signup = async (ownerData) => {
        // Check if username exists in both tables
        const adminExists = await db.admin.where({ username: ownerData.username }).first();
        const userExists = await db.business_users.where({ username: ownerData.username }).first();

        if (adminExists || userExists) {
            throw new Error('Username already exists');
        }

        const id = await db.business_users.add({
            ...ownerData,
            status: 'active'
        });

        return { success: true, id };
    };

    const logout = () => {
        setUser(null);
        sessionStorage.removeItem('currentUser');
    };

    const value = {
        user,
        loading,
        login,
        signup,
        logout
    };

    return (
        <AuthContext.Provider value={value}>
            {!loading && children}
        </AuthContext.Provider>
    );
};
