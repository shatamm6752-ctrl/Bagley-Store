const express = require('express');
const router = express.Router();
const { getDatabase } = require('../database/connection');

router.use(express.json());

function getDb() {
    return getDatabase();
}

// ============================================================
// PAYMENT GATEWAY ROUTES
// ============================================================

// POST /api/payments/checkout - Initiate payment for an order
router.post('/checkout', (req, res) => {
    try {
        const db = getDb();
        const { order_id } = req.body;

        if (!order_id) {
            return res.status(400).json({ success: false, message: 'Order ID is required' });
        }

        // Fetch order details
        const order = db.prepare(
            `SELECT o.*, p.title as product_title 
             FROM orders o 
             LEFT JOIN products p ON o.product_id = p.product_id 
             WHERE o.order_id = ?`
        ).get(order_id);

        if (!order) {
            return res.status(404).json({ success: false, message: 'Order not found' });
        }

        // Generate a unique transaction reference
        const transactionRef = 'TXN-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9).toUpperCase();
        const paymentGatewayUrl = `/api/payments/process?order_id=${order.order_id}&amount=${order.total_amount}&ref=${transactionRef}`;

        console.log('\n========================================');
        console.log('🔐 PAYMENT GATEWAY CHECKOUT INITIATED');
        console.log('========================================');
        console.log(`Order #${order.order_id}`);
        console.log(`Product: ${order.product_title}`);
        console.log(`Customer: ${order.customer_name}`);
        console.log(`Amount: EGP ${parseFloat(order.total_amount).toFixed(2)}`);
        console.log(`Transaction Ref: ${transactionRef}`);
        console.log('========================================\n');

        res.json({
            success: true,
            message: 'Payment initiated',
            data: {
                order_id: order.order_id,
                amount: order.total_amount,
                transaction_reference: transactionRef,
                payment_url: paymentGatewayUrl,
                gateway_response: {
                    iframe_url: `https://accept.paymob.com/api/acceptance/iframes/123456?payment_token=${transactionRef}`,
                    transaction_id: transactionRef
                }
            }
        });
    } catch (error) {
        console.error('Checkout error:', error);
        res.status(500).json({ success: false, message: 'Payment processing error' });
    }
});

// GET /api/payments/process - Simulated payment processing page
router.get('/process', (req, res) => {
    const { order_id, amount, ref } = req.query;

    res.send(`
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Secure Payment - Bagley</title>
            <style>
                * { margin: 0; padding: 0; box-sizing: border-box; }
                body { 
                    font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                    min-height: 100vh;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }
                .payment-card {
                    background: white;
                    border-radius: 20px;
                    padding: 40px;
                    width: 420px;
                    box-shadow: 0 20px 60px rgba(0,0,0,0.3);
                }
                .payment-card h2 {
                    color: #333;
                    margin-bottom: 20px;
                    text-align: center;
                }
                .amount {
                    text-align: center;
                    font-size: 32px;
                    font-weight: bold;
                    color: #667eea;
                    margin: 20px 0;
                }
                .amount span { font-size: 16px; color: #999; }
                .card-form { margin-top: 20px; }
                .card-form label {
                    display: block;
                    margin: 10px 0 5px;
                    color: #555;
                    font-size: 14px;
                }
                .card-form input {
                    width: 100%;
                    padding: 12px;
                    border: 2px solid #e0e0e0;
                    border-radius: 8px;
                    font-size: 16px;
                    transition: border-color 0.3s;
                }
                .card-form input:focus {
                    outline: none;
                    border-color: #667eea;
                }
                .card-row {
                    display: flex;
                    gap: 10px;
                }
                .card-row div { flex: 1; }
                .pay-btn {
                    width: 100%;
                    padding: 14px;
                    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                    color: white;
                    border: none;
                    border-radius: 8px;
                    font-size: 18px;
                    font-weight: bold;
                    cursor: pointer;
                    margin-top: 20px;
                    transition: transform 0.2s;
                }
                .pay-btn:hover { transform: translateY(-2px); }
                .secure-badge {
                    text-align: center;
                    margin-top: 15px;
                    color: #999;
                    font-size: 12px;
                }
                .success-message {
                    background: #d4edda;
                    color: #155724;
                    padding: 15px;
                    border-radius: 8px;
                    text-align: center;
                    margin-top: 20px;
                    display: none;
                }
                .error-message {
                    background: #f8d7da;
                    color: #721c24;
                    padding: 15px;
                    border-radius: 8px;
                    text-align: center;
                    margin-top: 20px;
                    display: none;
                }
            </style>
        </head>
        <body>
            <div class="payment-card">
                <h2>🔒 Secure Payment</h2>
                <p style="text-align:center;color:#666;">Complete your purchase securely</p>
                <div class="amount">EGP ${parseFloat(amount).toFixed(2)} <span>Order #${order_id}</span></div>
                
                <div class="card-form">
                    <label>Card Number</label>
                    <input type="text" id="cardNumber" value="4242 4242 4242 4242" readonly>
                    
                    <div class="card-row">
                        <div>
                            <label>Expiry Date</label>
                            <input type="text" id="expiry" value="12/28" readonly>
                        </div>
                        <div>
                            <label>CVV</label>
                            <input type="text" id="cvv" value="123" readonly>
                        </div>
                    </div>
                    
                    <button class="pay-btn" id="payBtn">
                        💳 Pay EGP ${parseFloat(amount).toFixed(2)}
                    </button>
                    
                    <div class="success-message" id="successMsg">
                        ✅ Payment Successful! Redirecting...
                    </div>
                    <div class="error-message" id="errorMsg">
                        ❌ Payment Failed. Please try again.
                    </div>
                    
                    <div class="secure-badge">
                        🔐 Secured by Bagley Payments (Sandbox) • Test Mode
                    </div>
                </div>
            </div>

            <script>
                document.getElementById('payBtn').addEventListener('click', async function() {
                    const btn = this;
                    btn.disabled = true;
                    btn.textContent = '⏳ Processing...';
                    
                    setTimeout(async () => {
                        try {
                            const response = await fetch('/api/payments/webhook', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({
                                    type: 'payment.success',
                                    data: {
                                        order_id: ${order_id},
                                        transaction_reference: '${ref}',
                                        amount: ${amount},
                                        payment_method: 'Credit Card',
                                        status: 'success',
                                        gateway: 'paymob_sandbox'
                                    }
                                })
                            });

                            const result = await response.json();
                            if (result.success) {
                                document.getElementById('successMsg').style.display = 'block';
                                btn.textContent = '✅ Paid Successfully';
                                setTimeout(() => {
                                    window.location.href = '/order/${order_id}/confirmation';
                                }, 2000);
                            } else {
                                document.getElementById('errorMsg').style.display = 'block';
                                btn.textContent = '❌ Payment Failed - Retry';
                                btn.disabled = false;
                            }
                        } catch (error) {
                            document.getElementById('errorMsg').style.display = 'block';
                            btn.textContent = '❌ Error - Retry';
                            btn.disabled = false;
                        }
                    }, 2000);
                });
            </script>
        </body>
        </html>
    `);
});

// POST /api/payments/webhook - Payment Gateway Webhook
router.post('/webhook', (req, res) => {
    try {
        const db = getDb();
        const { type, data } = req.body;

        console.log('\n========================================');
        console.log('📡 PAYMENT WEBHOOK RECEIVED');
        console.log('========================================');
        console.log(`Type: ${type}`);
        console.log(`Data:`, JSON.stringify(data, null, 2));
        console.log('========================================\n');

        if (type === 'payment.success' || type === 'transaction.updated') {
            const { order_id, transaction_reference, status } = data;

            if (status === 'success') {
                // Update order payment status to 'Paid'
                db.prepare(
                    'UPDATE orders SET payment_status = ?, transaction_reference = ?, order_status = ?, updated_at = CURRENT_TIMESTAMP WHERE order_id = ?'
                ).run('Paid', transaction_reference, 'Ordered from Supplier', order_id);

                // Fetch updated order for fulfillment notification
                const order = db.prepare(
                    `SELECT o.*, p.title as product_title, p.source_product_url 
                     FROM orders o 
                     LEFT JOIN products p ON o.product_id = p.product_id 
                     WHERE o.order_id = ?`
                ).get(order_id);

                if (order) {
                    console.log('\n========================================');
                    console.log('✅ PAYMENT CONFIRMED - FULFILLMENT TRIGGERED');
                    console.log('========================================');
                    console.log(`Order #${order.order_id}`);
                    console.log(`Payment Status: ${order.payment_status}`);
                    console.log(`Transaction Ref: ${transaction_reference}`);
                    console.log(`Product: ${order.product_title}`);
                    console.log(`Customer: ${order.customer_name}`);
                    console.log(`Phone: ${order.customer_phone}`);
                    console.log(`Address: ${order.customer_address}`);
                    console.log(`📦 Fulfillment URL: ${order.source_product_url}`);
                    console.log('========================================\n');
                }

                return res.json({ success: true, message: 'Payment processed and order updated' });
            } else if (status === 'failed') {
                db.prepare('UPDATE orders SET payment_status = ? WHERE order_id = ?').run('Failed', order_id);
                console.log(`❌ Payment FAILED for Order #${order_id}`);
                return res.json({ success: false, message: 'Payment failed' });
            }
        }

        // Handle refund events
        if (type === 'refund.created') {
            console.log(`🔄 Refund initiated for Order #${data.order_id}`);
            db.prepare('UPDATE orders SET payment_status = ? WHERE order_id = ?').run('Refunded', data.order_id);
            return res.json({ success: true, message: 'Refund processed' });
        }

        res.json({ success: true, message: 'Webhook received' });

    } catch (error) {
        console.error('Webhook error:', error);
        res.status(500).json({ success: false, message: 'Webhook processing error' });
    }
});

// GET /api/payments/status/:orderId - Check payment status
router.get('/status/:orderId', (req, res) => {
    try {
        const db = getDb();
        const order = db.prepare(
            'SELECT order_id, payment_status, transaction_reference, total_amount FROM orders WHERE order_id = ?'
        ).get(req.params.orderId);

        if (!order) {
            return res.status(404).json({ success: false, message: 'Order not found' });
        }

        res.json({
            success: true,
            data: {
                order_id: order.order_id,
                payment_status: order.payment_status,
                transaction_reference: order.transaction_reference,
                amount: order.total_amount
            }
        });
    } catch (error) {
        console.error('Payment status error:', error);
        res.status(500).json({ success: false, message: 'Error checking payment status' });
    }
});

module.exports = router;