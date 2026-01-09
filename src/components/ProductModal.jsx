import React, { useState, useEffect } from 'react';
import { Camera, Upload, X } from 'lucide-react';
import { compressImage } from '../utils/imageUtils';

const ProductModal = ({ product, onClose, onSave }) => {
    const [formData, setFormData] = useState({
        name: '',
        batch: '',
        expiry: '',
        price: '',
        stock: '',
        lowStockThreshold: 5,
        category: '',
        image: null
    });
    const [preview, setPreview] = useState(null);

    useEffect(() => {
        if (product) {
            setFormData(product);
            setPreview(product.image);
        }
    }, [product]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleImageChange = async (e) => {
        const file = e.target.files[0];
        if (file) {
            try {
                const compressed = await compressImage(file);
                setPreview(compressed);
                setFormData(prev => ({ ...prev, image: compressed }));
            } catch (err) {
                console.error("Image error:", err);
                alert("Error processing image");
            }
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        onSave({
            ...formData,
            price: parseFloat(formData.price),
            stock: parseInt(formData.stock),
            lowStockThreshold: parseInt(formData.lowStockThreshold)
        });
    };

    return (
        <div className="modal-overlay">
            <div className="modal-content animate-fade-in">
                <div className="modal-header">
                    <h3>{product ? 'Edit Product' : 'Add New Product'}</h3>
                    <button onClick={onClose} className="btn-icon"><X size={20} /></button>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="image-upload-section">
                        <div className="image-preview" onClick={() => document.getElementById('prod-image').click()}>
                            {preview ? (
                                <img src={preview} alt="Preview" />
                            ) : (
                                <div className="placeholder">
                                    <Camera size={32} />
                                    <span>Add Photo</span>
                                </div>
                            )}
                        </div>
                        <input
                            type="file"
                            id="prod-image"
                            accept="image/*"
                            onChange={handleImageChange}
                            hidden
                        />
                    </div>

                    <div className="input-group">
                        <label className="input-label">Product Name</label>
                        <input
                            name="name"
                            className="input-field"
                            value={formData.name}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="input-group">
                        <label className="input-label">Category</label>
                        <input
                            name="category"
                            className="input-field"
                            placeholder="e.g. Tablets, Syrup, Injection"
                            value={formData.category}
                            onChange={handleChange}
                            list="category-defaults"
                        />
                        <datalist id="category-defaults">
                            <option value="Tablets" />
                            <option value="Syrups" />
                            <option value="Injections" />
                            <option value="Capsules" />
                            <option value="General" />
                        </datalist>
                    </div>

                    <div className="form-row">
                        <div className="input-group">
                            <label className="input-label">Batch No.</label>
                            <input
                                name="batch"
                                className="input-field"
                                value={formData.batch}
                                onChange={handleChange}
                            />
                        </div>
                        <div className="input-group">
                            <label className="input-label">Expiry</label>
                            <input
                                type="date"
                                name="expiry"
                                className="input-field"
                                value={formData.expiry}
                                onChange={handleChange}
                            />
                        </div>
                    </div>

                    <div className="form-row">
                        <div className="input-group">
                            <label className="input-label">Price (₹)</label>
                            <input
                                type="number"
                                step="0.01"
                                min="0"
                                name="price"
                                className="input-field"
                                value={formData.price}
                                onChange={handleChange}
                                required
                            />
                        </div>
                        <div className="input-group">
                            <label className="input-label">Stock</label>
                            <input
                                type="number"
                                min="0"
                                name="stock"
                                className="input-field"
                                value={formData.stock}
                                onChange={handleChange}
                                required
                            />
                        </div>
                    </div>

                    <div className="input-group">
                        <label className="input-label">Low Stock Alert Threshold</label>
                        <input
                            type="number"
                            min="0"
                            name="lowStockThreshold"
                            className="input-field"
                            value={formData.lowStockThreshold}
                            onChange={handleChange}
                        />
                    </div>

                    <div className="modal-actions">
                        <button type="button" onClick={onClose} className="btn">Cancel</button>
                        <button type="submit" className="btn btn-primary">Save Product</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default ProductModal;
