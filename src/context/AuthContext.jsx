import React, { createContext, useContext, useState, useEffect } from 'react';
import {
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    signOut,
    onAuthStateChanged
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '../services/firebase';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
            if (firebaseUser) {
                try {
                    // Fetch additional user profile from Firestore
                    const userDocRef = doc(db, "users", firebaseUser.uid);
                    const userDoc = await getDoc(userDocRef);

                    if (userDoc.exists()) {
                        setUser({
                            uid: firebaseUser.uid,
                            email: firebaseUser.email,
                            ...userDoc.data()
                        });
                    } else {
                        // Fallback if profile missing (shouldn't happen in normal flow)
                        setUser({
                            uid: firebaseUser.uid,
                            email: firebaseUser.email,
                            role: 'business_owner' // Default role to prevent routing crashes
                        });
                    }
                } catch (error) {
                    console.error("Error fetching user profile:", error);
                }
            } else {
                setUser(null);
            }
            setLoading(false);
        });

        return unsubscribe;
    }, []);

    const login = async (email, password) => {
        try {
            await signInWithEmailAndPassword(auth, email, password);
            return { success: true };
        } catch (error) {
            throw new Error(error.message);
        }
    };

    const signup = async (userData) => {
        try {
            // Create Auth User
            const userCredential = await createUserWithEmailAndPassword(auth, userData.email, userData.password);
            const { uid } = userCredential.user;

            // Create Firestore Profile
            await setDoc(doc(db, "users", uid), {
                ownerName: userData.ownerName,
                upiId: userData.upiId,
                email: userData.email, // Save email for Admin Panel visibility
                role: 'business_owner',
                createdAt: new Date().toISOString()
            });

            return { success: true, uid };
        } catch (error) {
            throw new Error(error.message);
        }
    };

    // TEMPORARY: Helper to seed admin user since we don't have a backend script
    const seedAdmin = async () => {
        const email = "admin@bii.com";
        const password = "admin123";
        try {
            // Try to login first
            await signInWithEmailAndPassword(auth, email, password);
            console.log("Admin already exists.");
            return { success: true, message: "Admin already exists." };
        } catch (error) {
            if (error.code === 'auth/user-not-found' || error.code === 'auth/invalid-credential') {
                try {
                    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
                    const { uid } = userCredential.user;
                    await setDoc(doc(db, "users", uid), {
                        username: 'admin',
                        email: email,
                        role: 'admin',
                        createdAt: new Date().toISOString()
                    });
                    return { success: true, message: "Admin created successfully." };
                } catch (createError) {
                    throw new Error(createError.message);
                }
            }
            throw new Error(error.message);
        }
    };

    const logout = async () => {
        try {
            await signOut(auth);
            setUser(null);
            sessionStorage.clear(); // Clear any old junk
        } catch (error) {
            console.error("Logout failed:", error);
        }
    };

    const value = {
        user,
        loading,
        login,
        signup,
        seedAdmin, // Exported for manual invocation
        logout
    };

    return (
        <AuthContext.Provider value={value}>
            {!loading && children}
        </AuthContext.Provider>
    );
};
