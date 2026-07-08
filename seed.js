const { getDatabase } = require('./database/connection');
const bcrypt = require('bcryptjs');

const db = getDatabase();

console.log('🌱 Seeding database...\n');

// Clear existing data
db.exec('DELETE FROM orders');
db.exec('DELETE FROM products');
db.exec('DELETE FROM users');

// Create admin user
const hashedPassword = bcrypt.hashSync('admin123', 10);
db.prepare('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)').run(
    'Admin', 'admin@bagley.com', hashedPassword, 'admin'
);
console.log('✅ Admin user created');
console.log('   Email: admin@bagley.com');
console.log('   Password: admin123\n');

// Sample products from Amazon/Noon (budget-friendly women's bags 400-3000 EGP)
const products = [
    {
        title: 'Elegant Women\'s Handbag - Premium PU Leather Shoulder Bag',
        description: 'Stylish and spacious handbag perfect for daily use. Features multiple compartments, adjustable strap, and premium quality PU leather. Dimensions: 28x20x12 cm. Available in black, beige, and red.',
        original_price: 450.00,
        image_url: 'https://m.media-amazon.com/images/I/61K0L5xKqPL._AC_SL1500_.jpg',
        source_product_url: 'https://www.amazon.com/dp/B08XYZ1234'
    },
    {
        title: 'Fashion Crossbody Bag for Women - Small Phone Bag with Adjustable Strap',
        description: 'Compact crossbody bag ideal for casual outings. Made of high-quality canvas and leather trim. Fits all smartphones up to 6.5 inches. Adjustable strap length: 70-130 cm.',
        original_price: 280.00,
        image_url: 'https://m.media-amazon.com/images/I/71oZcKQYHqL._AC_SL1500_.jpg',
        source_product_url: 'https://www.amazon.com/dp/B09ABC5678'
    },
    {
        title: 'Luxury Tote Bag for Women - Large Capacity Work Bag with Laptop Compartment',
        description: 'Professional tote bag with dedicated laptop compartment (fits up to 15.6 inch). Premium synthetic leather, reinforced stitching, and elegant design. Perfect for work, travel, and everyday use. Size: 38x28x14 cm.',
        original_price: 650.00,
        image_url: 'https://m.media-amazon.com/images/I/62pZR5Q8MnL._AC_SL1500_.jpg',
        source_product_url: 'https://www.amazon.com/dp/B07DEF9012'
    },
    {
        title: 'Designer Clutch Bag - Evening Party Purse with Chain Strap',
        description: 'Elegant clutch bag perfect for evening events and parties. Features shimmering fabric, chain strap, and secure clasp closure. Multiple card slots and a zippered pocket. Size: 22x12x6 cm.',
        original_price: 380.00,
        image_url: 'https://m.media-amazon.com/images/I/51oZcKQYHqL._AC_SL1200_.jpg',
        source_product_url: 'https://www.amazon.com/dp/B08GHI3456'
    },
    {
        title: 'Casual Canvas Backpack for Women - School Bag with USB Charging Port',
        description: 'Trendy canvas backpack with large capacity and multiple pockets. Includes USB charging port for convenience. Padded laptop compartment fits up to 14 inch. Adjustable shoulder straps. Size: 30x42x15 cm.',
        original_price: 520.00,
        image_url: 'https://m.media-amazon.com/images/I/71oZcKQYHqL._AC_SL1500_.jpg',
        source_product_url: 'https://www.amazon.com/dp/B06JKL7890'
    }
];

products.forEach((product, index) => {
    const finalPrice = (product.original_price * 1.30).toFixed(2);
    db.prepare(
        'INSERT INTO products (title, description, original_price, final_price, image_url, source_product_url, status) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(
        product.title,
        product.description,
        product.original_price,
        parseFloat(finalPrice),
        product.image_url,
        product.source_product_url,
        'available'
    );
    console.log(`✅ Product ${index + 1}: ${product.title.substring(0, 50)}...`);
    console.log(`   Original: EGP ${product.original_price.toFixed(2)} → Final: EGP ${finalPrice}\n`);
});

console.log('========================================');
console.log('🎉 Database seeded successfully!');
console.log('========================================');
console.log('\n📋 Default Admin Login:');
console.log('   URL: http://localhost:3000/admin/login');
console.log('   Email: admin@bagley.com');
console.log('   Password: admin123');
console.log('\n🛍️ Visit the store: http://localhost:3000');
console.log('========================================\n');

db.close();