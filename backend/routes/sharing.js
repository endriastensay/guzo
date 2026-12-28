const express = require('express');
const crypto = require('crypto');
const db = require('../db');

const router = express.Router();

// Generate a shareable profile link
router.post('/create', async (req, res) => {
    if (!req.session.user) {
        return res.status(401).json({
            message: 'Please log in first.'
        });
    }

    if (req.session.user.role !== 'Student') {
        return res.status(403).json({
            message: 'Only students can share profiles.'
        });
    }

    try {
        const studentId = req.session.user.id;

        // Generate a secure unique token
        const token = crypto.randomBytes(32).toString('hex');

        await db.promise().query(
            `INSERT INTO share_links (student_id, token, active)
             VALUES (?, ?, 1)`,
            [studentId, token]
        );

        const shareUrl = `http://localhost:3000/shared-profile.html?token=${token}`;

        res.status(201).json({
            message: 'Profile sharing link created successfully!',
            shareUrl: shareUrl
        });

    } catch (error) {
        console.error('Profile sharing error:', error);

        res.status(500).json({
            message: 'Could not create profile sharing link.'
        });
    }
});
// View a shared student profile
router.get('/profile/:token', async (req, res) => {
    const { token } = req.params;

    try {
        // Check whether the sharing link is active
        const [links] = await db.promise().query(
            `SELECT student_id
             FROM share_links
             WHERE token = ? AND active = 1`,
            [token]
        );

        if (links.length === 0) {
            return res.status(404).json({
                message: 'This sharing link is invalid or has been revoked.'
            });
        }

        const studentId = links[0].student_id;

        // Get the student's name
        const [students] = await db.promise().query(
            `SELECT name
             FROM users
             WHERE id = ? AND role = 'Student' AND status = 'Active'`,
            [studentId]
        );

        if (students.length === 0) {
            return res.status(404).json({
                message: 'Student profile not found.'
            });
        }

        // Get only approved activities
        const [activities] = await db.promise().query(
            `SELECT
                a.title,
                a.description,
                a.activity_date,
                sc.name AS category
             FROM activities a
             JOIN skill_categories sc
                ON a.category_id = sc.id
             WHERE a.student_id = ?
               AND a.status = 'Approved'
             ORDER BY a.activity_date DESC`,
            [studentId]
        );

        res.status(200).json({
            student: students[0],
            activities: activities
        });

    } catch (error) {
        console.error('Shared profile error:', error);

        res.status(500).json({
            message: 'Could not load shared profile.'
        });
    }
});
// Revoke all active profile sharing links
router.post('/revoke', async (req, res) => {
    if (!req.session.user) {
        return res.status(401).json({
            message: 'Please log in first.'
        });
    }

    if (req.session.user.role !== 'Student') {
        return res.status(403).json({
            message: 'Only students can revoke sharing links.'
        });
    }

    try {
        const [result] = await db.promise().query(
            `UPDATE share_links
             SET active = 0
             WHERE student_id = ? AND active = 1`,
            [req.session.user.id]
        );

        res.status(200).json({
            message: result.affectedRows > 0
                ? 'All active sharing links have been revoked.'
                : 'You have no active sharing links.'
        });

    } catch (error) {
        console.error('Revoking sharing links error:', error);

        res.status(500).json({
            message: 'Could not revoke sharing links.'
        });
    }
});
module.exports = router;