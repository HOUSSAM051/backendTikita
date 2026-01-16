const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Ticket = require('../models/Ticket');

// @desc    List users (Admin)
// @route   GET /api/users
// @access  Private/Admin
const getUsers = async (req, res) => {
    try {
        const keyword = req.query.keyword
            ? {
                  $or: [
                      { name: { $regex: req.query.keyword, $options: 'i' } },
                      { email: { $regex: req.query.keyword, $options: 'i' } },
                  ],
              }
            : {};

        const users = await User.find({ ...keyword })
            .select('-password')
            .sort({ createdAt: -1 });

        const userIds = users.map((u) => u._id);
        const counts = await Ticket.aggregate([
            { $match: { user: { $in: userIds } } },
            { $group: { _id: '$user', count: { $sum: 1 } } },
        ]);
        const countMap = new Map(counts.map((c) => [String(c._id), c.count]));

        const withCounts = users.map((u) => {
            const obj = u.toObject();
            obj.ticketCount = countMap.get(String(u._id)) || 0;
            return obj;
        });

        return res.json(withCounts);
    } catch (error) {
        console.error('getUsers error:', error);
        return res.status(500).json({ message: 'Erreur serveur lors de la récupération des utilisateurs' });
    }
};

// @desc    Get user by id (Admin)
// @route   GET /api/users/:id
// @access  Private/Admin
const getUserById = async (req, res) => {
    try {
        const user = await User.findById(req.params.id).select('-password');
        if (!user) return res.status(404).json({ message: 'Utilisateur non trouvé' });

        const ticketCount = await Ticket.countDocuments({ user: user._id });
        const obj = user.toObject();
        obj.ticketCount = ticketCount;
        return res.json(obj);
    } catch (error) {
        console.error('getUserById error:', error);
        return res.status(500).json({ message: 'Erreur serveur' });
    }
};

// @desc    Update user (Admin)
// @route   PUT /api/users/:id
// @access  Private/Admin
const updateUser = async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ message: 'Utilisateur non trouvé' });

        const { name, email, role } = req.body || {};

        if (typeof name === 'string') user.name = name;
        if (typeof email === 'string') user.email = email;
        if (typeof role === 'string') {
            if (!['user', 'admin'].includes(role)) {
                return res.status(400).json({ message: 'Rôle invalide' });
            }
            user.role = role;
        }

        await user.save();
        const safe = await User.findById(user._id).select('-password');
        return res.json(safe);
    } catch (error) {
        console.error('updateUser error:', error);
        // duplicate email
        if (error?.code === 11000) {
            return res.status(400).json({ message: 'Email déjà utilisé' });
        }
        return res.status(500).json({ message: 'Erreur serveur lors de la mise à jour' });
    }
};

// @desc    Delete user (Admin)
// @route   DELETE /api/users/:id
// @access  Private/Admin
const deleteUser = async (req, res) => {
    try {
        if (String(req.user?._id) === String(req.params.id)) {
            return res.status(400).json({ message: 'Impossible de supprimer votre propre compte admin' });
        }

        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ message: 'Utilisateur non trouvé' });

        const ticketCount = await Ticket.countDocuments({ user: user._id });
        if (ticketCount > 0) {
            return res.status(400).json({ message: `Impossible de supprimer: cet utilisateur a ${ticketCount} ticket(s).` });
        }

        if (user.role === 'admin') {
            const adminCount = await User.countDocuments({ role: 'admin' });
            if (adminCount <= 1) {
                return res.status(400).json({ message: 'Impossible de supprimer le dernier admin' });
            }
        }

        await user.deleteOne();
        return res.json({ message: 'Utilisateur supprimé' });
    } catch (error) {
        console.error('deleteUser error:', error);
        return res.status(500).json({ message: 'Erreur serveur lors de la suppression' });
    }
};

// @desc    Register new user
// @route   POST /api/users
// @access  Public
const registerUser = async (req, res) => {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
        return res.status(400).json({ message: 'Please add all fields' });
    }

    // Check if user exists
    const userExists = await User.findOne({ email });
    if (userExists) {
        return res.status(400).json({ message: 'User already exists' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user
    const user = await User.create({
        name,
        email,
        password: hashedPassword,
        role: 'user'
    });

    if (user) {
        res.status(201).json({
            _id: user.id,
            name: user.name,
            email: user.email,
            role: user.role || 'user',
            token: generateToken(user._id)
        });
    } else {
        res.status(400).json({ message: 'Invalid user data' });
    }
};

// @desc    Authenticate a user
// @route   POST /api/users/login
// @access  Public
const loginUser = async (req, res) => {
    const { email, password } = req.body;

    // Check for user email
    const user = await User.findOne({ email });

    if (user && (await bcrypt.compare(password, user.password))) {
        res.json({
            _id: user.id,
            name: user.name,
            email: user.email,
            role: user.role || 'user',
            token: generateToken(user._id)
        });
    } else {
        res.status(400).json({ message: 'Invalid credentials' });
    }
};

// @desc    Get user data
// @route   GET /api/users/me
// @access  Private
const getMe = async (req, res) => {
    // req.user set by middleware
    res.status(200).json(req.user);
};

// Generate JWT
const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET || 'secret_123', {
        expiresIn: '30d',
    });
};

module.exports = {
    registerUser,
    loginUser,
    getMe,
    getUsers,
    getUserById,
    updateUser,
    deleteUser,
};
