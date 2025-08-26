const express = require('express');
const cors = require('cors');
require('dotenv').config();

// Import modules
const { connectDatabase } = require('./config/database');
const apiRoutes = require('./routes/api');
const { startEmailScheduler } = require('./utils/scheduler');

const app = express();

// CORS configuration with wildcard for headers (DEVELOPMENT ONLY)
app.use(cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['*'],
    credentials: false // cannot use credentials with '*'
}));

// Middleware with wildcard headers
app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', req.get('origin') || '*');
    res.header('Access-Control-Allow-Credentials', 'true');
    res.header('Access-Control-Allow-Methods', 'GET,PUT,POST,DELETE,OPTIONS');
    res.header('Access-Control-Allow-Headers', '*');
    if (req.method === 'OPTIONS') {
        res.status(200).end();
        return;
    }
    next();
});

app.use(express.json({ limit: '50mb' }));

// Connect to database
connectDatabase();

// Routes
app.use('/api', apiRoutes);

// Error handling middleware
app.use((error, req, res, next) => {
    console.error('❌ Unhandled error:', error.message);
    res.status(500).json({
        error: 'Internal server error',
        message: error.message,
        path: `${req.method} ${req.path}`,
        timestamp: new Date().toISOString()
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        error: 'Endpoint not found',
        method: req.method,
        path: req.path,
        availableEndpoints: [
            'POST /api/register',
            'POST /api/login',
            'POST /api/profiles',
            'GET /api/profiles',
            'GET /api/profiles/:id',
            'DELETE /api/profiles/:id',
            'GET /api/stats',
            'GET /api/users',
            'GET /api/tags',
            'POST /api/tags',
            'DELETE /api/tags/:id',
            'GET /api/health',
            'POST /api/me/email-info',
            'GET /api/me/email-info',
            'PUT /api/me/sender-credentials'
        ]
    });
});

// Server startup
const PORT = process.env.PORT || 8080;
const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
    console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log('⚠️ WARNING: Using wildcard CORS headers - DEVELOPMENT ONLY!');
});

// Graceful shutdown handling
const mongoose = require('mongoose');
let stopScheduler = null;

// Start email scheduler after DB is connected
setTimeout(() => {
    try {
        stopScheduler = startEmailScheduler();
    } catch (e) {
        console.error('Failed to start email scheduler:', e.message);
    }
}, 2000);

process.on('SIGTERM', () => {
    console.log('🛑 Shutting down gracefully...');
    if (stopScheduler) {
        try { stopScheduler(); } catch (_) {}
    }
    server.close(() => {
        console.log('🧰 HTTP server closed');
    });
    mongoose.connection.close(() => {
        console.log('✅ MongoDB connection closed');
        process.exit(0);
    });
});

process.on('SIGINT', () => {
    console.log('🛑 Shutting down gracefully...');
    if (stopScheduler) {
        try { stopScheduler(); } catch (_) {}
    }
    server.close(() => {
        console.log('🧰 HTTP server closed');
    });
    mongoose.connection.close(() => {
        console.log('✅ MongoDB connection closed');
        process.exit(0);
    });
});
