const express = require('express');
const path = require('path');
const cors = require('cors');
const cookieParser = require('cookie-parser');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// ============================================================
// MIDDLEWARE
// ============================================================
app.use(cors());
app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files
app.use(express.static(path.join(__dirname, 'public')));

// View engine setup
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// ============================================================
// DATABASE INITIALIZATION
// ============================================================
const { getDatabase } = require('./database/connection');
// Initialize database on first access (will create tables if needed)
const db = getDatabase();

// ============================================================
// ROUTES
// ============================================================

// Admin Routes
const adminRoutes = require('./routes/admin');
app.use('/admin', adminRoutes);

// Public Frontend Routes
const publicRoutes = require('./routes/public');
app.use('/', publicRoutes);

// Payment Gateway Routes
const paymentRoutes = require('./routes/payments');
app.use('/api/payments', paymentRoutes);

// ============================================================
// HEALTH CHECK & ERROR HANDLING
// ============================================================

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString(), service: 'Bagley API' });
});

// 404 handler
app.use((req, res) => {
    res.status(404).render('public/404', { title: 'Page Not Found - Bagley' });
});

// Error handler
app.use((err, req, res, next) => {
    console.error('Unhandled Error:', err);
    res.status(500).send('Internal Server Error');
});

// ============================================================
// START SERVER
// ============================================================
app.listen(PORT, () => {
    console.log('\n========================================');
    console.log('   👜 BAGLEY - Dropshipping Platform');
    console.log('   Budget-Friendly Women\'s Bags');
    console.log('========================================\n');
    console.log(`🚀 Server running on http://localhost:${PORT}`);
    console.log('📍 Public Store:  http://localhost:' + PORT);
    console.log('🔐 Admin Panel:   http://localhost:' + PORT + '/admin/login');
    console.log('💳 Payments:      http://localhost:' + PORT + '/api/payments/status/test');
    console.log('✅ Health Check:  http://localhost:' + PORT + '/api/health');
    console.log('\n📋 Default Admin Login:');
    console.log('   Email:    admin@bagley.com');
    console.log('   Password: admin123');
    console.log('\n✅ Using SQLite - no database server required!');
    console.log('========================================\n');
});

module.exports = app;