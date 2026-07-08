const axios = require('axios');
const cheerio = require('cheerio');

// Brand protection: remove marketplace names from text
function cleanBrandText(text) {
    if (!text) return text;
    
    // Remove Amazon references
    text = text.replace(/\bAmazon\b/gi, 'Bagley');
    text = text.replace(/\bAmazon\.eg\b/gi, 'Bagley');
    text = text.replace(/\bAmazon\.com\b/gi, 'Bagley');
    text = text.replace(/\bNoon\b/gi, 'Bagley');
    text = text.replace(/\bNoon\.com\b/gi, 'Bagley');
    text = text.replace(/\bNoon\.eg\b/gi, 'Bagley');
    
    // Remove common marketplace phrases
    text = text.replace(/\bSold by Amazon\b/gi, 'Sold by Bagley');
    text = text.replace(/\bShips from Amazon\b/gi, 'Ships from Bagley');
    text = text.replace(/\bDelivered by Noon\b/gi, 'Delivered by Bagley');
    text = text.replace(/\bFulfilled by Amazon\b/gi, 'Fulfilled by Bagley');
    
    // Remove marketplace-specific marketing text
    text = text.replace(/\bAmazon Prime\b/gi, 'Bagley Premium');
    text = text.replace(/\bNoon Express\b/gi, 'Bagley Express');
    
    return text;
}

// Extract price from various formats
function extractPrice(priceText) {
    if (!priceText) return null;
    
    // Remove currency symbols and extract number
    const cleaned = priceText.replace(/[^\d.,]/g, '').trim();
    
    // Handle different decimal separators
    if (cleaned.includes(',')) {
        // Could be 1,234.56 or 1.234,56
        const parts = cleaned.split(',');
        if (parts.length === 2) {
            const lastPart = parts[parts.length - 1];
            if (lastPart.length === 2) {
                // Format: 1,234.56 or 1 234,56
                const before = parts.slice(0, -1).join('');
                const after = parts[parts.length - 1];
                return parseFloat(before + '.' + after);
            } else {
                // Format: 1.234,56 (European)
                const before = parts.slice(0, -1).join('');
                return parseFloat(before + '.' + after);
            }
        }
    }
    
    return parseFloat(cleaned.replace(/[^\d.]/g, ''));
}

// Scrape Amazon product page
async function scrapeAmazon(url) {
    try {
        const response = await axios.get(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
                'Accept-Language': 'en-US,en;q=0.5',
                'Accept-Encoding': 'gzip, deflate, br',
                'Connection': 'keep-alive',
                'Upgrade-Insecure-Requests': '1'
            },
            timeout: 10000
        });

        const $ = cheerio.load(response.data);

        // Extract title
        const title = $('#productTitle').text().trim() || 
                     $('h1.a-size-large').text().trim() ||
                     $('h1[data-automation-id="product-title"]').text().trim();

        // Extract price - try multiple selectors
        let price = null;
        const priceSelectors = [
            '.a-price .a-offscreen',
            '#priceblock_ourprice',
            '#priceblock_dealprice',
            '.a-price-whole',
            '[data-automation-id="product-price"]',
            '.a-price'
        ];

        for (const selector of priceSelectors) {
            const priceText = $(selector).first().text().trim();
            if (priceText) {
                price = extractPrice(priceText);
                if (price) break;
            }
        }

        // Extract description
        const description = $('#productDescription').text().trim() ||
                           $('[data-automation-id="product-description"]').text().trim() ||
                           $('#feature-bullets').text().trim();

        // Extract image - try multiple selectors
        const imageUrl = $('#landingImage').attr('src') ||
                        $('#imgBlkFront').attr('src') ||
                        $('.a-dynamic-image').first().attr('src') ||
                        $('[data-automation-id="product-image"]').attr('src');

        if (!title || !price || !imageUrl) {
            throw new Error('Could not extract required product information. Please check the URL.');
        }

        return {
            success: true,
            data: {
                title: cleanBrandText(title),
                description: cleanBrandText(description),
                original_price: price,
                image_url: imageUrl,
                source_url: url
            }
        };

    } catch (error) {
        console.error('Amazon scraping error:', error.message);
        return {
            success: false,
            error: 'Failed to scrape Amazon product: ' + error.message
        };
    }
}

// Scrape Noon product page
async function scrapeNoon(url) {
    try {
        const response = await axios.get(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
                'Accept-Language': 'en-US,en;q=0.5',
                'Accept-Encoding': 'gzip, deflate, br',
                'Connection': 'keep-alive'
            },
            timeout: 10000
        });

        const $ = cheerio.load(response.data);

        // Extract title
        const title = $('h1[data-qa="product-name"]').text().trim() ||
                     $('.product-title').text().trim() ||
                     $('h1').first().text().trim();

        // Extract price
        let price = null;
        const priceSelectors = [
            '[data-qa="product-price"]',
            '.price',
            '.product-price',
            '.currentPrice'
        ];

        for (const selector of priceSelectors) {
            const priceText = $(selector).first().text().trim();
            if (priceText) {
                price = extractPrice(priceText);
                if (price) break;
            }
        }

        // Extract description
        const description = $('[data-qa="product-description"]').text().trim() ||
                           $('.product-description').text().trim() ||
                           $('.description').text().trim();

        // Extract image
        const imageUrl = $('[data-qa="product-image"] img').attr('src') ||
                        $('.product-image img').attr('src') ||
                        $('.image-container img').first().attr('src');

        if (!title || !price || !imageUrl) {
            throw new Error('Could not extract required product information. Please check the URL.');
        }

        return {
            success: true,
            data: {
                title: cleanBrandText(title),
                description: cleanBrandText(description),
                original_price: price,
                image_url: imageUrl,
                source_url: url
            }
        };

    } catch (error) {
        console.error('Noon scraping error:', error.message);
        return {
            success: false,
            error: 'Failed to scrape Noon product: ' + error.message
        };
    }
}

// Main scraper function
async function scrapeProduct(url) {
    if (!url) {
        return { success: false, error: 'URL is required' };
    }

    console.log(`🔍 Scraping product from: ${url}`);

    // Detect platform
    if (url.includes('amazon') || url.includes('amzn')) {
        return await scrapeAmazon(url);
    } else if (url.includes('noon')) {
        return await scrapeNoon(url);
    } else {
        return {
            success: false,
            error: 'Unsupported platform. Please provide an Amazon or Noon product URL.'
        };
    }
}

// ============================================================
// AI CHATBOT - Egyptian Arabic & English Support
// ============================================================

// AI Chatbot responses - Egyptian Arabic & English
const botResponses = {
    // Greetings
    'hello': 'Hello! Welcome to Bagley. How can I help you today?',
    'hi': 'Hi there! Welcome to Bagley. How can I help you?',
    'مرحبا': 'أهلاً بك في باجلي! 👋 كيف ممكن أساعدك اليوم؟',
    'السلام': 'وعليكم السلام! أهلاً بك في باجلي. كيف ممكن أساعدك؟',
    'help': 'I can help you with product information, orders, and payments. What do you need?',
    'مساعدة': 'أقدر أساعدك في معلومات المنتجات، الأوردرات، والدفع. إيه اللي محتاجه؟',
    
    // Return policy - PRIORITY RESPONSE
    'return': '✅ Bagley Guarantee: We offer FREE exchange and return within 14 days on all products! If you\'re not satisfied, contact us at 01066526729.',
    'refund': '✅ Yes! We have a 14-day free return and exchange policy on all products. Call us at 01066526729 to initiate a return.',
    'استرجاع': '✅ ضمان Bagley: عندنا استبدال واسترجاع مجاني خلال 14 يوم على جميع المنتجات! لو مش راضٍ، كلمنا على 01066526729.',
    'استبدال': '✅ طبعاً! عندنا سياسة استبدال واسترجاع مجاني لمدة 14 يوم على جميع المنتجات. كلمنا على 01066526729.',
    'exchange': '✅ Yes! Free exchange within 14 days on all products. Contact us at 01066526729.',
    'garanty': '✅ Bagley Guarantee: Free exchange and return within 14 days on all products!',
    'ضمان': '✅ ضمان Bagley: استبدال واسترجاع مجاني خلال 14 يوم على جميع المنتجات!',
    
    // Pricing
    'price': 'Our prices range from 400 to 3000 EGP. All prices include a 30% markup and 60 EGP shipping fee.',
    'سعر': 'أسعارنا من 400 لـ 3000 جنيه. كل الأسعار شاملة 30% و 60 جنيه شحن.',
    'pricing': 'Customer Price = (Base Price × 1.30) + 60 EGP shipping. This ensures quality service.',
    
    // Shipping
    'shipping': 'We ship across Egypt in 3-7 business days. Shipping fee is 60 EGP.',
    'شحن': 'بنشحن لجميع أنحاء مصر خلال 3-7 أيام عمل. رسوم الشحن 60 جنيه.',
    'delivery': 'Delivery takes 3-7 business days across Egypt. Shipping fee: 60 EGP.',
    
    // Payment
    'payment': 'We accept Vodafone Cash payments. Our number is 01066526729.',
    'دفع': 'بنقبل الدفع عبر فودافون كاش. رقمنا هو 01066526729.',
    'vodafone': 'Pay via Vodafone Cash to: 01066526729',
    'cash': 'We accept Vodafone Cash. Number: 01066526729',
    
    // Orders
    'order': 'To place an order, browse our products, click "Buy Now", fill in your details, and complete payment via Vodafone Cash.',
    'اوردر': 'عشان تعمل أوردر، تصفح المنتجات، اضغط "اشتري الآن"، املأ بياناتك، واكمل الدفع عبر فودافون كاش.',
    'buy': 'Click "Buy Now" on any product, fill in your shipping details, and pay via Vodafone Cash to 01066526729.',
    
    // Contact
    'contact': 'You can reach us at support@bagley.com or call 01066526729.',
    'تواصل': 'تقدر تتواصل معنا على support@bagley.com أو تتصل على 01066526729.',
    'phone': 'Call us at: 01066526729',
    'email': 'Email us at: support@bagley.com',
    
    // Products
    'products': 'We sell premium women\'s bags, belts, and men\'s wallets. All with 14-day return policy!',
    'منتجات': 'بنبيع شنط نسائي فاخرة، أحزمة، ومحافظ رجالية. كلها مع ضمان استرجاع 14 يوم!',
    'bags': 'We have beautiful women\'s bags from 400 to 3000 EGP. All with free 14-day returns!',
    'شنط': 'عندنا شنط نسائي جميلة من 400 لـ 3000 جنيه. كلها مع استرجاع مجاني 14 يوم!',
    
    // Default
    'default': 'Thank you for contacting Bagley! For specific questions, please call us at 01066526729 or email support@bagley.com. Remember: 14-day free returns on all products!'
};

// Simple chatbot function
function getBotResponse(message) {
    if (!message) return botResponses['default'];
    
    const lowerMessage = message.toLowerCase().trim();
    
    // Check for keyword matches
    for (const [keyword, response] of Object.entries(botResponses)) {
        if (keyword === 'default') continue;
        if (lowerMessage.includes(keyword)) {
            return response;
        }
    }
    
    // Default response
    return botResponses['default'];
}

module.exports = { 
    scrapeProduct, 
    cleanBrandText,
    getBotResponse 
};
