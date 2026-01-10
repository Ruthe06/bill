import React, { useState, useEffect, useMemo } from 'react';
import { Search, ShoppingCart, Minus, Plus, Trash2, X, CheckCircle } from 'lucide-react';
import { collection, getDocs, addDoc, doc, updateDoc, runTransaction } from 'firebase/firestore';
import { db } from '../services/firebase';
import { QRCodeCanvas } from 'qrcode.react';
import { useAuth } from '../context/AuthContext';

const Billing = () => {
    const [products, setProducts] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [cart, setCart] = useState({}); // { productId: { ...product, qty: 1 } }
    const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
    const [paymentMethod, setPaymentMethod] = useState('qr'); // 'qr' or 'cash'
    const [selectedCategory, setSelectedCategory] = useState('All');
    const [paymentStep, setPaymentStep] = useState('review'); // 'review', 'qr', 'success'
    const [currentBillId, setCurrentBillId] = useState(null);

    useEffect(() => {
        const loadProducts = async () => {
            const querySnapshot = await getDocs(collection(db, 'products'));
            const items = querySnapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
            setProducts(items);
        };
        loadProducts();
    }, [paymentStep]); // Reload stock after payment

    const DEFAULT_CATEGORIES = ['All', 'Tablets', 'Syrups', 'Injections', 'Capsules', 'General'];

    const categories = useMemo(() => {
        const productCats = [...new Set(products.map(p => p.category).filter(Boolean))];
        const allCats = new Set([...DEFAULT_CATEGORIES, ...productCats]);
        return Array.from(allCats);
    }, [products]);

    const addToCart = (product) => {
        setCart(prev => {
            const existing = prev[product.id];
            if (existing) {
                return {
                    ...prev,
                    [product.id]: { ...existing, qty: existing.qty + 1 }
                };
            }
            return {
                ...prev,
                [product.id]: { ...product, qty: 1 }
            };
        });
    };

    const removeFromCart = (productId) => {
        setCart(prev => {
            const newCart = { ...prev };
            delete newCart[productId];
            return newCart;
        });
    };

    const updateQty = (productId, delta) => {
        setCart(prev => {
            const existing = prev[productId];
            if (!existing) return prev;
            const newQty = existing.qty + delta;
            if (newQty <= 0) {
                const newCart = { ...prev };
                delete newCart[productId];
                return newCart;
            }
            return {
                ...prev,
                [productId]: { ...existing, qty: newQty }
            };
        });
    };

    const cartItems = Object.values(cart);
    const totalAmount = cartItems.reduce((sum, item) => sum + (item.price * item.qty), 0);
    const totalItems = cartItems.reduce((sum, item) => sum + item.qty, 0);

    const handleCheckout = () => {
        if (Object.keys(cart).length === 0) return;
        setIsCheckoutOpen(true);
        setPaymentStep('review');
    };

    const generateBill = async () => {
        try {
            if (paymentMethod === 'qr') {
                setPaymentStep('qr');
            } else {
                setPaymentStep('confirm_cash');
            }

            const bill = {
                date: new Date().toISOString(),
                totalAmount,
                items: cartItems.map(({ id, name, price, qty }) => ({ id, name, price, qty })),
                paymentStatus: paymentMethod === 'cash' ? 'paid' : 'pending',
                paymentMethod
            };

            const docRef = await addDoc(collection(db, 'bills'), bill);
            setCurrentBillId(docRef.id);

            if (paymentMethod === 'cash') {
                confirmPayment(docRef.id);
            }
        } catch (err) {
            console.error(err);
        }
    };

    const confirmPayment = async (billIdOverride) => {
        const billId = billIdOverride || currentBillId;
        try {
            await runTransaction(db, async (transaction) => {
                // 1. Check and Update Stock
                for (const item of cartItems) {
                    const productRef = doc(db, 'products', item.id);
                    const productDoc = await transaction.get(productRef);
                    if (!productDoc.exists()) {
                        throw "Product " + item.name + " does not exist!";
                    }
                    const newStock = productDoc.data().stock - item.qty;
                    if (newStock < 0) {
                        throw "Not enough stock for " + item.name;
                    }
                    transaction.update(productRef, { stock: newStock });
                }

                // 2. Update Bill Status
                const billRef = doc(db, 'bills', billId);
                transaction.update(billRef, { paymentStatus: 'paid' });
            });

            setPaymentStep('success');
            setCart({});
            setTimeout(() => {
                setIsCheckoutOpen(false);
            }, 2000);
        } catch (err) {
            alert("Transaction failed: " + err);
        }
    };

    const { user } = useAuth();

    const filteredProducts = products.filter(p => {
        const matchesSearch = (p.name || '').toLowerCase().includes(searchTerm.toLowerCase());
        const matchesCategory = selectedCategory === 'All' || p.category === selectedCategory;
        return matchesSearch && matchesCategory;
    });

    return (
        <div className="container animate-fade-in" style={{ paddingBottom: '140px' }}>
            <header className="page-header" style={{ padding: '1rem 0' }}>
                <h1>New Bill</h1>
            </header>

            <div className="search-bar">
                <Search className="search-icon" size={20} />
                <input
                    type="text"
                    placeholder="Search medicines..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="search-input"
                />
            </div>

            <div className="category-chips">
                {categories.map(cat => (
                    <button
                        key={cat}
                        className={`chip ${selectedCategory === cat ? 'active' : ''}`}
                        onClick={() => setSelectedCategory(cat)}
                    >
                        {cat}
                    </button>
                ))}
            </div>

            <div className="product-grid">
                {filteredProducts.map(product => {
                    const isLowStock = product.stock <= (product.lowStockThreshold || 5);
                    return (
                        <div key={product.id} className={`grid-item card ${isLowStock ? 'low-stock-grid' : ''}`} onClick={() => addToCart(product)}>
                            <div className="grid-image">
                                {product.image ? (
                                    <img src={product.image} alt={product.name} />
                                ) : (
                                    <div className="no-image">No Image</div>
                                )}
                                <div className={`stock-badge ${isLowStock ? 'low-stock' : ''}`}>{product.stock}</div>
                            </div>
                            <div className="grid-info">
                                <h4>{product.name}</h4>
                                <div className="grid-meta">
                                    {product.category && <span className="cat-text">{product.category}</span>}
                                    <p className="price-text">₹{product.price}</p>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Persistent Billing Button / Cart Bar */}
            <div className="billing-bar-wrapper">
                <div className="billing-bar card">
                    <div className="cart-summary">
                        <span className="item-count">{totalItems} Items</span>
                        <span className="total-amount">₹{totalAmount.toFixed(2)}</span>
                    </div>
                    <button
                        className="btn btn-primary billing-btn"
                        onClick={handleCheckout}
                        disabled={totalItems === 0}
                    >
                        Billing
                        <CheckCircle size={20} />
                    </button>
                </div>
            </div>

            {isCheckoutOpen && (
                <div className="modal-overlay">
                    <div className="modal-content checkout-modal animate-fade-in">
                        <div className="modal-header">
                            <h3>{paymentStep === 'review' ? 'Review & Pay' : (paymentStep === 'qr' || paymentStep === 'confirm_cash') ? 'Finalize Order' : 'Success'}</h3>
                            {paymentStep !== 'success' && (
                                <button onClick={() => setIsCheckoutOpen(false)} className="btn-icon"><X size={20} /></button>
                            )}
                        </div>

                        {paymentStep === 'review' && (
                            <div className="review-step">
                                <div className="cart-list">
                                    {cartItems.map(item => (
                                        <div key={item.id} className="cart-row">
                                            <div className="row-info">
                                                <strong>{item.name}</strong>
                                                <small>₹{item.price} x {item.qty}</small>
                                            </div>
                                            <div className="row-controls">
                                                <button onClick={() => updateQty(item.id, -1)} className="btn-icon mini"><Minus size={16} /></button>
                                                <span>{item.qty}</span>
                                                <button onClick={() => updateQty(item.id, 1)} className="btn-icon mini"><Plus size={16} /></button>
                                            </div>
                                            <div className="row-total">₹{item.price * item.qty}</div>
                                        </div>
                                    ))}
                                </div>

                                <div className="payment-selector">
                                    <label className="input-label">Payment Method</label>
                                    <div className="method-chips">
                                        <button
                                            className={`method-chip ${paymentMethod === 'qr' ? 'active' : ''}`}
                                            onClick={() => setPaymentMethod('qr')}
                                        >
                                            QR Code
                                        </button>
                                        <button
                                            className={`method-chip ${paymentMethod === 'cash' ? 'active' : ''}`}
                                            onClick={() => setPaymentMethod('cash')}
                                        >
                                            Cash
                                        </button>
                                    </div>
                                </div>

                                <div className="checkout-footer">
                                    <div className="grand-total">
                                        <span>Total</span>
                                        <span>₹{totalAmount.toFixed(2)}</span>
                                    </div>
                                    <button className="btn btn-primary full-width" onClick={generateBill}>
                                        {paymentMethod === 'qr' ? 'Generate QR Code' : 'Mark as Paid (Cash)'}
                                    </button>
                                </div>
                            </div>
                        )}

                        {paymentStep === 'qr' && (
                            <div className="qr-step">
                                {!user.upiId ? (
                                    <div className="text-center p-4">
                                        <p style={{ color: 'var(--error)', marginBottom: '1rem' }}>UPI ID not configured!</p>
                                        <p style={{ fontSize: '0.9rem', marginBottom: '1.5rem', color: 'var(--text-secondary)' }}>
                                            Please go to Settings and add your UPI ID to accept QR payments.
                                        </p>
                                        <button
                                            className="btn btn-secondary full-width"
                                            onClick={() => window.location.hash = '#/settings'}
                                        >
                                            Go to Settings
                                        </button>
                                        <button
                                            className="btn btn-ghost full-width"
                                            style={{ marginTop: '0.5rem' }}
                                            onClick={() => setPaymentStep('review')}
                                        >
                                            Back
                                        </button>
                                    </div>
                                ) : (
                                    <>
                                        <p className="qr-text">Scan to pay using any UPI app</p>
                                        <div className="qr-box">
                                            <QRCodeCanvas
                                                value={`upi://pay?pa=${user.upiId}&pn=${user.ownerName || 'Merchant'}&am=${totalAmount}&cu=INR`}
                                                size={200}
                                            />
                                        </div>
                                        <p className="amount-text">₹{totalAmount.toFixed(2)}</p>
                                        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
                                            Paying to: {user.ownerName || 'Merchant'} ({user.upiId})
                                        </div>
                                        <button className="btn btn-primary full-width" onClick={() => confirmPayment()}>
                                            Confirm Payment Received
                                        </button>
                                    </>
                                )}
                            </div>
                        )}

                        {paymentStep === 'success' && (
                            <div className="success-step">
                                <CheckCircle size={64} color="var(--success)" />
                                <h2>Order Completed!</h2>
                                <p>Bill #{currentBillId} saved.</p>
                            </div>
                        )}
                    </div>
                </div>
            )}

        </div>
    );
};

export default Billing;
