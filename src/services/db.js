import Dexie from 'dexie';

export const db = new Dexie('PharmacyBillingDB');

db.version(2).stores({
  products: '++id, name, batch, expiry, stock, lowStockThreshold, category',
  categories: '++id, name',
  bills: '++id, date, customerName, totalAmount, paymentMethod',
  settings: 'key'
});

// Helper to check if database is open
db.open().catch(err => {
  console.error('Failed to open db: ' + (err.stack || err));
});
