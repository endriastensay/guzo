const express = require('express');
const path = require('path');
const session = require('express-session');
const app = express();
const authRoutes = require('./routes/auth');
const activitiesRoutes = require('./routes/activities');
const verificationsRoutes = require('./routes/verifications');
const sharingRoutes = require('./routes/sharing');
const adminRoutes = require('./routes/admin');
const db = require('./db');

const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());

// Session configuration
app.use(session({
    secret: process.env.SESSION_SECRET || 'guzo-development-secret',
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        secure: false,
        sameSite: 'lax',
        maxAge: 24 * 60 * 60 * 1000
    }
}));

// Authentication routes
app.use('/api/auth', authRoutes);
app.use('/api/activities', activitiesRoutes);
app.use('/api/verifications', verificationsRoutes);
app.use('/api/sharing', sharingRoutes);
app.use('/api/admin', adminRoutes);
// Protect the student dashboard
app.get('/dashboard.html', (req, res) => {
    if (!req.session.user) {
        return res.redirect('/');
    }

    if (req.session.user.role !== 'Student') {
        return res.status(403).send('Access denied.');
    }

    res.sendFile(path.join(__dirname, '../frontend/dashboard.html'));
});
// Protect the verifier dashboard
app.get('/verifier-dashboard.html', (req, res) => {
    if (!req.session.user) {
        return res.redirect('/');
    }

    if (req.session.user.role !== 'Verifier') {
        return res.status(403).send('Access denied.');
    }

    res.sendFile(path.join(__dirname, '../frontend/verifier-dashboard.html'));
});
// Protect student profile page
app.get('/profile.html', (req, res) => {
    if (!req.session.user) {
        return res.redirect('/');
    }

    if (req.session.user.role !== 'Student') {
        return res.status(403).send('Access denied.');
    }

    res.sendFile(path.join(__dirname, '../frontend/profile.html'));
});

// Protect student timeline page
app.get('/timeline.html', (req, res) => {
    if (!req.session.user) {
        return res.redirect('/');
    }

    if (req.session.user.role !== 'Student') {
        return res.status(403).send('Access denied.');
    }

    res.sendFile(path.join(__dirname, '../frontend/timeline.html'));
});

// Protect student skill map page
app.get('/skill-map.html', (req, res) => {
    if (!req.session.user) {
        return res.redirect('/');
    }

    if (req.session.user.role !== 'Student') {
        return res.status(403).send('Access denied.');
    }

    res.sendFile(path.join(__dirname, '../frontend/skill-map.html'));
});
// Protect the administrator dashboard
app.get('/admin-dashboard.html', (req, res) => {
    if (!req.session.user) {
        return res.redirect('/');
    }

    if (req.session.user.role !== 'Administrator') {
        return res.status(403).send('Access denied.');
    }

    res.sendFile(path.join(__dirname, '../frontend/admin-dashboard.html'));
});
// Serve frontend files
app.use(express.static(path.join(__dirname, '../frontend')));

// Home route
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// Test database connection
app.get('/test-db', (req, res) => {
    db.query('SELECT 1', (err, result) => {
        if (err) {
            return res.status(500).send('Database connection failed!');
        }

        res.send('GUZO database is working successfully!');
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`GUZO server is running on http://localhost:${PORT}`);
});