const express = require('express');
const router = express.Router();
const { bookTicket, getMyTickets, deleteTicket } = require('../controllers/ticketController');
const { protect } = require('../middleware/authMiddleware');


router.post('/', protect, bookTicket);
router.get('/my-tickets', protect, getMyTickets);
router.delete('/:id', protect, deleteTicket);

module.exports = router;
