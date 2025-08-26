const { User, Profile } = require('../models');
const { processTags, checkForDuplicates, DELETE_PASSWORD } = require('../utils/helpers');

// Create profile
const createProfile = async (req, res) => {
    try {
        const { username, tags, ...profileData } = req.body;
        console.log(`🔍 Received profile data for user: ${username}`);
        
        if (!username) {
            return res.status(400).json({
                error: 'Username is required',
                action: 'validation_failed'
            });
        }
        
        const user = await User.findOne({ username: username.toLowerCase().trim() });
        if (!user) {
            return res.status(401).json({
                error: 'Invalid username - user not found',
                action: 'user_not_found'
            });
        }
        
        if (!profileData.profileUrl) {
            return res.status(400).json({
                error: 'ProfileUrl is required',
                action: 'validation_failed'
            });
        }
        
        // Process tags
        const processedTags = await processTags(tags, username);
        
        const existingProfile = await checkForDuplicates(profileData, username);
        
        if (existingProfile) {
            const fieldsToUpdate = [];
            if (profileData.email && !existingProfile.email) fieldsToUpdate.push('email');
            if (profileData.phone && !existingProfile.phone) fieldsToUpdate.push('phone');
            if (profileData.bio && !existingProfile.bio) fieldsToUpdate.push('bio');
            if (profileData.location && !existingProfile.location) fieldsToUpdate.push('location');
            if (profileData.connections && !existingProfile.connections) fieldsToUpdate.push('connections');
            if (profileData.followers && !existingProfile.followers) fieldsToUpdate.push('followers');
            if (profileData.name && !existingProfile.name) fieldsToUpdate.push('name');
            
            if (fieldsToUpdate.length > 0 || processedTags.length > 0) {
                fieldsToUpdate.forEach(field => {
                    existingProfile[field] = profileData[field];
                });
                
                // Merge tags (avoid duplicates)
                if (processedTags.length > 0) {
                    const existingTagNames = existingProfile.tags.map(t => t.name);
                    const newTags = processedTags.filter(t => !existingTagNames.includes(t.name));
                    existingProfile.tags.push(...newTags);
                    fieldsToUpdate.push('tags');
                }
                
                existingProfile.scrapedAt = new Date();
                await existingProfile.save();
                
                console.log(`✅ Profile updated: ${existingProfile._id} for user: ${username}`);
                res.json({
                    message: 'Profile updated with new data',
                    profile: existingProfile,
                    action: 'updated',
                    updatedFields: fieldsToUpdate
                });
            } else {
                res.json({
                    message: 'Profile already exists with complete data',
                    profile: existingProfile,
                    action: 'duplicate_rejected'
                });
            }
        } else {
            if (!profileData.name && !profileData.email) {
                return res.status(400).json({
                    error: 'Either name or email is required',
                    action: 'insufficient_data'
                });
            }
            
            const profile = new Profile({
                ...profileData,
                username: username.toLowerCase().trim(),
                tags: processedTags
            });
            
            await profile.save();
            console.log(`✅ New profile created: ${profile._id} for user: ${username}`);
            
            res.json({
                message: 'Profile saved successfully',
                profile: profile,
                action: 'created'
            });
        }
    } catch (error) {
        console.error('❌ POST /api/profiles error:', error.message);
        res.status(500).json({
            error: 'Failed to save profile',
            details: error.message
        });
    }
};

// Get profiles
const getProfiles = async (req, res) => {
    try {
        const { username: filterUsername } = req.query;
        const requestingUser = req.userjwt.username;
        const requestingUserIsAdmin = req.userjwt.isAdmin;
        
        console.log(`🔍 Requesting user from JWT: ${requestingUser} (Admin: ${requestingUserIsAdmin})`);
        console.log(`🔍 Filter username from query: ${filterUsername || 'none'}`);
        
        if (!requestingUser) {
            return res.status(400).json({
                error: 'Invalid JWT token - username missing',
                action: 'validation_failed'
            });
        }
        
        let query = {};
        
        if (requestingUserIsAdmin) {
            if (filterUsername) {
                query.username = filterUsername.toLowerCase().trim();
                console.log(`🔧 Admin filtering by username: ${filterUsername}`);
            } else {
                console.log('🔧 Admin viewing all profiles');
            }
        } else {
            if (filterUsername) {
                if (filterUsername.toLowerCase().trim() !== requestingUser.toLowerCase()) {
                    return res.status(403).json({
                        error: 'Access denied - you can only view your own profiles',
                        action: 'access_denied'
                    });
                }
            }
            query.username = requestingUser.toLowerCase().trim();
            console.log(`🔧 Non-admin user accessing own profiles: ${requestingUser}`);
        }
        
        const profiles = await Profile.find(query).sort({ scrapedAt: -1 });
        console.log(`✅ Found ${profiles.length} profiles for query:`, query);
        
        res.json(profiles);
    } catch (error) {
        console.error('❌ GET /api/profiles error:', error.message);
        res.status(500).json({
            error: 'Failed to fetch profiles',
            details: error.message
        });
    }
};

// Get specific profile
const getProfileById = async (req, res) => {
    try {
        const profile = await Profile.findById(req.params.id);
        
        if (!profile) {
            return res.status(404).json({
                error: 'Profile not found',
                profileId: req.params.id
            });
        }
        
        console.log(`✅ Fetched profile: ${profile._id} - ${profile.name || 'No name'}`);
        
        if (req.userjwt.username !== profile.username && !req.userjwt.isAdmin) {
            return res.status(403).json({
                error: 'Access denied: Not your profile',
                action: 'access_denied'
            });
        }
        
        res.json(profile);
    } catch (error) {
        console.error('❌ GET /api/profiles/:id error:', error.message);
        res.status(500).json({
            error: 'Failed to fetch profile',
            details: error.message,
            profileId: req.params.id
        });
    }
};

// Delete profile
const deleteProfile = async (req, res) => {
    try {
        const { password } = req.body;
        
        if (!password) {
            return res.status(400).json({
                error: 'Password is required to delete profile',
                action: 'password_missing'
            });
        }
        
        if (password !== DELETE_PASSWORD) {
            return res.status(401).json({
                error: 'Unauthorized: Invalid password',
                action: 'invalid_password'
            });
        }
        
        const deletedProfile = await Profile.findByIdAndDelete(req.params.id);
        
        if (!deletedProfile) {
            return res.status(404).json({
                error: 'Profile not found',
                profileId: req.params.id,
                action: 'profile_not_found'
            });
        }
        
        console.log(`✅ Profile deleted: ${deletedProfile._id} - ${deletedProfile.name || 'No name'}`);
        
        res.json({
            message: 'Profile deleted successfully',
            profile: deletedProfile,
            action: 'deleted'
        });
    } catch (error) {
        console.error('❌ DELETE /api/profiles/:id error:', error.message);
        res.status(500).json({
            error: 'Failed to delete profile',
            details: error.message,
            profileId: req.params.id,
            action: 'deletion_failed'
        });
    }
};

module.exports = {
    createProfile,
    getProfiles,
    getProfileById,
    deleteProfile
};
