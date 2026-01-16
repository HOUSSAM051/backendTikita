const bcrypt = require('bcryptjs');

const User = require('../models/User');
const Event = require('../models/Event');

const DEFAULT_ADMIN = {
    name: 'Admin',
    email: 'admin@gmail.com',
    password: 'admin123',
    role: 'admin',
};

const DEFAULT_EVENTS = [
    {
        title: 'Match PSG vs OM',
        description: 'Match de football - Ligue 1 (exemple).',
        date: new Date('2025-05-20T18:00:00.000Z'),
        location: 'Paris',
        price: 50,
        image: 'https://images.unsplash.com/photo-1543326727-4a23f545d987?q=80&w=1000',
        stock: 200,
    },
    {
        title: 'Concert Coldplay',
        description: 'Concert live (exemple).',
        date: new Date('2025-06-15T20:00:00.000Z'),
        location: 'Casablanca',
        price: 80,
        image: 'https://images.unsplash.com/photo-1470229722913-7ea995968f92?q=80&w=1000',
        stock: 300,
    },
    {
        title: 'Expo Art Moderne',
        description: 'Exposition d’art moderne (exemple).',
        date: new Date('2025-07-01T10:00:00.000Z'),
        location: 'Rabat',
        price: 15,
        image: 'https://images.unsplash.com/photo-1577720580479-7d839d829c73?q=80&w=1000',
        stock: 500,
    },
    {
        title: 'Raja vs Wydad',
        description: 'Le derby de Casablanca, ambiance garantie !',
        date: new Date('2025-11-15T19:00:00.000Z'),
        location: 'Casablanca',
        price: 60,
        image: 'https://images.unsplash.com/photo-1517649763962-0c623066013b?q=80&w=1000',
        stock: 5,
    },
    {
        title: 'FC Barcelone vs Real Madrid',
        description: 'El Clásico (version alternative) – billets très limités.',
        date: new Date('2025-12-07T20:00:00.000Z'),
        location: 'Barcelone',
        price: 130,
        image: 'https://images.unsplash.com/photo-1521412644187-c49fa049e84d?q=80&w=1000',
        stock: 5,
    },
    {
        title: 'Festival Mawazine',
        description: 'Festival de musique à Rabat (exemple).',
        date: new Date('2025-06-25T18:00:00.000Z'),
        location: 'Rabat',
        price: 40,
        image: 'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?q=80&w=1000',
        stock: 50,
    },
];

const toBool = (value, defaultValue = false) => {
    if (value === undefined || value === null) return defaultValue;
    const normalized = String(value).trim().toLowerCase();
    if (['1', 'true', 'yes', 'y', 'on'].includes(normalized)) return true;
    if (['0', 'false', 'no', 'n', 'off'].includes(normalized)) return false;
    return defaultValue;
};

/**
 * Ensures base data exists in MongoDB (idempotent).
 * - Creates an admin if no admin exists (does not overwrite existing by default)
 * - Inserts default events if there are zero events
 *
 * Env vars:
 * - SEED_ON_START (default true): set to "false" to disable
 * - FORCE_SEED_ADMIN (default false): overwrites admin@gmail.com password/name/role
 */
const ensureSeeded = async () => {
    const seedOnStart = toBool(process.env.SEED_ON_START, true);
    if (!seedOnStart) {
        return { seeded: false, reason: 'SEED_ON_START disabled' };
    }

    const summary = {
        admin: { created: false, updated: false, skipped: false },
        events: { inserted: 0, skipped: false },
    };

    // Admin
    const adminCount = await User.countDocuments({ role: 'admin' });
    const forceAdmin = toBool(process.env.FORCE_SEED_ADMIN, false);

    if (adminCount === 0) {
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(DEFAULT_ADMIN.password, salt);

        await User.create({
            name: DEFAULT_ADMIN.name,
            email: DEFAULT_ADMIN.email,
            password: hashedPassword,
            role: 'admin',
        });

        summary.admin.created = true;
    } else if (forceAdmin) {
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(DEFAULT_ADMIN.password, salt);

        const result = await User.updateOne(
            { email: DEFAULT_ADMIN.email },
            {
                $set: {
                    name: DEFAULT_ADMIN.name,
                    email: DEFAULT_ADMIN.email,
                    password: hashedPassword,
                    role: 'admin',
                },
            },
            { upsert: true }
        );

        summary.admin.updated = !!(result.modifiedCount || result.upsertedCount);
        if (!summary.admin.updated) summary.admin.skipped = true;
    } else {
        summary.admin.skipped = true;
    }

    // Events
    const eventCount = await Event.countDocuments({});
    if (eventCount === 0) {
        const inserted = await Event.insertMany(DEFAULT_EVENTS);
        summary.events.inserted = inserted.length;
    } else {
        summary.events.skipped = true;
    }

    return { seeded: true, summary };
};

module.exports = { ensureSeeded };
