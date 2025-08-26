const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User } = require('../models');
const { isAdmin } = require('../middleware/auth');

// User registration
const register = async (req, res) => {
    try {
        const { username, password } = req.body;
        
        if (!username || !password) {
            return res.status(400).json({
                error: 'Username and password are required',
                action: 'validation_failed'
            });
        }
        
        if (username.length < 3 || username.length > 30) {
            return res.status(400).json({
                error: 'Username must be between 3-30 characters',
                action: 'validation_failed'
            });
        }
        
        if (password.length < 6) {
            return res.status(400).json({
                error: 'Password must be at least 6 characters',
                action: 'validation_failed'
            });
        }
        
        const existingUser = await User.findOne({ username: username.toLowerCase().trim() });
        if (existingUser) {
            return res.status(409).json({
                error: 'Username already exists',
                action: 'user_exists'
            });
        }
        
        const saltRounds = 10;
        const hashedPassword = await bcrypt.hash(password, saltRounds);
        
        const user = new User({
            username: username.toLowerCase().trim(),
            password: hashedPassword
        });
        
        await user.save();
        console.log(`✅ New user registered: ${user.username}`);
        
        res.json({
            message: 'User registered successfully',
            username: user.username,
            action: 'registered'
        });
    } catch (error) {
        console.error('❌ POST /api/register error:', error.message);
        res.status(500).json({
            error: 'Failed to register user',
            details: error.message
        });
    }
};

// User login
const login = async (req, res) => {
    try {
        const { username, password } = req.body;
        
        if (!username || !password) {
            return res.status(400).json({
                error: 'Username and password are required',
                action: 'validation_failed'
            });
        }
        
        const user = await User.findOne({ username: username.toLowerCase().trim() });
        if (!user) {
            return res.status(401).json({
                error: 'Invalid username or password',
                action: 'invalid_credentials'
            });
        }
        
        const isValidPassword = await bcrypt.compare(password, user.password);
        if (!isValidPassword) {
            return res.status(401).json({
                error: 'Invalid username or password',
                action: 'invalid_credentials'
            });
        }
        
        console.log(`✅ User logged in: ${user.username}`);
        
        const token = jwt.sign(
            { username: user.username, isAdmin: isAdmin(user.username) },
            process.env.JWT_SECRET || 'my-secret-key',
            { expiresIn: '30d' }
        );
        
        res.json({
            message: 'Login successful',
            token,
            username: user.username,
            isAdmin: isAdmin(user.username),
            action: 'logged_in'
        });
    } catch (error) {
        console.error('❌ POST /api/login error:', error.message);
        res.status(500).json({
            error: 'Failed to login',
            details: error.message
        });
    }
};

// Get all users (admin only)
const getAllUsers = async (req, res) => {
    try {
        const requestingUser = req.userjwt.username;
        const requestingUserIsAdmin = req.userjwt.isAdmin;
        
        if (!requestingUser || !requestingUserIsAdmin) {
            return res.status(403).json({
                error: 'Access denied - Admin privileges required',
                action: 'access_denied'
            });
        }
        
        const users = await User.find({}, { password: 0 }).sort({ createdAt: -1 });
        res.json(users);
    } catch (error) {
        console.error('❌ GET /api/users error:', error.message);
        res.status(500).json({
            error: 'Failed to fetch users',
            details: error.message
        });
    }
};

module.exports = {
    register,
    login,
    getAllUsers,
    // Save or update personal email info for the authenticated user
    async savePersonalEmailInfo(req, res) {
        try {
            const username = req.userjwt?.username;
            if (!username) {
                return res.status(401).json({ error: 'Unauthorized' });
            }

            const {
                fullName = '',
                senderEmail = '',
                senderPassword = '',
                senderDepartment = '',
                senderInstitution = '',
                linkedinProfile = '',
                githubProfile = '',
                facebookProfile = '',
                logoImage = ''
            } = req.body || {};

            // Upsert fields on the user document
            const update = {
                ...(fullName !== undefined && { fullName }),
                ...(senderEmail !== undefined && { senderEmail }),
                ...(senderPassword !== undefined && { senderPassword }),
                ...(senderDepartment !== undefined && { senderDepartment }),
                ...(senderInstitution !== undefined && { senderInstitution }),
                ...(linkedinProfile !== undefined && { linkedinProfile }),
                ...(githubProfile !== undefined && { githubProfile }),
                ...(facebookProfile !== undefined && { facebookProfile }),
                ...(logoImage !== undefined && { logoImage })
            };

            const user = await User.findOneAndUpdate(
                { username },
                { $set: update },
                { new: true }
            );

            if (!user) {
                return res.status(404).json({ error: 'User not found' });
            }

            res.json({
                message: 'Personal email info saved',
                user: {
                    username: user.username,
                    fullName: user.fullName,
                    senderEmail: user.senderEmail,
                    senderDepartment: user.senderDepartment,
                    senderInstitution: user.senderInstitution,
                    linkedinProfile: user.linkedinProfile,
                    githubProfile: user.githubProfile,
                    facebookProfile: user.facebookProfile,
                    logoImage: user.logoImage
                }
            });
        } catch (error) {
            console.error('❌ savePersonalEmailInfo error:', error.message);
            res.status(500).json({ error: 'Failed to save personal email info', details: error.message });
        }
    },
    // Get personal email info for the authenticated user
    async getPersonalEmailInfo(req, res) {
        try {
            const username = req.userjwt?.username;
            if (!username) {
                return res.status(401).json({ error: 'Unauthorized' });
            }
            const user = await User.findOne({ username }, {
                username: 1,
                fullName: 1,
                senderEmail: 1,
                senderDepartment: 1,
                senderInstitution: 1,
                linkedinProfile: 1,
                githubProfile: 1,
                facebookProfile: 1,
                logoImage: 1
            });
            if (!user) {
                return res.status(404).json({ error: 'User not found' });
            }
            res.json(user);
        } catch (error) {
            console.error('❌ getPersonalEmailInfo error:', error.message);
            res.status(500).json({ error: 'Failed to fetch personal email info', details: error.message });
        }
    },
    // Update sender credentials (email and password only)
    async updateSenderCredentials(req, res) {
        try {
            const username = req.userjwt?.username;
            if (!username) {
                return res.status(401).json({ error: 'Unauthorized' });
            }

            const { senderEmail, senderPassword } = req.body || {};

            // Validate required fields
            if (!senderEmail || !senderPassword) {
                return res.status(400).json({ 
                    error: 'Both sender email and password are required' 
                });
            }

            // Validate email format
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(senderEmail)) {
                return res.status(400).json({ 
                    error: 'Invalid email format' 
                });
            }

            // Validate password length
            if (senderPassword.length < 6) {
                return res.status(400).json({ 
                    error: 'Password must be at least 6 characters long' 
                });
            }

            // Update only sender credentials
            const user = await User.findOneAndUpdate(
                { username },
                { 
                    $set: { 
                        senderEmail: senderEmail.trim(),
                        senderPassword: senderPassword
                    } 
                },
                { new: true }
            );

            if (!user) {
                return res.status(404).json({ error: 'User not found' });
            }

            res.json({
                message: 'Sender credentials updated successfully',
                user: {
                    username: user.username,
                    senderEmail: user.senderEmail
                }
            });
        } catch (error) {
            console.error('❌ updateSenderCredentials error:', error.message);
            res.status(500).json({ 
                error: 'Failed to update sender credentials', 
                details: error.message 
            });
        }
    }
};
