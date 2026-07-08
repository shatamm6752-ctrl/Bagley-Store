const express = require('express');
const router = express.Router();
const { getDatabase } = require('../database/connection');

router.use(express.urlencoded({ extended: true }));
router.use(express.json());

function getDb() {
    return getDatabase();
}

// ============================================================
// PUBLIC FRONTEND ROUTES
// ============================================================

// GET / - Homepage - Show all available products
router.get('/', (req, res) => {
    try {
        const db = getDb();
        const products = db.prepare(
            "SELECT product_id, title, description, final_price, image_url, status, created_at FROM products WHERE status = 'available' ORDER BY created_at DESC"
        ).all();
        res.render('public/index', {
            title: 'Bagley - Budget-Friendly Women\'s Bags',
            products,
            lang: req.cookies.lang || 'en'
        });
    } catch (error) {
        console.error('Homepage error:', error);
        res.status(500).send('Server Error');
    }
});

// GET /api/search/suggestions - Live search API for autocomplete
router.get('/api/search/suggestions', (req, res) => {
    try {
        const db = getDb();
        const { q } = req.query;
        
        if (!q || q.trim().length < 1) {
            return res.json({ suggestions: [] });
        }

        const searchTerm = `%${q.trim()}%`;
        const products = db.prepare(
            "SELECT product_id, title, final_price, image_url FROM products WHERE status = 'available' AND (title LIKE ? OR description LIKE ?) ORDER BY created_at DESC LIMIT 8"
        ).all(searchTerm, searchTerm);

        const suggestions = products.map(p => ({
            id: p.product_id,
            title: p.title,
            price: parseFloat(p.final_price).toFixed(2),
            image: p.image_url,
            url: `/product/${p.product_id}`
        }));

        res.json({ suggestions });
    } catch (error) {
        console.error('Search suggestions error:', error);
        res.json({ suggestions: [] });
    }
});

// GET /product/:id - Single product detail page
router.get('/product/:id', (req, res) => {
    try {
        const db = getDb();
        const product = db.prepare(
            "SELECT product_id, title, description, final_price, image_url, status, created_at FROM products WHERE product_id = ? AND status = 'available'"
        ).get(req.params.id);

        if (!product) {
            return res.status(404).render('public/404', { title: 'Product Not Found - Bagley' });
        }

        // Get related products (same price range)
        const relatedProducts = db.prepare(
            "SELECT product_id, title, final_price, image_url FROM products WHERE status = 'available' AND product_id != ? ORDER BY RANDOM() LIMIT 4"
        ).all(req.params.id);

        res.render('public/product', {
            title: `${product.title} - Bagley`,
            product,
            relatedProducts,
            lang: req.cookies.lang || 'en'
        });
    } catch (error) {
        console.error('Product detail error:', error);
        res.status(500).send('Server Error');
    }
});

// GET /checkout/:productId - Checkout page for a specific product
router.get('/checkout/:productId', (req, res) => {
    try {
        const db = getDb();
        const product = db.prepare(
            "SELECT product_id, title, final_price, image_url FROM products WHERE product_id = ? AND status = 'available'"
        ).get(req.params.productId);

        if (!product) {
            return res.status(404).render('public/404', { title: 'Product Not Found - Bagley' });
        }

        res.render('public/checkout', {
            title: 'Checkout - Bagley',
            product,
            error: null,
            lang: req.cookies.lang || 'en'
        });
    } catch (error) {
        console.error('Checkout page error:', error);
        res.status(500).send('Server Error');
    }
});

// POST /checkout/:productId - Process checkout and create order
router.post('/checkout/:productId', (req, res) => {
    try {
        const db = getDb();
        const { customer_name, customer_phone, customer_address, wallet_number } = req.body;

        // Validation
        if (!customer_name || !customer_phone || !customer_address) {
            const product = db.prepare(
                'SELECT product_id, title, final_price, image_url FROM products WHERE product_id = ?'
            ).get(req.params.productId);
            return res.render('public/checkout', {
                title: 'Checkout - Bagley',
                product,
                error: 'All fields are required',
                lang: req.cookies.lang || 'en'
            });
        }

        // Get product
        const product = db.prepare(
            "SELECT product_id, title, final_price FROM products WHERE product_id = ? AND status = 'available'"
        ).get(req.params.productId);

        if (!product) {
            return res.status(404).render('public/404', { title: 'Product Not Found - Bagley' });
        }

        // Calculate shipping fee and grand total
        const SHIPPING_FEE = 60.00;
        const subtotal = parseFloat(product.final_price);
        const grandTotal = subtotal + SHIPPING_FEE;

        // Create order with grand total
        const result = db.prepare(
            'INSERT INTO orders (product_id, customer_name, customer_phone, customer_address, total_amount, payment_method, payment_status, order_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
        ).run(product.product_id, customer_name, customer_phone, customer_address, grandTotal, 'Vodafone Cash', 'Pending', 'Processing');

        const orderId = result.lastInsertRowid;

        // Redirect to payment gateway with grand total
        res.redirect(`/api/payments/process?order_id=${orderId}&amount=${grandTotal}&ref=TXN-${Date.now()}`);
    } catch (error) {
        console.error('Checkout process error:', error);
        res.status(500).send('Server Error');
    }
});

// GET /order/:id/confirmation - Order confirmation page
router.get('/order/:id/confirmation', (req, res) => {
    try {
        const db = getDb();
        const order = db.prepare(
            `SELECT o.*, p.title as product_title, p.image_url 
             FROM orders o 
             LEFT JOIN products p ON o.product_id = p.product_id 
             WHERE o.order_id = ?`
        ).get(req.params.id);

        if (!order) {
            return res.status(404).render('public/404', { title: 'Order Not Found - Bagley' });
        }

        res.render('public/confirmation', {
            title: 'Order Confirmed - Bagley',
            order,
            lang: req.cookies.lang || 'en'
        });
    } catch (error) {
        console.error('Confirmation page error:', error);
        res.status(500).send('Server Error');
    }
});

// GET /search - Search products
router.get('/search', (req, res) => {
    try {
        const db = getDb();
        const { q } = req.query;
        let products = [];

        if (q && q.trim()) {
            const searchTerm = `%${q.trim()}%`;
            products = db.prepare(
                "SELECT product_id, title, description, final_price, image_url FROM products WHERE status = 'available' AND (title LIKE ? OR description LIKE ?) ORDER BY created_at DESC"
            ).all(searchTerm, searchTerm);
        }

        res.render('public/search', {
            title: 'Search Results - Bagley',
            products,
            query: q || '',
            lang: req.cookies.lang || 'en'
        });
    } catch (error) {
        console.error('Search error:', error);
        res.status(500).send('Server Error');
    }
});

// POST /set-language - Set user language preference
router.post('/set-language', (req, res) => {
    const { lang } = req.body;
    res.cookie('lang', lang, { maxAge: 365 * 24 * 60 * 60 * 1000 }); // 1 year
    res.redirect(req.get('referer') || '/');
});

module.exports = router;