import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../services/firebase';
import { Save, User, CreditCard } from 'lucide-react';

const Settings = () => {
    const { user, setUser } = useAuth();
    const [formData, setFormData] = useState({
        ownerName: user?.ownerName || '',
        upiId: user?.upiId || ''
    });
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState({ type: '', text: '' });

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.id]: e.target.value
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setMessage({ type: '', text: '' });

        try {
            if (!user?.uid) throw new Error("User not authenticated properly.");

            const userRef = doc(db, "users", user.uid);
            await updateDoc(userRef, {
                ownerName: formData.ownerName,
                upiId: formData.upiId
            });

            // Update session state (local cache)
            const updatedUser = { ...user, ...formData };
            setUser(updatedUser);
            // We can rely on AuthContext reloading, but this is faster for UI

            setMessage({ type: 'success', text: 'Settings updated successfully!' });
        } catch (error) {
            console.error(error);
            setMessage({ type: 'error', text: 'Failed to update settings.' });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="container animate-fade-in">
            <header className="page-header">
                <h1>Settings</h1>
            </header>

            <div className="card" style={{ maxWidth: '500px', margin: '2rem auto' }}>
                <form onSubmit={handleSubmit}>
                    <div className="input-group">
                        <label className="input-label" htmlFor="ownerName">
                            <User size={16} style={{ marginRight: '4px' }} />
                            Owner Name
                        </label>
                        <input
                            type="text"
                            id="ownerName"
                            className="input-field"
                            value={formData.ownerName}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="input-group">
                        <label className="input-label" htmlFor="upiId">
                            <CreditCard size={16} style={{ marginRight: '4px' }} />
                            UPI ID
                        </label>
                        <input
                            type="text"
                            id="upiId"
                            className="input-field"
                            value={formData.upiId}
                            onChange={handleChange}
                            placeholder="e.g. name@upi"
                            required
                        />
                        <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                            Used for generating QR codes on bills.
                        </p>
                    </div>

                    {message.text && (
                        <div style={{
                            padding: '10px',
                            borderRadius: 'var(--radius-md)',
                            marginBottom: '1rem',
                            backgroundColor: message.type === 'success' ? '#E8F5E9' : '#FFEBEE',
                            color: message.type === 'success' ? '#2E7D32' : '#C62828',
                            fontSize: '0.9rem'
                        }}>
                            {message.text}
                        </div>
                    )}

                    <button type="submit" className="btn btn-primary full-width" disabled={loading}>
                        <Save size={18} />
                        {loading ? 'Saving...' : 'Save Settings'}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default Settings;
