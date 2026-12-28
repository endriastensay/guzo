const express = require('express');
const db = require('../db');

const router = express.Router();

// Get activities assigned to the logged-in verifier
router.get('/pending', async (req, res) => {

    if (!req.session.user) {
        return res.status(401).json({
            message: 'Please log in first.'
        });
    }

    if (req.session.user.role !== 'Verifier') {
        return res.status(403).json({
            message: 'Only verifiers can access these activities.'
        });
    }

    try {
        const [activities] = await db.promise().query(
            `SELECT
                a.id,
                a.title,
                a.description,
                a.activity_date,
                a.status,
                s.name AS student_name,
                c.name AS category
             FROM activities a
             JOIN users s ON a.student_id = s.id
             JOIN skill_categories c ON a.category_id = c.id
             WHERE a.verifier_id = ?
             AND a.status = 'Pending'
             ORDER BY a.id DESC`,
            [req.session.user.id]
        );

        res.status(200).json({
            activities: activities
        });

    } catch (error) {
        console.error('Error loading pending activities:', error);

        res.status(500).json({
            message: 'Could not load pending activities.'
        });
    }
});


// Approve or reject an assigned activity
router.post('/:id/decision', async (req, res) => {

    if (!req.session.user) {
        return res.status(401).json({
            message: 'Please log in first.'
        });
    }

    if (req.session.user.role !== 'Verifier') {
        return res.status(403).json({
            message: 'Only verifiers can review activities.'
        });
    }

    const activityId = Number(req.params.id);
    const { decision, reason } = req.body;

    if (!Number.isInteger(activityId) || activityId <= 0) {
        return res.status(400).json({
            message: 'Invalid activity ID.'
        });
    }

    if (!['Approved', 'Rejected'].includes(decision)) {
        return res.status(400).json({
            message: 'Please select a valid decision.'
        });
    }

    if (decision === 'Rejected' && (!reason || !reason.trim())) {
        return res.status(400).json({
            message: 'Please provide a reason for rejection.'
        });
    }

    const connection = db.promise();

    try {
        await connection.beginTransaction();

        // Check that the activity belongs to this verifier
        const [activities] = await connection.query(
            `SELECT id FROM activities
             WHERE id = ?
             AND verifier_id = ?
             AND status = 'Pending'`,
            [activityId, req.session.user.id]
        );

        if (activities.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                message: 'Activity not found or already reviewed.'
            });
        }

        // Update the activity status
        await connection.query(
            `UPDATE activities
             SET status = ?
             WHERE id = ?`,
            [decision, activityId]
        );

        // Save the verification decision
        await connection.query(
            `INSERT INTO verifications
             (activity_id, verifier_id, decision, reason)
             VALUES (?, ?, ?, ?)`,
            [
                activityId,
                req.session.user.id,
                decision,
                decision === 'Rejected' ? reason.trim() : null
            ]
        );

        await connection.commit();

        res.status(200).json({
            message: `Activity ${decision.toLowerCase()} successfully.`
        });

    } catch (error) {
        await connection.rollback();

        console.error('Verification error:', error);

        res.status(500).json({
            message: 'Could not process the verification decision.'
        });
    }
});

module.exports = router;