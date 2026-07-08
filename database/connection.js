const Database = require('better-sqlite3');
const path = require('path');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const DB_PATH = path.join(__dirname, 'bagley.db');
let db;

function getDatabase() {
    if (!db) {
        db = new Database(DB_PATH);
        db.pragma('journal_mode = WAL');
        db.pragma('foreign_keys = ON');
        initializeTables();
    }
    return db;
}

function initializeTables() {
    try {
        // Users Table
        db.exec(`
            CREATE TABLE IF NOT EXISTS users (
                user_id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT UNIQUE NOT NULL,
                password TEXT NOT NULL,
                role TEXT DEFAULT 'admin',
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // Products Table
        db.exec(`
            CREATE TABLE IF NOT EXISTS products (
                product_id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                description TEXT,
                original_price REAL NOT NULL,
                final_price REAL,
                image_url TEXT NOT NULL,
                source_product_url TEXT,
                status TEXT DEFAULT 'available',
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // Orders Table
        db.exec(`
            CREATE TABLE IF NOT EXISTS orders (
                order_id INTEGER PRIMARY KEY AUTOINCREMENT,
                product_id INTEGER,
                customer_name TEXT NOT NULL,
                customer_phone TEXT NOT NULL,
                customer_address TEXT NOT NULL,
                total_amount REAL NOT NULL,
                payment_method TEXT DEFAULT 'Credit Card',
                payment_status TEXT DEFAULT 'Pending',
                order_status TEXT DEFAULT 'Processing',
                transaction_reference TEXT,
                tracking_number TEXT,
                admin_notes TEXT,
                order_date DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE SET NULL
            )
        `);

        // Insert default admin user if not exists
        const adminExists = db.prepare('SELECT COUNT(*) as count FROM users WHERE email = ?').get('admin@bagley.com');
        if (adminExists.count === 0) {
            const hashedPassword = bcrypt.hashSync('admin123', 10);
            db.prepare('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)').run(
                'Admin', 'admin@bagley.com', hashedPassword, 'admin'
            );
            console.log('✓ Default admin user created (admin@bagley.com / admin123)');
        }

        console.log('✓ Database tables created/verified successfully');
    } catch (error) {
        console.error('Database initialization error:', error.message);
        throw error;
    }
}

module.exports = { getDatabase };