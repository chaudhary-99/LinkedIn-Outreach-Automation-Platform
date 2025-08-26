const mongoose = require('mongoose');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://Abhishek:Abhishek@linkedin.ggeqsg4.mongodb.net/?retryWrites=true&w=majority&appName=Linkedin';

const connectDatabase = () => {
    mongoose.connect(MONGODB_URI).catch(error => {
        console.error('❌ MongoDB connection failed:', error.message);
    });

    const db = mongoose.connection;
    db.on('error', (error) => {
        console.error('❌ MongoDB error:', error.message);
    });
    db.once('open', () => {
        console.log('✅ MongoDB connected successfully');
    });
};

module.exports = { connectDatabase };
