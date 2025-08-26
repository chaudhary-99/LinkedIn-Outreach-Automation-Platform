const mongoose = require('mongoose');

// User schema - FIXED: Removed duplicate index definition
const userSchema = new mongoose.Schema({
    username: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        lowercase: true,
        minlength: 3,
        maxlength: 30
    },
    password: {
        type: String,
        required: true,
        minlength: 6
    },
    // Personal info and email sending credentials
    fullName: { type: String, default: '' },
    senderEmail: { type: String, default: '' },
    senderPassword: { type: String, default: '' },
    senderDepartment: { type: String, default: '' },
    senderInstitution: { type: String, default: '' },
    linkedinProfile: { type: String, default: '' },
    githubProfile: { type: String, default: '' },
    facebookProfile: { type: String, default: '' },
    logoImage: { type: String, default: '' },
    createdAt: { type: Date, default: Date.now }
}, {
    timestamps: true
});

const User = mongoose.model('User', userSchema);

// Tag schema - NEW
const tagSchema = new mongoose.Schema({
    username: {
        type: String,
        required: true,
        trim: true,
        lowercase: true
    },
    name: {
        type: String,
        required: true,
        trim: true,
        maxlength: 50
    },
    color: {
        type: String,
        default: '#0A66C2',
        match: /^#[0-9A-F]{6}$/i
    },
    usageCount: {
        type: Number,
        default: 0
    },
    createdAt: { type: Date, default: Date.now }
}, {
    timestamps: true
});

tagSchema.index({ username: 1, name: 1 }, { unique: true });
tagSchema.index({ username: 1, usageCount: -1 });

const Tag = mongoose.model('Tag', tagSchema);

// Profile schema (updated to include tags)
const profileSchema = new mongoose.Schema({
    username: {
        type: String,
        required: true,
        trim: true,
        lowercase: true
    },
    name: { type: String, default: '' },
    bio: { type: String, default: '' },
    email: { type: String, default: '' },
    phone: { type: String, default: '' },
    location: { type: String, default: '' },
    connections: { type: String, default: '' },
    followers: { type: String, default: '' },
    profileUrl: { type: String, required: true },
    tags: [{
        name: { type: String, required: true },
        color: { type: String, default: '#0A66C2' }
    }],
    // Email stats/history maintained per profile (recipient-level)
    emailSentCount: { type: Number, default: 0 },
    lastEmailSentAt: { type: Date, default: null },
    emailHistory: [{
        sentAt: { type: Date, required: true },
        subject: { type: String, default: '' }
    }],
    scrapedAt: { type: Date, default: Date.now }
}, {
    timestamps: true
});

// Indexes for better performance
profileSchema.index({ username: 1 });
profileSchema.index({ email: 1 });
profileSchema.index({ name: 1 });
profileSchema.index({ username: 1, profileUrl: 1 });
profileSchema.index({ 'tags.name': 1 });
profileSchema.index({ lastEmailSentAt: -1 });

const Profile = mongoose.model('Profile', profileSchema);

// Scheduled Email schema - for reliable backend scheduling
const scheduledEmailSchema = new mongoose.Schema({
    username: {
        type: String,
        required: true,
        trim: true,
        lowercase: true
    },
    recipientName: { type: String, default: '' },
    recipientEmail: { type: String, required: true, trim: true },
    subject: { type: String, required: true },
    body: { type: String, required: true },
    scheduledAt: { type: Date, required: true },
    includeSignature: { type: Boolean, default: true },
    status: {
        type: String,
        enum: ['pending', 'processing', 'sent', 'failed', 'cancelled'],
        default: 'pending'
    },
    attempts: { type: Number, default: 0 },
    lastError: { type: String, default: '' },
    lastAttemptAt: { type: Date, default: null },
    createdAt: { type: Date, default: Date.now }
}, {
    timestamps: true
});

scheduledEmailSchema.index({ status: 1, scheduledAt: 1 });
scheduledEmailSchema.index({ username: 1, status: 1 });

const ScheduledEmail = mongoose.model('ScheduledEmail', scheduledEmailSchema);

module.exports = { User, Tag, Profile, ScheduledEmail };
