const jwt = require('jsonwebtoken');

// Admin check function
const isAdmin = (username) => {
    return username === "admin123";
};

// JWT Authentication middleware
function authenticateJWT(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
        return res.status(401).json({ error: 'Authorization header missing' });
    }
    
    if (!authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Invalid authorization format' });
    }
    
    const token = authHeader.split(' ')[1];
    if (!token) {
        return res.status(401).json({ error: 'Token missing or invalid' });
    }
    
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        console.log(`✅ JWT verified for user: ${decoded.username}`);
        req.userjwt = decoded;
        next();
    } catch (err) {
        console.error('JWT verification error:', err.message);
        res.status(403).json({ error: 'Invalid or expired token' });
    }
}

module.exports = { authenticateJWT, isAdmin };
