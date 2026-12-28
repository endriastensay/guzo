const express = require('express');
const db = require('../db');

const router = express.Router();

// Check administrator access
function requireAdmin(req, res, next) {
    if (!req.session.user) {
        return res.status(401).json({
            message: 'Please log in first.'
        });
    }

    if (req.session.user.role !== 'Administrator') {
        return res.status(403).json({
            message: 'Administrator access required.'
        });
    }

    next();
}

// Get dashboard information
router.get('/dashboard', requireAdmin, async (req, res) => {
    try {
        const [users] = await db.promise().query(
            `SELECT id, name, email, role, status
             FROM users
             ORDER BY id DESC`
        );

        const [counts] = await db.promise().query(
            `SELECT
                COUNT(*) AS totalUsers,
                SUM(role = 'Student') AS totalStudents,
                SUM(role = 'Verifier') AS totalVerifiers
             FROM users`
        );

        res.status(200).json({
            ...counts[0],
            users: users
        });

    } catch (error) {
        console.error('Admin dashboard error:', error);

        res.status(500).json({
            message: 'Could not load administrator dashboard.'
        });
    }
});

// Activate or deactivate a user
router.patch('/users/:id/status', requireAdmin, async (req, res) => {
    const userId = Number(req.params.id);
    const { status } = req.body;

    if (!Number.isInteger(userId) || userId <= 0) {
        return res.status(400).json({
            message: 'Invalid user ID.'
        });
    }

    if (!['Active', 'Deactivated'].includes(status)) {
        return res.status(400).json({
            message: 'Invalid account status.'
        });
    }

    if (
        userId === req.session.user.id &&
        status === 'Deactivated'
    ) {
        return res.status(400).json({
            message: 'You cannot deactivate your own account.'
        });
    }

    try {
        const [users] = await db.promise().query(
            'SELECT id, role, status FROM users WHERE id = ?',
            [userId]
        );

        if (users.length === 0) {
            return res.status(404).json({
                message: 'User not found.'
            });
        }

        // Prevent deactivating the last active administrator
        if (
            status === 'Deactivated' &&
            users[0].role === 'Administrator' &&
            users[0].status === 'Active'
        ) {
            const [admins] = await db.promise().query(
                `SELECT COUNT(*) AS total
                 FROM users
                 WHERE role = 'Administrator'
                 AND status = 'Active'`
            );

            if (admins[0].total <= 1) {
                return res.status(400).json({
                    message: 'You cannot deactivate the last active administrator.'
                });
            }
        }

        await db.promise().query(
            'UPDATE users SET status = ? WHERE id = ?',
            [status, userId]
        );

        res.status(200).json({
            message: `User account ${status.toLowerCase()} successfully.`
        });

    } catch (error) {
        console.error('User status update error:', error);

        res.status(500).json({
            message: 'Could not update user status.'
        });
    }
});
// Change a user's role
router.patch('/users/:id/role', requireAdmin, async (req, res) => {
    const userId = Number(req.params.id);
    const { role } = req.body;

    const allowedRoles = ['Student', 'Verifier', 'Administrator'];

    if (!Number.isInteger(userId) || userId <= 0) {
        return res.status(400).json({
            message: 'Invalid user ID.'
        });
    }

    if (!allowedRoles.includes(role)) {
        return res.status(400).json({
            message: 'Invalid user role.'
        });
    }

    if (userId === req.session.user.id) {
        return res.status(400).json({
            message: 'You cannot change your own role.'
        });
    }

    try {
        const [users] = await db.promise().query(
            'SELECT id, role, status FROM users WHERE id = ?',
            [userId]
        );

        if (users.length === 0) {
            return res.status(404).json({
                message: 'User not found.'
            });
        }

        const targetUser = users[0];

        if (
            targetUser.role === 'Administrator' &&
            targetUser.status === 'Active' &&
            role !== 'Administrator'
        ) {
            const [admins] = await db.promise().query(
                `SELECT COUNT(*) AS total
                 FROM users
                 WHERE role = 'Administrator'
                 AND status = 'Active'`
            );

            if (admins[0].total <= 1) {
                return res.status(400).json({
                    message: 'You cannot remove the last active administrator.'
                });
            }
        }

        await db.promise().query(
            'UPDATE users SET role = ? WHERE id = ?',
            [role, userId]
        );

        res.status(200).json({
            message: 'User role updated successfully.'
        });

    } catch (error) {
        console.error('Role update error:', error);

        res.status(500).json({
            message: 'Could not update user role.'
        });
    }
});
// Get all activity categories
router.get('/categories', requireAdmin, async (req, res) => {
    try {
        const [categories] = await db.promise().query(
            'SELECT id, name FROM skill_categories ORDER BY name ASC'
        );

        res.status(200).json({
            categories: categories
        });

    } catch (error) {
        console.error('Category retrieval error:', error);

        res.status(500).json({
            message: 'Could not retrieve categories.'
        });
    }
});
// Add a new activity category
router.post('/categories', requireAdmin, async (req, res) => {
    const { name } = req.body;

    if (!name || !name.trim()) {
        return res.status(400).json({
            message: 'Category name is required.'
        });
    }

    const categoryName = name.trim();

    if (categoryName.length > 100) {
        return res.status(400).json({
            message: 'Category name must not exceed 100 characters.'
        });
    }

    try {
        const [existing] = await db.promise().query(
            'SELECT id FROM skill_categories WHERE LOWER(name) = LOWER(?)',
            [categoryName]
        );

        if (existing.length > 0) {
            return res.status(409).json({
                message: 'This category already exists.'
            });
        }

        await db.promise().query(
            'INSERT INTO skill_categories (name) VALUES (?)',
            [categoryName]
        );

        res.status(201).json({
            message: 'Category added successfully.'
        });

    } catch (error) {
        console.error('Category creation error:', error);

        res.status(500).json({
            message: 'Could not add category.'
        });
    }
});
// Edit an activity category
router.patch('/categories/:id', requireAdmin, async (req, res) => {
    const categoryId = Number(req.params.id);
    const { name } = req.body;

    if (!Number.isInteger(categoryId) || categoryId <= 0) {
        return res.status(400).json({
            message: 'Invalid category ID.'
        });
    }

    if (typeof name !== 'string' || !name.trim()) {
        return res.status(400).json({
            message: 'Category name is required.'
        });
    }

    const categoryName = name.trim();

    if (categoryName.length > 100) {
        return res.status(400).json({
            message: 'Category name must not exceed 100 characters.'
        });
    }

    try {
        const [categories] = await db.promise().query(
            'SELECT id FROM skill_categories WHERE id = ?',
            [categoryId]
        );

        if (categories.length === 0) {
            return res.status(404).json({
                message: 'Category not found.'
            });
        }

        const [existing] = await db.promise().query(
            `SELECT id FROM skill_categories
             WHERE LOWER(name) = LOWER(?) AND id != ?`,
            [categoryName, categoryId]
        );

        if (existing.length > 0) {
            return res.status(409).json({
                message: 'Another category already has this name.'
            });
        }

        await db.promise().query(
            'UPDATE skill_categories SET name = ? WHERE id = ?',
            [categoryName, categoryId]
        );

        res.status(200).json({
            message: 'Category updated successfully.'
        });

    } catch (error) {
        console.error('Category update error:', error);

        res.status(500).json({
            message: 'Could not update category.'
        });
    }
});
// Delete an activity category
router.delete('/categories/:id', requireAdmin, async (req, res) => {
    const categoryId = Number(req.params.id);

    if (!Number.isInteger(categoryId) || categoryId <= 0) {
        return res.status(400).json({
            message: 'Invalid category ID.'
        });
    }

    try {
        const [categories] = await db.promise().query(
            'SELECT id FROM skill_categories WHERE id = ?',
            [categoryId]
        );

        if (categories.length === 0) {
            return res.status(404).json({
                message: 'Category not found.'
            });
        }

        // Check whether activities use this category
        const [activities] = await db.promise().query(
            'SELECT id FROM activities WHERE category_id = ? LIMIT 1',
            [categoryId]
        );

        if (activities.length > 0) {
            return res.status(400).json({
                message: 'This category cannot be deleted because activities are using it.'
            });
        }

        await db.promise().query(
            'DELETE FROM skill_categories WHERE id = ?',
            [categoryId]
        );

        res.status(200).json({
            message: 'Category deleted successfully.'
        });

    } catch (error) {
        console.error('Category deletion error:', error);

        res.status(500).json({
            message: 'Could not delete category.'
        });
    }
});
module.exports = router;