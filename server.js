const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
// Allow larger JSON payloads (admin can send base64 images)
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

// Request logging middleware
app.use((req, res, next) => {
    console.log(`${req.method} ${req.url}`);
    next();
});

// Database Connection
const connectDB = require('./config/db');
const { ensureSeeded } = require('./scripts/ensureSeeded');

// Routes
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/events', require('./routes/eventRoutes'));
app.use('/api/tickets', require('./routes/ticketRoutes'));

// Simple health check for mobile clients (fast, no DB query)
app.get('/api/health', (req, res) => {
    res.json({ ok: true, ts: Date.now() });
});

app.get('/', (req, res) => {
    res.send('API TIKITA Running');
});

// Error handler for large payloads
app.use((err, req, res, next) => {
    if (err?.type === 'entity.too.large') {
        return res.status(413).json({ message: 'Payload too large. Réduisez la taille de l\'image.' });
    }
    return next(err);
});

const start = async () => {
    // Ensure DB is connected before the API starts accepting requests
    await connectDB({ exitOnFail: true });

    // Ensure base data exists (admin + events) unless disabled
    try {
        const seedResult = await ensureSeeded();
        console.log('ensureSeeded:', seedResult);
    } catch (e) {
        console.error('ensureSeeded failed:', e);
    }

    // Start Server
    // Bind explicitly to IPv4 to avoid IPv6-only listen issues on some Windows setups.
    app.listen(PORT, '0.0.0.0', () => {
        console.log(`Server running on port ${PORT}`);
    });
};

start();
