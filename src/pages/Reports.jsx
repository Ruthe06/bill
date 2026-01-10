import React, { useState, useEffect } from 'react';
import { Download, TrendingUp, Calendar, FileText } from 'lucide-react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../services/firebase';
import { exportSalesExcel } from '../services/excel';

const Reports = () => {
    const [bills, setBills] = useState([]);
    const [stats, setStats] = useState({ today: 0, month: 0, total: 0 });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadData = async () => {
            try {
                const querySnapshot = await getDocs(collection(db, 'bills'));
                const allBills = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                // Sort by date desc
                allBills.sort((a, b) => new Date(b.date) - new Date(a.date));
                setBills(allBills);
                calculateStats(allBills);
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        };
        loadData();
    }, []);

    const calculateStats = (data) => {
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
        const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();

        let todayTotal = 0;
        let monthTotal = 0;
        let grandTotal = 0;

        data.forEach(bill => {
            const billDate = new Date(bill.date).getTime();
            const amount = bill.totalAmount || 0;

            grandTotal += amount;
            if (billDate >= today) todayTotal += amount;
            if (billDate >= thisMonth) monthTotal += amount;
        });

        setStats({ today: todayTotal, month: monthTotal, total: grandTotal });
    };

    const handleExport = () => {
        const exportData = bills.map(bill => ({
            'Bill ID': bill.id,
            'Date': new Date(bill.date).toLocaleDateString(),
            'Time': new Date(bill.date).toLocaleTimeString(),
            'Customer': bill.customerName || 'Walk-in',
            'Total Amount': bill.totalAmount,
            'Items': bill.items.map(i => `${i.name} (x${i.qty})`).join(', '),
            'Payment Status': bill.paymentStatus
        }));

        exportSalesExcel(exportData, `Sales_Report_${new Date().toISOString().slice(0, 10)}.xlsx`);
    };

    return (
        <div className="container animate-fade-in" style={{ paddingBottom: '80px' }}>
            <header className="page-header" style={{ padding: '1rem 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h1>Reports</h1>
                <button className="btn btn-primary" onClick={handleExport} disabled={bills.length === 0}>
                    <Download size={20} />
                    <span>Export Excel</span>
                </button>
            </header>

            <div className="stats-grid">
                <div className="stat-card card">
                    <div className="stat-icon" style={{ background: '#E3F2FD', color: '#1565C0' }}><TrendingUp size={24} /></div>
                    <div className="stat-info">
                        <label>Today's Sales</label>
                        <div className="stat-value">₹{stats.today.toFixed(2)}</div>
                    </div>
                </div>
                <div className="stat-card card">
                    <div className="stat-icon" style={{ background: '#E8F5E9', color: '#2E7D32' }}><Calendar size={24} /></div>
                    <div className="stat-info">
                        <label>This Month</label>
                        <div className="stat-value">₹{stats.month.toFixed(2)}</div>
                    </div>
                </div>
            </div>

            <div className="recent-activity">
                <h3>Recent Transactions</h3>
                {loading ? <p>Loading...</p> : bills.length === 0 ? (
                    <div className="empty-state card">
                        <p>No sales recorded yet.</p>
                    </div>
                ) : (
                    <div className="bill-list">
                        {bills.map(bill => (
                            <div key={bill.id} className="bill-item card">
                                <div className="bill-icon"><FileText size={20} /></div>
                                <div className="bill-info">
                                    <h4>Bill #{bill.id}</h4>
                                    <small>{new Date(bill.date).toLocaleString()}</small>
                                </div>
                                <div className="bill-amount">
                                    ₹{bill.totalAmount.toFixed(2)}
                                    <div className={`status ${bill.paymentStatus}`}>{bill.paymentStatus}</div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <style>{`
        .stats-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
          gap: var(--spacing-md);
          margin-bottom: var(--spacing-lg);
        }
        .stat-card {
          display: flex;
          align-items: center;
          gap: var(--spacing-md);
        }
        .stat-icon {
          width: 48px; height: 48px;
          border-radius: var(--radius-full);
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .stat-info label {
          font-size: 0.875rem;
          color: var(--text-secondary);
        }
        .stat-value {
          font-size: 1.5rem;
          font-weight: bold;
          color: var(--secondary);
        }
        .bill-list {
          display: flex;
          flex-direction: column;
          gap: var(--spacing-sm);
        }
        .bill-item {
          display: flex;
          align-items: center;
          gap: var(--spacing-md);
          padding: var(--spacing-md);
        }
        .bill-icon {
          color: var(--text-secondary);
          background: var(--background);
          padding: 8px;
          border-radius: var(--radius-full);
        }
        .bill-info { flex: 1; }
        .bill-info h4 { font-size: 1rem; margin-bottom: 2px; }
        .bill-info small { color: var(--text-secondary); font-size: 0.8rem; }
        .bill-amount {
          text-align: right;
          font-weight: bold;
        }
        .status {
          font-size: 0.7rem;
          text-transform: capitalize;
        }
        .status.paid { color: var(--success); }
        .status.pending { color: var(--accent); }
      `}</style>
        </div>
    );
};

export default Reports;
