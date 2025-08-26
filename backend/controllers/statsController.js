const mongoose = require('mongoose');
const { Profile, Tag } = require('../models');

// Get stats
const getStats = async (req, res) => {
    try {
        const requestingUser = req.userjwt.username;
        const requestingUserIsAdmin = req.userjwt.isAdmin;
        const { username: filterUsername } = req.query;
        
        if (!requestingUser) {
            return res.status(400).json({
                error: 'Invalid JWT token - username missing',
                action: 'validation_failed'
            });
        }
        
        let userFilter = {};
        let statsUsername = requestingUser;
        
        if (requestingUserIsAdmin) {
            if (filterUsername) {
                userFilter.username = filterUsername.toLowerCase().trim();
                statsUsername = filterUsername;
            }
        } else {
            if (filterUsername && filterUsername.toLowerCase().trim() !== requestingUser.toLowerCase()) {
                return res.status(403).json({
                    error: 'Access denied - you can only view your own stats',
                    action: 'access_denied'
                });
            }
            userFilter.username = requestingUser.toLowerCase().trim();
        }
        
        const [totalProfiles, profilesWithEmail, profilesWithPhone, recentProfiles, totalTags, totalEmailsSent, emailsSentToday] = await Promise.all([
            Profile.countDocuments(userFilter),
            Profile.countDocuments({ ...userFilter, email: { $ne: '' } }),
            Profile.countDocuments({ ...userFilter, phone: { $ne: '' } }),
            Profile.countDocuments({
                ...userFilter,
                scrapedAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
            }),
            Tag.countDocuments({ username: statsUsername }),
            // Sum emailSentCount across profiles
            Profile.aggregate([
                { $match: userFilter },
                { $group: { _id: null, total: { $sum: "$emailSentCount" } } }
            ]).then(r => (r[0]?.total) || 0),
            // Count profiles with lastEmailSentAt today OR compute from history
            Profile.countDocuments({
                ...userFilter,
                lastEmailSentAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
            })
        ]);
        
        const stats = {
            total: totalProfiles,
            withEmail: profilesWithEmail,
            withPhone: profilesWithPhone,
            scrapedToday: recentProfiles,
            emails: {
                totalSent: typeof totalEmailsSent === 'number' ? totalEmailsSent : 0,
                sentTodayProfiles: emailsSentToday
            },
            totalTags: totalTags,
            emailPercentage: totalProfiles > 0 ? Math.round((profilesWithEmail / totalProfiles) * 100) : 0,
            phonePercentage: totalProfiles > 0 ? Math.round((profilesWithPhone / totalProfiles) * 100) : 0,
            username: statsUsername,
            isAdmin: requestingUserIsAdmin,
            viewingAllUsers: requestingUserIsAdmin && !filterUsername
        };
        
        res.json(stats);
    } catch (error) {
        console.error('❌ GET /api/stats error:', error.message);
        res.status(500).json({
            error: 'Failed to fetch statistics',
            details: error.message
        });
    }
};

// Health check
const healthCheck = (req, res) => {
    const connectionState = mongoose.connection.readyState;
    const isDbConnected = connectionState === 1;
    const stateNames = ['disconnected', 'connected', 'connecting', 'disconnecting'];
    
    const healthData = {
        status: isDbConnected ? 'healthy' : 'unhealthy',
        mongodb: {
            connected: isDbConnected,
            state: stateNames[connectionState] || 'unknown',
            stateCode: connectionState
        },
        server: {
            uptime: process.uptime(),
            nodeVersion: process.version
        },
        timestamp: new Date().toISOString()
    };
    
    res.status(isDbConnected ? 200 : 503).json(healthData);
};

module.exports = {
    getStats,
    healthCheck
};
