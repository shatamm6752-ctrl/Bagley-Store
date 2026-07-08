const jwt = require('jsonwebtoken');
require('dotenv').config();

const JWT_SECRET = process.env.JWT_SECRET || 'bagley_super_secret_jwt_key_2026';

// Middleware to verify admin JWT token
function verifyToken(req, res, next) {
    const token = req.cookies?.token || req.headers['authorization']?.split(' ')[1];

    if (!token) {
        return res.redirect('/admin/login');
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.user = decoded;
        next();
    } catch (error) {
        return res.redirect('/admin/login');
    }
}

// Generate JWT token
function generateToken(user) {
    return jwt.sign(
        { user_id: user.user_id, name: user.name, email: user.email, role: user.role },
        JWT_SECRET,
        { expiresIn: '24h' }
    );
}

module.exports = { verifyToken, generateToken };