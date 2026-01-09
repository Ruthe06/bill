import React, { useState, useEffect } from 'react';
import { db } from '../services/db';
import { Bell, AlertTriangle, ChevronRight, X } from 'lucide-react';

const NotificationCenter = ({ isOpen, onClose }) => {
    const [lowStockItems, setLowStockItems] = useState([]);

    useEffect(() => {
        const checkStock = async () => {
            const allProducts = await db.products.toArray();
            const low = allProducts.filter(p => p.stock <= (p.lowStockThreshold || 5));
            setLowStockItems(low);
        };
        if (isOpen) checkStock();
    }, [isOpen]);

    if (!isOpen) return null;

    return (
        <div className="notif-overlay" onClick={onClose}>
            <div className="notif-panel animate-fade-in" onClick={e => e.stopPropagation()}>
                <div className="notif-header">
                    <h3>Notifications</h3>
                    <button onClick={onClose} className="btn-icon"><X size={18} /></button>
                </div>

                <div className="notif-content">
                    {lowStockItems.length === 0 ? (
                        <div className="empty-notif">
                            <Bell size={32} />
                            <p>No new notifications</p>
                        </div>
                    ) : (
                        lowStockItems.map(item => (
                            <div key={item.id} className="notif-item">
                                <div className="notif-icon-box warn">
                                    <AlertTriangle size={18} />
                                </div>
                                <div className="notif-info">
                                    <p><strong>Low Stock Alert:</strong> {item.name}</p>
                                    <span>Current stock: {item.stock} (Threshold: {item.lowStockThreshold || 5})</span>
                                </div>
                                <ChevronRight size={16} color="#ccc" />
                            </div>
                        ))
                    )}
                </div>
            </div>
            <style>{`
        .notif-overlay {
          position: fixed;
          top: 0; left: 0; right: 0; bottom: 0;
          background: rgba(0,0,0,0.2);
          z-index: 3000;
          display: flex;
          justify-content: flex-end;
          padding: 10px;
        }
        .notif-panel {
          background: var(--surface);
          width: 90%;
          max-width: 350px;
          height: fit-content;
          max-height: 80vh;
          border-radius: var(--radius-lg);
          box-shadow: var(--shadow-lg);
          padding: var(--spacing-md);
          overflow-y: auto;
        }
        .notif-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: var(--spacing-md);
        }
        .notif-content {
          display: flex;
          flex-direction: column;
          gap: var(--spacing-sm);
        }
        .notif-item {
          display: flex;
          align-items: center;
          gap: var(--spacing-sm);
          padding: var(--spacing-sm);
          border-bottom: 1px solid var(--border);
        }
        .notif-icon-box {
          width: 36px; height: 36px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .notif-icon-box.warn { background: #FFF3E0; color: #E65100; }
        .notif-info { flex: 1; }
        .notif-info p { font-size: 0.875rem; margin: 0; }
        .notif-info span { font-size: 0.75rem; color: var(--text-secondary); }
        .empty-notif {
          text-align: center;
          padding: 2rem 0;
          color: var(--text-secondary);
        }
      `}</style>
        </div>
    );
};

export default NotificationCenter;
