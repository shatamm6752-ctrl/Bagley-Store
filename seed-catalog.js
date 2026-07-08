const { getDatabase } = require('./database/connection');
const bcrypt = require('bcryptjs');

const db = getDatabase();

console.log('🌱 Clearing and seeding catalog with 20 premium products...\n');

// Clear existing data
db.exec('DELETE FROM orders');
db.exec('DELETE FROM products');
db.exec('DELETE FROM users');

// Create admin user
const hashedPassword = bcrypt.hashSync('admin123', 10);
db.prepare('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)').run(
    'Admin', 'admin@bagley.com', hashedPassword, 'admin'
);
console.log('✅ Admin user created (admin@bagley.com / admin123)\n');

// 20 Premium Products with Arabic titles and Unsplash images
const products = [
    // Women's Bags (10 items)
    {
        title: 'حقيبة يد نسائية فاخرة - جلد طبيعي',
        description: 'حقيبة يد أنيقة مصنوعة من الجلد الطبيعي الفاخر. تصميم عصري يناسب جميع المناسبات. تحتوي على جيوب داخلية وخارجية متعددة. مقاس مناسب لحمل Essentials اليومية.',
        original_price: 850.00,
        image_url: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=500&q=80',
        category: 'women-bags'
    },
    {
        title: 'شنطة كتف عصرية للنساء - قماش عالي الجودة',
        description: 'شنطة كتف عملية وأنيقة مصنوعة من قماش عالي الجودة ومقاومة للماء. حزام كتف قابل للتعديل. مثالية للاستخدام اليومي والرحلات.',
        original_price: 450.00,
        image_url: 'https://images.unsplash.com/photo-1591561954557-26941169b49e?w=500&q=80',
        category: 'women-bags'
    },
    {
        title: 'حقيبة ظهر نسائية - تصميم عصري',
        description: 'حقيبة ظهر نسائية بتصميم عصري وأنيق. مصنوعة من مواد متينة وخفيفة الوزن. تحتوي على قسم مخصص للابتوب. مثالية للعمل والدراسة.',
        original_price: 650.00,
        image_url: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=500&q=80',
        category: 'women-bags'
    },
    {
        title: 'كلاتش سهرة فاخر - لمعان أنيق',
        description: 'كلاتش سهرة فاخر بتصميم لامع وجذاب. مثالي للحفلات والمناسبات الخاصة. يحتوي على سلسلة قابلة للإزالة. حجم مثالي لحمل الهاتف والمستحضرات.',
        original_price: 380.00,
        image_url: 'https://images.unsplash.com/photo-1566150905458-1bf1fc113f0d?w=500&q=80',
        category: 'women-bags'
    },
    {
        title: 'حقيبة تسوق كبيرة - عملية وأنيقة',
        description: 'حقيبة تسوق كبيرة بسعة واسعة. مصممة لتحمل جميع احتياجاتك اليومية. أزرار مغلقة للحفاظ على أمان الأشياء. مقبض مريح وحزام كتف قابل للإزالة.',
        original_price: 520.00,
        image_url: 'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?w=500&q=80',
        category: 'women-bags'
    },
    {
        title: 'حقيبة كروس بودي صغيرة - عملية',
        description: 'حقيبة كروس بودي صغيرة ومثالية للاستخدام اليومي. تصميم عملي يجعلها مناسبة للخروج والرحلات السريعة. جيوب متعددة لتنظيم الأشياء.',
        original_price: 320.00,
        image_url: 'https://images.unsplash.com/photo-1601924634867-3a6b5f0e5e5e?w=500&q=80',
        category: 'women-bags'
    },
    {
        title: 'حقيبة عمل احترافية - جلد صناعي فاخر',
        description: 'حقيبة عمل احترافية بتصميم أنيق يناسب بيئة العمل. مصنوعة من جلد صناعي فاخر. تحتوي على قسم مخصص للابتوب والآيباد. جيوب منظمة للمستندات.',
        original_price: 750.00,
        image_url: 'https://images.unsplash.com/photo-1594223274512-ad4803739b7c?w=500&q=80',
        category: 'women-bags'
    },
    {
        title: 'حقيبة سفر متعددة الوظائف',
        description: 'حقيبة سفر عملية ومتعددة الاستخدام. يمكن استخدامها كحقيبة ظهر أو حقيبة كتف. مصنوعة من مواد متينة ومقاومة للخدش. مثالية للسفر والرحلات القصيرة.',
        original_price: 680.00,
        image_url: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=500&q=80',
        category: 'women-bags'
    },
    {
        title: 'حقيبة يد صغيرة - كلاسيكية',
        description: 'حقيبة يد صغيرة بتصميم كلاسيكي خالد. مصنوعة من جلد عالي الجودة. إغلاق بسحاب معدني. سلسلة كتف قابلة للإزالة. تناسب جميع الأوقات.',
        original_price: 420.00,
        image_url: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=500&q=80',
        category: 'women-bags'
    },
    {
        title: 'حقيبة مساء فاخرة - لمعان راقي',
        description: 'حقيبة مساء فاخرة بتصميم لامع وراقي. مثالية للسهرات والمناسبات الخاصة. مواد عالية الجودة مع لمعان أنيق. حجم مثائي لحاجياتك الأساسية.',
        original_price: 580.00,
        image_url: 'https://images.unsplash.com/photo-1566150905458-1bf1fc113f0d?w=500&q=80',
        category: 'women-bags'
    },

    // Women's Leather Belts (5 items)
    {
        title: 'حزام جلدي نسائي - تصميم كلاسيكي',
        description: 'حزام جلدي نسائي فاخر بتصميم كلاسيكي أنيق. مصنوع من جلد طبيعي عالي الجودة. إبزيم معدني لامع. متوفر بألوان متعددة. مناسب للاستخدام اليومي والمناسبات.',
        original_price: 180.00,
        image_url: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=500&q=80',
        category: 'women-belts'
    },
    {
        title: 'حزام جلدي نسائي - إبزيم مزخرف',
        description: 'حزام جلدي نسائي بتصميم عصري وإبزيم مزخرف. جلد طبيعي ناعم ومريح. عرض 2.5 سم مناسب للفتحات المختلفة. لون بني كلاسيكي.',
        original_price: 220.00,
        image_url: 'https://images.unsplash.com/photo-1624222247344-550fb8ef0789?w=500&q=80',
        category: 'women-belts'
    },
    {
        title: 'حزام جلدي نسائي - لون أسود فاخر',
        description: 'حزام جلدي نسائي باللون الأسود الفاخر. إبزيم ذهبي أنيق. جلد إيطالي عالي الجودة. تصميم يناسب جميع الأذواق. مثالي للعمل والمناسبات.',
        original_price: 250.00,
        image_url: 'https://images.unsplash.com/photo-1594223274512-ad4803739b7c?w=500&q=80',
        category: 'women-belts'
    },
    {
        title: 'حزام جلدي نسائي - تصميم رفيع',
        description: 'حزام جلدي نسائي رفيع وأنيق. عرض 2 سم مناسب للفساتين والبنطلونات. إبزيم صغير ومزخرف. جلد طبيعي ناعم الملمس. ألوان متعددة متوفرة.',
        original_price: 160.00,
        image_url: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=500&q=80',
        category: 'women-belts'
    },
    {
        title: 'حزام جلدي نسائي - فاخر بزخارف',
        description: 'حزام جلدي نسائي فاخر مع زخارف يدوية. إبزيم كبير ومميز. جلد طبيعي 100%. تصميم فريد يضيف لمسة أنيقة لإطلالتك. مناسب للفساتين والجينز.',
        original_price: 290.00,
        image_url: 'https://images.unsplash.com/photo-1624222247344-550fb8ef0789?w=500&q=80',
        category: 'women-belts'
    },

    // Men's Leather Belts (5 items)
    {
        title: 'حزام جلدي رجالي - كلاسيكي',
        description: 'حزام جلدي رجالي كلاسيكي بتصميم أنيق. مصنوع من جلد طبيعي عالي الجودة. إبزيم معدني لامع. عرض 3.5 سم مناسب للاستخدام اليومي والرسمي.',
        original_price: 200.00,
        image_url: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=500&q=80',
        category: 'men-belts'
    },
    {
        title: 'حزام جلدي رجالي - إبزيم فضي',
        description: 'حزام جلدي رجالي بتصميم عصري. إبزيم فضي لامع يضيف لمسة أنيقة. جلد طبيعي متين وطويل الأمد. مناسب للبنطلونات الرسمية والجينز.',
        original_price: 240.00,
        image_url: 'https://images.unsplash.com/photo-1624222247344-550fb8ef0789?w=500&q=80',
        category: 'men-belts'
    },
    {
        title: 'حزام جلدي رجالي - فاخر',
        description: 'حزام جلدي رجالي فاخر بتصميم راقي. جلد إيطالي عالي الجودة. إبزيم أسود لامع. عرض 3 سم مناسب لجميع الأحجام. مثالي للمناسبات الرسمية.',
        original_price: 320.00,
        image_url: 'https://images.unsplash.com/photo-1594223274512-ad4803739b7c?w=500&q=80',
        category: 'men-belts'
    },
    {
        title: 'حزام جلدي رجالي - عملي',
        description: 'حزام جلدي رجالي عملي ومتعدد الاستخدام. تصميم بسيط وأنيق يناسب جميع الأذواق. إبزيم قابل للتدوير. جلد طبيعي مقاوم للخدش.',
        original_price: 180.00,
        image_url: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=500&q=80',
        category: 'men-belts'
    },
    {
        title: 'حزام جلدي رجالي - فاخر بزخارف',
        description: 'حزام جلدي رجالي فاخر مع زخارف يدوية مميزة. إبزيم كبير ومزخرف. جلد طبيعي 100%. تصميم فريد يضيف لمسة مميزة لإطلالتك. مناسب للعمل والمناسبات.',
        original_price: 350.00,
        image_url: 'https://images.unsplash.com/photo-1624222247344-550fb8ef0789?w=500&q=80',
        category: 'men-belts'
    }
];

console.log('📦 Inserting ' + products.length + ' premium products...\n');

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
        'https://bagley.eg/product/' + (index + 1),
        'available'
    );

    console.log(`✅ ${index + 1}. ${product.title}`);
    console.log(`   Category: ${product.category}`);
    console.log(`   Original: EGP ${product.original_price.toFixed(2)} → Final: EGP ${finalPrice}\n`);
});

console.log('========================================');
console.log('🎉 Catalog seeded successfully!');
console.log('========================================');
console.log('\n📋 Default Admin Login:');
console.log('   URL: http://localhost:3000/admin/login');
console.log('   Email: admin@bagley.com');
console.log('   Password: admin123');
console.log('\n📞 Contact / Vodafone Cash: 01066526729');
console.log('\n🛍️ Visit the store: http://localhost:3000');
console.log('========================================\n');

db.close();