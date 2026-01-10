import React, { useState, useEffect } from 'react';
import { db } from '../services/db';
import './AdminPanel.css'; // I'll create this

const AdminPanel = () => {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [editingUser, setEditingUser] = useState(null);
    const [editForm, setEditForm] = useState({
        ownerName: '',
        upiId: '',
        username: ''
    });

    useEffect(() => {
        loadUsers();
    }, []);

    const loadUsers = async () => {
        setLoading(true);
        const allUsers = await db.business_users.toArray();
        setUsers(allUsers);
        setLoading(false);
    };

    const handleToggleStatus = async (user) => {
        const newStatus = user.status === 'active' ? 'disabled' : 'active';
        await db.business_users.update(user.id, { status: newStatus });
        loadUsers();
    };

    const handleDeleteUser = async (id) => {
        if (window.confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
            await db.business_users.delete(id);
            loadUsers();
        }
    };

    const handleResetPassword = async (user) => {
        const newPassword = window.prompt(`Enter new password for ${user.username}:`);
        if (newPassword) {
            await db.business_users.update(user.id, { password: newPassword });
            alert('Password updated successfully!');
        }
    };

    const startEdit = (user) => {
        setEditingUser(user);
        setEditForm({
            ownerName: user.ownerName,
            upiId: user.upiId,
            username: user.username
        });
    };

    const handleUpdateUser = async (e) => {
        e.preventDefault();
        try {
            await db.business_users.update(editingUser.id, editForm);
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
