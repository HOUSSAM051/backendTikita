const mongoose = require('mongoose');

const connectDB = async (options = {}) => {
    const { exitOnFail = false } = options;
    try {
        const conn = await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/tikita', {
            // These options are no longer needed in Mongoose 6+, but keeping for safety in older versions if installed
            // useNewUrlParser: true,
            // useUnifiedTopology: true,
        });

        console.log(`MongoDB Connected: ${conn.connection.host}`);
        return conn;
    } catch (error) {
        console.error(`Error: ${error.message}`);
        if (exitOnFail) {
            process.exit(1);
        }
        throw error;
    }
};

module.exports = connectDB;
