const express = require('express');
const bcrypt = require('bcrypt');
const db = require('../db');

const router = express.Router();

// Student Registration
router.post('/register', async (req, res) => {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
        return res.status(400).json({
            message: 'Please fill in all fields.'
        });
    }

    try {
        const [existingUsers] = await db.promise().query(
            'SELECT id FROM users WHERE email = ?',
            [email]
        );

        if (existingUsers.length > 0) {
            return res.status(409).json({
                message: 'This email is already registered.'
            });
        }

        const passwordHash = await bcrypt.hash(password, 12);

        await db.promise().query(
            `INSERT INTO users (name, email, password_hash, role, status)
             VALUES (?, ?, ?, 'Student', 'Active')`,
            [name, email, passwordHash]
        );

        res.status(201).json({
            message: 'Registration successful! You can now log in.'
        });

    } catch (error) {
        console.error('Registration error:', error);

        res.status(500).json({
            message: 'Registration failed. Please try again.'
        });
    }
});

// Student Login
router.post('/login', async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({
            message: 'Please enter your email and password.'
        });
    }

    try {
        const [users] = await db.promise().query(
            'SELECT id, name, email, password_hash, role, status FROM users WHERE email = ?',
            [email]
        );

        if (users.length === 0) {
            return res.status(401).json({
                message: 'Invalid email or password.'
            });
        }

        const user = users[0];

        if (user.status !== 'Active') {
            return res.status(403).json({
                message: 'Your account is not active.'
            });
        }

        const passwordMatch = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!passwordMatch) {
            return res.status(401).json({
                message: 'Invalid email or password.'
            });
        }

        req.session.user = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role
};

res.status(200).json({
    message: 'Login successful! Welcome to GUZO.',
    user: req.session.user
});

    } catch (error) {
        console.error('Login error:', error);

        res.status(500).json({
            message: 'Login failed. Please try again.'
        });
    }
});
// Student Logout
router.post('/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            return res.status(500).json({
                message: 'Logout failed. Please try again.'
            });
        }

        res.clearCookie('connect.sid');

        res.status(200).json({
            message: 'Logged out successfully.'
        });
    });
});
// Get logged-in student information
router.get('/me', (req, res) => {
    if (!req.session.user) {
        return res.status(401).json({
            message: 'Please log in first.'
        });
    }

    res.status(200).json({
        user: req.session.user
    });
});
module.exports = router;