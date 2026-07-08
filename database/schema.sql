-- Bagley E-Commerce Dropshipping Platform Database Schema
-- Specializing in budget-friendly women's bags (400 EGP - 3000 EGP)

CREATE DATABASE IF NOT EXISTS bagley;
USE bagley;

-- Users Table (Admin Management)
CREATE TABLE IF NOT EXISTS users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(20) DEFAULT 'admin',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Products Table (Optimized for Amazon & Noon Dropshipping)
CREATE TABLE IF NOT EXISTS products (
    product_id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    original_price DECIMAL(10,2) NOT NULL, -- Price copied from Amazon/Noon
    -- Automatically applies 30% profit margin on top of the original price
    final_price DECIMAL(10,2) GENERATED ALWAYS AS (original_price * 1.30) STORED,
    image_url TEXT NOT NULL, -- Direct image link copied from Amazon/Noon
    source_product_url TEXT, -- Secret product link from Amazon/Noon for fulfillment
    status VARCHAR(20) DEFAULT 'available',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Orders & Transactions Table (Integrated for Card/Visa Payments)
CREATE TABLE IF NOT EXISTS orders (
    order_id INT AUTO_INCREMENT PRIMARY KEY,
    product_id INT,
    customer_name VARCHAR(150) NOT NULL,
    customer_phone VARCHAR(20) NOT NULL,
    customer_address TEXT NOT NULL,
    total_amount DECIMAL(10,2) NOT NULL, -- Matches the calculated final_price
    payment_method VARCHAR(50) DEFAULT 'Credit Card',
    payment_status VARCHAR(30) DEFAULT 'Pending', -- (Pending, Paid, Failed)
    order_status VARCHAR(30) DEFAULT 'Processing', -- (Processing, Ordered from Supplier, Shipped, Completed)
    transaction_reference VARCHAR(255), -- Gateway Transaction ID (e.g., Paymob / Stripe)
    tracking_number VARCHAR(255),
    admin_notes TEXT,
    order_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE SET NULL
);

-- Insert default admin user (password: admin123)
INSERT INTO users (name, email, password, role) VALUES
('Admin', 'admin@bagley.com', '$2a$10$Lz0Q8R5e6GH7JkMnOpqRqOqRqOqRqOqRqOqRqOqRqOqRqOqRqOq', 'admin');