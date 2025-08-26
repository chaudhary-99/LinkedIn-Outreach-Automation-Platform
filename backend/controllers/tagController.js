const { Tag } = require('../models');

// Get user tags
const getTags = async (req, res) => {
    try {
        const requestingUser = req.userjwt.username;
        
        const tags = await Tag.find({ username: requestingUser })
            .sort({ usageCount: -1, createdAt: -1 })
            .limit(50);
        
        res.json(tags);
    } catch (error) {
        console.error('❌ GET /api/tags error:', error.message);
        res.status(500).json({
            error: 'Failed to fetch tags',
            details: error.message
        });
    }
};

// Create or update tag
const createOrUpdateTag = async (req, res) => {
    try {
        const requestingUser = req.userjwt.username;
        const { name, color = '#0A66C2' } = req.body;
        
        if (!name || name.trim().length === 0) {
            return res.status(400).json({
                error: 'Tag name is required',
                action: 'validation_failed'
            });
        }
        
        const tagName = name.trim();
        if (tagName.length > 50) {
            return res.status(400).json({
                error: 'Tag name must be 50 characters or less',
                action: 'validation_failed'
            });
        }
        
        // Check if tag already exists
        let tag = await Tag.findOne({ 
            username: requestingUser, 
            name: tagName 
        });
        
        if (tag) {
            // Update existing tag
            tag.color = color;
            tag.usageCount += 1;
            await tag.save();
            
            res.json({
                message: 'Tag updated successfully',
                tag: tag,
                action: 'updated'
            });
        } else {
            // Create new tag
            tag = new Tag({
                username: requestingUser,
                name: tagName,
                color: color,
                usageCount: 1
            });
            await tag.save();
            
            res.json({
                message: 'Tag created successfully',
                tag: tag,
                action: 'created'
            });
        }
    } catch (error) {
        console.error('❌ POST /api/tags error:', error.message);
        res.status(500).json({
            error: 'Failed to save tag',
            details: error.message
        });
    }
};

// Delete tag
const deleteTag = async (req, res) => {
    try {
        const requestingUser = req.userjwt.username;
        const tagId = req.params.id;
        
        const tag = await Tag.findOneAndDelete({
            _id: tagId,
            username: requestingUser
        });
        
        if (!tag) {
            return res.status(404).json({
                error: 'Tag not found',
                action: 'tag_not_found'
            });
        }
        
        res.json({
            message: 'Tag deleted successfully',
            tag: tag,
            action: 'deleted'
        });
    } catch (error) {
        console.error('❌ DELETE /api/tags/:id error:', error.message);
        res.status(500).json({
            error: 'Failed to delete tag',
            details: error.message
        });
    }
};

module.exports = {
    getTags,
    createOrUpdateTag,
    deleteTag
};
