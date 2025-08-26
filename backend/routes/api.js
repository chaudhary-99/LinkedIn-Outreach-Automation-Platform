const express = require('express');
const router = express.Router();

const { authenticateJWT } = require('../middleware/auth');

// Import controllers
const authController = require('../controllers/authController');
const tagController = require('../controllers/tagController');
const profileController = require('../controllers/profileController');
const statsController = require('../controllers/statsController');
const emailController = require('../controllers/emailController');

// Auth routes
router.post('/register', authController.register);
router.post('/login', authController.login);
router.get('/users', authenticateJWT, authController.getAllUsers);

// Tag routes
router.get('/tags', authenticateJWT, tagController.getTags);
router.post('/tags', authenticateJWT, tagController.createOrUpdateTag);
router.delete('/tags/:id', authenticateJWT, tagController.deleteTag);

// Profile routes
router.post('/profiles', authenticateJWT, profileController.createProfile);
router.get('/profiles', authenticateJWT, profileController.getProfiles);
router.get('/profiles/:id', authenticateJWT, profileController.getProfileById);
router.delete('/profiles/:id', profileController.deleteProfile);

// Stats routes
router.get('/stats', authenticateJWT, statsController.getStats);
router.get('/health', statsController.healthCheck);

// Personal email info routes
router.post('/me/email-info', authenticateJWT, authController.savePersonalEmailInfo);
router.get('/me/email-info', authenticateJWT, authController.getPersonalEmailInfo);

// New route for updating sender credentials only
router.put('/me/sender-credentials', authenticateJWT, authController.updateSenderCredentials);

// Email routes (secured) - unified bulk route handles single & bulk with optional scheduling
router.post('/send-bulk-email', authenticateJWT, emailController.sendBulkEmails);

module.exports = router;
