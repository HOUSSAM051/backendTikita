const dotenv = require('dotenv');
const mongoose = require('mongoose');

dotenv.config();

const connectDB = require('../config/db');
const Event = require('../models/Event');

const seedEvents = async () => {
    await connectDB();

    const events = [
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

    // Upsert pour pouvoir relancer le seed sans dupliquer
    let upserted = 0;
    let updated = 0;
    for (const ev of events) {
        const result = await Event.updateOne(
            { title: ev.title },
            { $set: ev },
            { upsert: true }
        );

        if (result.upsertedCount) upserted += result.upsertedCount;
        if (result.modifiedCount) updated += result.modifiedCount;
    }

    console.log(`Seed done. upserted=${upserted}, updated=${updated}, total=${events.length}`);
    await mongoose.connection.close();
};

seedEvents().catch(async (err) => {
    console.error('Seed failed:', err);
    try {
        await mongoose.connection.close();
    } catch {
        // ignore
    }
    process.exit(1);
});
