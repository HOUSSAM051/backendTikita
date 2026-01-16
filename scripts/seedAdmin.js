const dotenv = require('dotenv');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

dotenv.config();

const connectDB = require('../config/db');
const User = require('../models/User');

const ADMIN_EMAIL = 'admin@gmail.com';
const ADMIN_PASSWORD = 'admin123';

const seedAdmin = async () => {
    await connectDB();

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(ADMIN_PASSWORD, salt);

    const result = await User.updateOne(
        { email: ADMIN_EMAIL },
        {
            $set: {
                name: 'Admin',
                email: ADMIN_EMAIL,
                password: hashedPassword,
                role: 'admin',
            },
        },
        { upsert: true }
    );

    const upserted = result.upsertedCount || 0;
    const updated = result.modifiedCount || 0;
    console.log(`Admin seed done. upserted=${upserted}, updated=${updated}, email=${ADMIN_EMAIL}`);

    await mongoose.connection.close();
};

seedAdmin().catch(async (err) => {
    console.error('Admin seed failed:', err);
    try {
        await mongoose.connection.close();
    } catch {
        // ignore
    }
    process.exit(1);
});
