const { Tag } = require('../models');

// Hardcoded password for deletion
const DELETE_PASSWORD = "papa123";

// Helper function to process tags
async function processTags(tags, username) {
    if (!tags || !Array.isArray(tags) || tags.length === 0) {
        return [];
    }
    
    const processedTags = [];
    
    for (const tagData of tags) {
        if (typeof tagData === 'string') {
            // Simple string tag
            const tagName = tagData.trim();
            if (tagName.length > 0 && tagName.length <= 50) {
                // Update or create tag in database
                await Tag.findOneAndUpdate(
                    { username: username, name: tagName },
                    { 
                        $inc: { usageCount: 1 },
                        $setOnInsert: { 
                            username: username, 
                            name: tagName,
                            color: '#0A66C2',
                            createdAt: new Date()
                        }
                    },
                    { upsert: true, new: true }
                );
                
                processedTags.push({
                    name: tagName,
                    color: '#0A66C2'
                });
            }
        } else if (typeof tagData === 'object' && tagData.name) {
            // Object with name and color
            const tagName = tagData.name.trim();
            const tagColor = tagData.color || '#0A66C2';
            
            if (tagName.length > 0 && tagName.length <= 50) {
                // Update or create tag in database
                await Tag.findOneAndUpdate(
                    { username: username, name: tagName },
                    { 
                        $inc: { usageCount: 1 },
                        $set: { color: tagColor },
                        $setOnInsert: { 
                            username: username, 
                            name: tagName,
                            createdAt: new Date()
                        }
                    },
                    { upsert: true, new: true }
                );
                
                processedTags.push({
                    name: tagName,
                    color: tagColor
                });
            }
        }
    }
    
    return processedTags;
}

// Duplicate checking function (updated for username-based profiles)
async function checkForDuplicates(profileData, username) {
    const { Profile } = require('../models');
    const queries = [];
    
    if (profileData.profileUrl && username) {
        queries.push({
            profileUrl: profileData.profileUrl,
            username: username
        });
    }
    
    if (profileData.email && username) {
        queries.push({
            email: profileData.email,
            username: username
        });
    }
    
    for (const query of queries) {
        try {
            const existing = await Profile.findOne(query);
            if (existing) {
                return existing;
            }
        } catch (error) {
            console.error('❌ Duplicate check error:', error.message);
        }
    }
    
    return null;
}

module.exports = { DELETE_PASSWORD, processTags, checkForDuplicates };
