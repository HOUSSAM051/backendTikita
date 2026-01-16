const dotenv = require('dotenv');
const mongoose = require('mongoose');

dotenv.config();

const connectDB = require('../config/db');
const { ensureSeeded } = require('./ensureSeeded');

const run = async () => {
    await connectDB({ exitOnFail: true });

    const result = await ensureSeeded();
    console.log('Seed result:', result);

    await mongoose.connection.close();
};

run().catch(async (err) => {
    console.error('SeedAll failed:', err);
    try {
        await mongoose.connection.close();
    } catch {
        // ignore
    }
    process.exit(1);
});
