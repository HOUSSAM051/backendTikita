const Ticket = require('../models/Ticket');
const Event = require('../models/Event');

// @desc    Book one or more tickets
// @route   POST /api/tickets
// @access  Private
const bookTicket = async (req, res) => {
    const { eventId, quantity } = req.body;
    const qty = Math.max(1, parseInt(quantity, 10) || 1);

    try {
        const event = await Event.findById(eventId);

        if (!event) {
            return res.status(404).json({ message: 'Événement non trouvé' });
        }

        if (event.stock < qty) {
            return res.status(400).json({ message: `Il ne reste que ${event.stock} ticket(s) disponible(s) pour cet événement.` });
        }

        // Décrémenter le stock de l'événement
        event.stock -= qty;
        await event.save();

        // Créer plusieurs tickets avec un timestamp unique pour cette réservation
        const tickets = [];
        const baseTimestamp = Date.now();
        for (let i = 0; i < qty; i++) {
            const qrCode = `TIKITA-${req.user._id}-${eventId}-${baseTimestamp}-${i}`;
            const ticket = await Ticket.create({
                user: req.user._id,
                event: eventId,
                qrCode
            });
            tickets.push(ticket);
        }

        if (tickets.length !== qty) {
            return res.status(500).json({ message: 'Réservation incomplète. Veuillez réessayer.' });
        }

        res.status(201).json({ tickets, remainingStock: event.stock });
    } catch (error) {
        res.status(500).json({ message: 'Erreur serveur lors de la réservation' });
    }
};

// @desc    Get user tickets
// @route   GET /api/tickets/my-tickets
// @access  Private
const getMyTickets = async (req, res) => {
    try {
        const tickets = await Ticket.find({ user: req.user._id }).populate('event');
        res.json(tickets);
    } catch (error) {
        res.status(500).json({ message: 'Erreur serveur lors de la récupération des tickets' });
    }
};

// @desc    Delete a ticket
// @route   DELETE /api/tickets/:id
// @access  Private
const deleteTicket = async (req, res) => {
    try {
        const ticket = await Ticket.findOne({ _id: req.params.id, user: req.user._id });
        console.log('DELETE /api/tickets/:id called');
        console.log('TicketId reçu:', req.params.id);
        console.log('Utilisateur authentifié:', req.user);
        if (!ticket) {
            return res.status(404).json({ message: 'Ticket non trouvé ou accès refusé' });
        }

        // Restore stock if the event still exists
        try {
            const event = await Event.findById(ticket.event);
            if (event) {
                const currentStock = typeof event.stock === 'number' ? event.stock : 0;
                event.stock = currentStock + 1;
                await event.save();
            }
        } catch (e) {
            console.error('Erreur restauration stock:', e);
        }

        await ticket.deleteOne();
        res.json({ message: 'Ticket annulé avec succès' });
    } catch (error) {
        console.error('Erreur deleteTicket:', error);
        res.status(500).json({ message: 'Erreur serveur lors de l\'annulation du ticket' });
    }
};

module.exports = {
    bookTicket,
    getMyTickets,
    deleteTicket
};
