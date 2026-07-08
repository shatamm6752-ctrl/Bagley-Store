const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { getDatabase } = require('../database/connection');
const { verifyToken, generateToken } = require('../middleware/auth');
const cookieParser = require('cookie-parser');
const { scrapeProduct } = require('../services/scraper');

router.use(cookieParser());
router.use(express.urlencoded({ extended: true }));
router.use(express.json());

function getDb() {
    return getDatabase();
}

// ============================================================
// AUTHENTICATION ROUTES
// ============================================================

// GET - Admin Login Page
router.get('/login', (req, res) => {
    res.render('admin/login', { error: null, title: 'Admin Login - Bagley' });
});

// POST - Admin Login
router.post('/login', (req, res) => {
    try {
        const { email, password } = req.body;
        const db = getDb();

        if (!email || !password) {
            return res.render('admin/login', { error: 'Email and password are required', title: 'Admin Login - Bagley' });
        }

        const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);

        if (!user) {
            return res.render('admin/login', { error: 'Invalid credentials', title: 'Admin Login - Bagley' });
        }

        const isMatch = bcrypt.compareSync(password, user.password);
        if (!isMatch) {
            return res.render('admin/login', { error: 'Invalid credentials', title: 'Admin Login - Bagley' });
        }

        const token = generateToken(user);
        res.cookie('token', token, { httpOnly: true, maxAge: 24 * 60 * 60 * 1000 });
        res.redirect('/admin/dashboard');
    } catch (error) {
        console.error('Login error:', error);
        res.render('admin/login', { error: 'Server error. Please try again.', title: 'Admin Login - Bagley' });
    }
});

// GET - Admin Logout
router.get('/logout', (req, res) => {
    res.clearCookie('token');
    res.redirect('/admin/login');
});

// ============================================================
// DASHBOARD ROUTES (Protected)
// ============================================================

// GET - Admin Dashboard
router.get('/dashboard', verifyToken, (req, res) => {
    try {
        const db = getDb();
        const productCount = db.prepare('SELECT COUNT(*) as count FROM products').get();
        const orderCount = db.prepare('SELECT COUNT(*) as count FROM orders').get();
        const recentOrders = db.prepare(
            `SELECT o.*, p.title as product_title, p.image_url 
             FROM orders o 
             LEFT JOIN products p ON o.product_id = p.product_id 
             ORDER BY o.order_date DESC LIMIT 5`
        ).all();
        const recentProducts = db.prepare(
            'SELECT * FROM products ORDER BY created_at DESC LIMIT 5'
        ).all();

        res.render('admin/dashboard', {
            title: 'Dashboard - Bagley Admin',
            user: req.user,
            stats: {
                products: productCount.count,
                orders: orderCount.count
            },
            recentOrders,
            recentProducts
        });
    } catch (error) {
        console.error('Dashboard error:', error);
        res.status(500).send('Server Error');
    }
});

// ============================================================
// PRODUCTS MANAGEMENT ROUTES (Protected)
// ============================================================

// GET - Product Ingestion Form + Product List
router.get('/products', verifyToken, (req, res) => {
    try {
        const db = getDb();
        const products = db.prepare('SELECT * FROM products ORDER BY created_at DESC').all();
        res.render('admin/products', {
            title: 'Product Management - Bagley Admin',
            user: req.user,
            products,
            success: null,
            error: null
        });
    } catch (error) {
        console.error('Products page error:', error);
        res.status(500).send('Server Error');
    }
});

// POST - Add New Product (Product Ingestion Form)
router.post('/products/add', verifyToken, (req, res) => {
    try {
        const db = getDb();
        const { title, description, original_price, image_url, source_product_url } = req.body;

        if (!title || !original_price || !image_url) {
            const products = db.prepare('SELECT * FROM products ORDER BY created_at DESC').all();
            return res.render('admin/products', {
                title: 'Product Management - Bagley Admin',
                user: req.user,
                products,
                error: 'Title, Original Price, and Image URL are required',
                success: null
            });
        }

        const price = parseFloat(original_price);
        if (isNaN(price) || price <= 0) {
            const products = db.prepare('SELECT * FROM products ORDER BY created_at DESC').all();
            return res.render('admin/products', {
                title: 'Product Management - Bagley Admin',
                user: req.user,
                products,
                error: 'Original price must be a valid positive number',
                success: null
            });
        }

        // Calculate final price (30% profit margin)
        const finalPrice = (price * 1.30).toFixed(2);

        db.prepare(
            'INSERT INTO products (title, description, original_price, final_price, image_url, source_product_url) VALUES (?, ?, ?, ?, ?, ?)'
        ).run(title, description || '', price, parseFloat(finalPrice), image_url, source_product_url || '');

        const products = db.prepare('SELECT * FROM products ORDER BY created_at DESC').all();
        res.render('admin/products', {
            title: 'Product Management - Bagley Admin',
            user: req.user,
            products,
            success: 'Product added successfully! Final price (EGP ' + finalPrice + ') automatically calculated.',
            error: null
        });
    } catch (error) {
        console.error('Add product error:', error);
        const db = getDb();
        const products = db.prepare('SELECT * FROM products ORDER BY created_at DESC').all();
        res.render('admin/products', {
            title: 'Product Management - Bagley Admin',
            user: req.user,
            products,
            error: 'Failed to add product. Please try again.',
            success: null
        });
    }
});

// POST - Delete Product
router.post('/products/delete/:id', verifyToken, (req, res) => {
    try {
        const db = getDb();
        db.prepare('DELETE FROM products WHERE product_id = ?').run(req.params.id);
        res.redirect('/admin/products');
    } catch (error) {
        console.error('Delete product error:', error);
        res.status(500).send('Server Error');
    }
});

// POST - Update Product Status
router.post('/products/status/:id', verifyToken, (req, res) => {
    try {
        const db = getDb();
        const { status } = req.body;
        db.prepare('UPDATE products SET status = ? WHERE product_id = ?').run(status, req.params.id);
        res.redirect('/admin/products');
    } catch (error) {
        console.error('Update product status error:', error);
        res.status(500).send('Server Error');
    }
});

// ============================================================
// ORDERS MANAGEMENT ROUTES (Protected)
// ============================================================

// GET - Orders List
router.get('/orders', verifyToken, (req, res) => {
    try {
        const db = getDb();
        const orders = db.prepare(
            `SELECT o.*, p.title as product_title, p.image_url, p.source_product_url 
             FROM orders o 
             LEFT JOIN products p ON o.product_id = p.product_id 
             ORDER BY o.order_date DESC`
        ).all();
        res.render('admin/orders', {
            title: 'Order Management - Bagley Admin',
            user: req.user,
            orders,
            success: null,
            error: null
        });
    } catch (error) {
        console.error('Orders page error:', error);
        res.status(500).send('Server Error');
    }
});

// POST - Update Order Status
router.post('/orders/update/:id', verifyToken, (req, res) => {
    try {
        const db = getDb();
        const { order_status, payment_status, tracking_number, admin_notes } = req.body;

        db.prepare(
            'UPDATE orders SET order_status = ?, payment_status = ?, tracking_number = ?, admin_notes = ?, updated_at = CURRENT_TIMESTAMP WHERE order_id = ?'
        ).run(
            order_status || 'Processing',
            payment_status || 'Pending',
            tracking_number || null,
            admin_notes || null,
            req.params.id
        );

        // If payment is marked as paid, trigger fulfillment notification
        if (payment_status === 'Paid') {
            const order = db.prepare(
                `SELECT o.*, p.title as product_title, p.source_product_url 
                 FROM orders o 
                 LEFT JOIN products p ON o.product_id = p.product_id 
                 WHERE o.order_id = ?`
            ).get(req.params.id);

            if (order) {
                console.log('\n========================================');
                console.log('⚡ FULFILLMENT NOTIFICATION TRIGGERED');
                console.log('========================================');
                console.log(`Order #${order.order_id} - Payment Confirmed`);
                console.log(`Product: ${order.product_title}`);
                console.log(`Customer: ${order.customer_name}`);
                console.log(`Phone: ${order.customer_phone}`);
                console.log(`Address: ${order.customer_address}`);
                console.log(`Source URL: ${order.source_product_url}`);
                console.log(`Total: EGP ${parseFloat(order.total_amount).toFixed(2)}`);
                console.log('========================================\n');
            }
        }

        res.redirect('/admin/orders');
    } catch (error) {
        console.error('Update order error:', error);
        res.status(500).send('Server Error');
    }
});

// GET - API endpoint to calculate final price (used by AJAX in product form)
router.get('/api/calculate-price', verifyToken, (req, res) => {
    const originalPrice = parseFloat(req.query.price);
    if (isNaN(originalPrice) || originalPrice <= 0) {
        return res.json({ error: 'Invalid price', finalPrice: null });
    }
    const finalPrice = (originalPrice * 1.30).toFixed(2);
    res.json({ originalPrice, finalPrice, profit: (originalPrice * 0.30).toFixed(2) });
});

// POST - Import product from Amazon/Noon link
router.post('/products/import-link', verifyToken, async (req, res) => {
    try {
        const { product_url } = req.body;
        const db = getDb();

        if (!product_url) {
            return res.render('admin/products', {
                title: 'Product Management - Bagley Admin',
                user: req.user,
                products: db.prepare('SELECT * FROM products ORDER BY created_at DESC').all(),
                error: 'Please provide a product URL',
                success: null,
                scrapedData: null
            });
        }

        // Scrape the product
        const scrapeResult = await scrapeProduct(product_url);

        if (!scrapeResult.success) {
            return res.render('admin/products', {
                title: 'Product Management - Bagley Admin',
                user: req.user,
                products: db.prepare('SELECT * FROM products ORDER BY created_at DESC').all(),
                error: scrapeResult.error,
                success: null,
                scrapedData: null
            });
        }

        const scraped = scrapeResult.data;
        const finalPrice = (scraped.original_price * 1.30).toFixed(2);

        // Auto-save to database
        const result = db.prepare(
            'INSERT INTO products (title, description, original_price, final_price, image_url, source_product_url, status) VALUES (?, ?, ?, ?, ?, ?, ?)'
        ).run(
            scraped.title,
            scraped.description,
            scraped.original_price,
            parseFloat(finalPrice),
            scraped.image_url,
            scraped.source_url,
            'available'
        );

        const products = db.prepare('SELECT * FROM products ORDER BY created_at DESC').all();

        res.render('admin/products', {
            title: 'Product Management - Bagley Admin',
            user: req.user,
            products,
            success: `Product imported successfully! Final price: EGP ${finalPrice}`,
            error: null,
            scrapedData: {
                ...scraped,
                final_price: finalPrice,
                product_id: result.lastInsertRowid
            }
        });

    } catch (error) {
        console.error('Import product error:', error);
        const db = getDb();
        const products = db.prepare('SELECT * FROM products ORDER BY created_at DESC').all();
        res.render('admin/products', {
            title: 'Product Management - Bagley Admin',
            user: req.user,
            products,
            error: 'Failed to import product: ' + error.message,
            success: null,
            scrapedData: null
        });
    }
});

module.exports = router;
