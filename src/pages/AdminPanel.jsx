import React, { useState, useEffect } from 'react';
import { collection, getDocs, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../services/firebase';
import './AdminPanel.css';

const AdminPanel = () => {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [editingUser, setEditingUser] = useState(null);
    const [editForm, setEditForm] = useState({
        ownerName: '',
        upiId: '',
    });

    useEffect(() => {
        loadUsers();
    }, []);

    const loadUsers = async () => {
        setLoading(true);
        try {
            const querySnapshot = await getDocs(collection(db, 'users'));
            const allUsers = querySnapshot.docs.map(d => ({ id: d.id, ...d.data() }));
            // Filter only business owners
            setUsers(allUsers.filter(u => u.role === 'business_owner'));
        } catch (e) {
            console.error(e);
        }
        setLoading(false);
    };

    const handleToggleStatus = async (user) => {
        const newStatus = user.status === 'disabled' ? 'active' : 'disabled';
        await updateDoc(doc(db, 'users', user.id), { status: newStatus });
        loadUsers();
    };

    const handleDeleteUser = async (id) => {
        if (window.confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
            await deleteDoc(doc(db, 'users', id));
            loadUsers();
        }
    };

    const handleResetPassword = async (user) => {
        alert("Password reset must be done via the Login page 'Forgot Password' flow in Firebase.");
    };

    const startEdit = (user) => {
        setEditingUser(user);
        setEditForm({
            ownerName: user.ownerName,
            upiId: user.upiId
        });
    };

    const handleUpdateUser = async (e) => {
        e.preventDefault();
        try {
            await updateDoc(doc(db, 'users', editingUser.id), editForm);
            setEditingUser(null);
            loadUsers();
            alert('User updated successfully!');
        } catch (err) {
            alert('Error updating user: ' + err.message);
        }
    };

    return (
        <div className="admin-panel">
            <div className="admin-header">
                <h1>Admin Dashboard</h1>
                <div className="admin-stats">
                    <div className="stat-card">
                        <h3>Total Users</h3>
                        <p>{users.length}</p>
                    </div>
                    <div className="stat-card">
                        <h3>Active Users</h3>
                        <p>{users.filter(u => u.status === 'active').length}</p>
                    </div>
                </div>
            </div>

            <div className="admin-content">
                <h2>Business Owners</h2>
                {loading ? (
                    <p>Loading users...</p>
                ) : (
                    <div className="table-responsive">
                        <table className="admin-table">
                            <thead>
                                <tr>
                                    <th>Owner Name</th>
                                    <th>Username</th>
                                    <th>UPI ID</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {users.map(user => (
                                    <tr key={user.id}>
                                        <td>{user.ownerName}</td>
                                        <td>{user.username}</td>
                                        <td>{user.upiId}</td>
                                        <td>
                                            <span className={`status-badge ${user.status}`}>
                                                {user.status}
                                            </span>
                                        </td>
                                        <td className="actions-cell">
                                            <button onClick={() => startEdit(user)} className="btn-edit">Edit</button>
                                            <button onClick={() => handleResetPassword(user)} className="btn-reset">Reset PW</button>
                                            <button
                                                onClick={() => handleToggleStatus(user)}
                                                className={user.status === 'active' ? 'btn-disable' : 'btn-enable'}
                                            >
                                                {user.status === 'active' ? 'Disable' : 'Enable'}
                                            </button>
                                            <button onClick={() => handleDeleteUser(user.id)} className="btn-delete">Delete</button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {editingUser && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <h3>Edit Business Owner</h3>
                        <form onSubmit={handleUpdateUser}>
                            <div className="form-group">
                                <label>Owner Name</label>
                                <input
                                    type="text"
                                    value={editForm.ownerName}
                                    onChange={e => setEditForm({ ...editForm, ownerName: e.target.value })}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label>UPI ID</label>
                                <input
                                    type="text"
                                    value={editForm.upiId}
                                    onChange={e => setEditForm({ ...editForm, upiId: e.target.value })}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label>Username</label>
                                <input
                                    type="text"
                                    value={editForm.username}
                                    onChange={e => setEditForm({ ...editForm, username: e.target.value })}
                                    required
                                />
                            </div>
                            <div className="modal-actions">
                                <button type="button" onClick={() => setEditingUser(null)} className="btn-cancel">Cancel</button>
                                <button type="submit" className="btn-save">Save Changes</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminPanel;
