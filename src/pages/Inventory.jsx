import React, { useState, useEffect, useMemo } from 'react';
import { Plus, Search, FileSpreadsheet, Trash2, Edit2 } from 'lucide-react';
import { collection, getDocs, addDoc, updateDoc, doc, deleteDoc, writeBatch } from 'firebase/firestore';
import { db } from '../services/firebase';
import { parseProductsExcel } from '../services/excel';
import ProductModal from '../components/ProductModal';

const Inventory = () => {
    const [products, setProducts] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingProduct, setEditingProduct] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    const fetchProducts = async () => {
        setIsLoading(true);
        try {
            const querySnapshot = await getDocs(collection(db, 'products'));
            const items = querySnapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
            setProducts(items); // Firestore usually returns random order, we might want to sort by something
        } catch (error) {
            console.error("Failed to fetch products", error);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchProducts();
    }, []);

    const handleSaveProduct = async (productData) => {
        try {
            if (productData.id) {
                // Update existing
                const { id, ...data } = productData;
                await updateDoc(doc(db, 'products', id), data);
            } else {
                // Create new
                await addDoc(collection(db, 'products'), productData);
            }
            setIsModalOpen(false);
            setEditingProduct(null);
            fetchProducts();
        } catch (error) {
            console.error("Error saving product", error);
            alert("Failed to save product.");
        }
    };

    const handleDelete = async (id) => {
        if (window.confirm("Are you sure you want to delete this product?")) {
            await deleteDoc(doc(db, 'products', id));
            fetchProducts();
        }
    };

    const handleEdit = (product) => {
        setEditingProduct(product);
        setIsModalOpen(true);
    };

    const handleImportExcel = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        try {
            const data = await parseProductsExcel(file);
            if (data && data.length > 0) {
                const batch = writeBatch(db);

                let count = 0;
                data.forEach(item => {
                    const productRef = doc(collection(db, 'products'));
                    batch.set(productRef, {
                        name: item.name || item.product || 'Unknown',
                        batch: item.batch || '',
                        expiry: item.expiry || '',
                        price: Number(item.price) || 0,
                        stock: Number(item.stock) || 0,
                        category: item.category || 'General',
                        lowStockThreshold: Number(item.threshold) || Number(item.lowstockthreshold) || 5
                    });
                    count++;
                });

                await batch.commit();
                alert(`Successfully imported ${count} products!`);
                fetchProducts();
            } else {
                alert("No valid data found in Excel file.");
            }
        } catch (error) {
            console.error("Import error", error);
            alert("Error importing file. Please ensure it's a valid Excel file.");
        }
        e.target.value = null; // Reset input
    };

    const DEFAULT_CATEGORIES = ['All', 'Tablets', 'Syrups', 'Injections', 'Capsules', 'General'];

    const categories = useMemo(() => {
        const productCats = [...new Set(products.map(p => p.category).filter(Boolean))];
        const allCats = new Set([...DEFAULT_CATEGORIES, ...productCats]);
        return Array.from(allCats);
    }, [products]);

    const [selectedCategory, setSelectedCategory] = useState('All');

    const filteredProducts = products.filter(p => {
        const matchesSearch = (p.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
            (p.batch || '').toLowerCase().includes(searchTerm.toLowerCase());
        const matchesCategory = selectedCategory === 'All' || p.category === selectedCategory;
        return matchesSearch && matchesCategory;
    });

    return (
        <div className="container animate-fade-in" style={{ paddingBottom: '80px' }}>
            <header className="page-header sticky-header">
                <h1>Inventory</h1>
                <div className="header-actions">
                    <label className="btn btn-icon" style={{ background: '#E8F5E9', color: '#2E7D32' }} title="Import Excel">
                        <FileSpreadsheet size={24} />
                        <input type="file" accept=".xlsx, .xls" onChange={handleImportExcel} hidden />
                    </label>
                    <button className="btn btn-primary" onClick={() => { setEditingProduct(null); setIsModalOpen(true); }}>
                        <Plus size={20} />
                        <span>Add Product</span>
                    </button>
                </div>
            </header>

            <div className="search-bar">
                <Search className="search-icon" size={20} />
                <input
                    type="text"
                    placeholder="Search items by name or batch..."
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

            <div className="product-list">
                {isLoading ? (
                    <p>Loading...</p>
                ) : filteredProducts.length === 0 ? (
                    <div className="empty-state">
                        <p>No products found.</p>
                        <p className="sub-text">Add items manually or import via Excel.</p>
                    </div>
                ) : (
                    filteredProducts.map(product => {
                        const isLowStock = product.stock <= (product.lowStockThreshold || 5);
                        return (
                            <div key={product.id} className={`product-item card ${isLowStock ? 'low-stock-warning' : ''}`}>
                                <div className="product-image">
                                    {product.image ? (
                                        <img src={product.image} alt={product.name} />
                                    ) : (
                                        <div className="no-image">No Image</div>
                                    )}
                                </div>
                                <div className="product-details">
                                    <div className="product-title-row">
                                        <h3>{product.name}</h3>
                                        {product.category && <span className="category-badge">{product.category}</span>}
                                    </div>
                                    <div className="meta">
                                        <span className={`badge ${isLowStock ? 'danger' : ''}`}>
                                            Qty: {product.stock}
                                            {isLowStock && <span className="alert-text"> - Low Stock!</span>}
                                        </span>
                                        <span className="price">₹{product.price}</span>
                                    </div>
                                    <div className="sub-meta">
                                        Batch: {product.batch} | Exp: {product.expiry}
                                    </div>
                                </div>
                                <div className="product-actions">
                                    <button onClick={() => handleEdit(product)} className="action-btn edit"><Edit2 size={18} /></button>
                                    <button onClick={() => handleDelete(product.id)} className="action-btn delete"><Trash2 size={18} /></button>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>

            {isModalOpen && (
                <ProductModal
                    product={editingProduct}
                    onClose={() => setIsModalOpen(false)}
                    onSave={handleSaveProduct}
                />
            )}

        </div>
    );
};

export default Inventory;
