const Event = require('../models/Event');

// @desc    Get events
// @route   GET /api/events
// @access  Public
const getEvents = async (req, res) => {
    // Support basic search
    const keyword = req.query.keyword ? {
        title: {
            $regex: req.query.keyword,
            $options: 'i'
        }
    } : {};

    const events = await Event.find({ ...keyword });
    res.status(200).json(events);
};


// @desc    Get single event
// @route   GET /api/events/:id
// @access  Public
const getEventById = async (req, res) => {
    const event = await Event.findById(req.params.id);
    if (event) {
        res.status(200).json(event);
    } else {
        res.status(404).json({ message: 'Event not found' });
    }
};

// @desc    Create event (Admin)
// @route   POST /api/events
// @access  Private/Admin
const createEvent = async (req, res) => {
    try {
        const { title, description, date, location, price, image, stock } = req.body;

        if (!title || !description || !date || !location || typeof price !== 'number') {
            return res.status(400).json({ message: 'Champs requis manquants (title, description, date, location, price).' });
        }

        const event = await Event.create({
            title,
            description,
            date: new Date(date),
            location,
            price,
            image,
            stock: typeof stock === 'number' ? stock : 0,
            organizer: req.user?._id,
        });

        return res.status(201).json(event);
    } catch (error) {
        console.error('createEvent error:', error);
        return res.status(500).json({ message: 'Erreur serveur lors de la création de l\'événement' });
    }
};

// @desc    Update event (Admin)
// @route   PUT /api/events/:id
// @access  Private/Admin
const updateEvent = async (req, res) => {
    try {
        const event = await Event.findById(req.params.id);
        if (!event) return res.status(404).json({ message: 'Événement non trouvé' });

        const updatable = ['title', 'description', 'date', 'location', 'price', 'image', 'stock'];
        for (const key of updatable) {
            if (Object.prototype.hasOwnProperty.call(req.body, key)) {
                if (key === 'date') {
                    event.date = new Date(req.body.date);
                } else {
                    event[key] = req.body[key];
                }
            }
        }

        const saved = await event.save();
        return res.json(saved);
    } catch (error) {
        console.error('updateEvent error:', error);
        return res.status(500).json({ message: 'Erreur serveur lors de la mise à jour' });
    }
};

// @desc    Delete event (Admin)
// @route   DELETE /api/events/:id
// @access  Private/Admin
const deleteEvent = async (req, res) => {
    try {
        const event = await Event.findById(req.params.id);
        if (!event) return res.status(404).json({ message: 'Événement non trouvé' });

        // Nettoyer les tickets liés pour éviter des références cassées
        try {
            const Ticket = require('../models/Ticket');
            await Ticket.deleteMany({ event: event._id });
        } catch (e) {
            // ignore cleanup errors
        }

        await event.deleteOne();
        return res.json({ message: 'Événement supprimé' });
    } catch (error) {
        console.error('deleteEvent error:', error);
        return res.status(500).json({ message: 'Erreur serveur lors de la suppression' });
    }
};

module.exports = {
    getEvents,
    getEventById,
    createEvent,
    updateEvent,
    deleteEvent
};
