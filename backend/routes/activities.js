const express = require('express');
const db = require('../db');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const router = express.Router();

// Create a folder for uploaded evidence
const uploadFolder = path.join(__dirname, '../uploads');

if (!fs.existsSync(uploadFolder)) {
    fs.mkdirSync(uploadFolder, { recursive: true });
}

// Configure file storage
const storage = multer.diskStorage({
    destination: function(req, file, cb) {
        cb(null, uploadFolder);
    },

    filename: function(req, file, cb) {
        const extension = path.extname(file.originalname).toLowerCase();
        const filename = crypto.randomUUID() + extension;

        cb(null, filename);
    }
});

// Configure file validation
const upload = multer({
    storage: storage,

    limits: {
        fileSize: 5 * 1024 * 1024
    },

    fileFilter: function(req, file, cb) {
        const allowedTypes = [
            '.pdf',
            '.jpg',
            '.jpeg',
            '.png'
        ];

        const extension = path.extname(file.originalname).toLowerCase();

        if (allowedTypes.includes(extension)) {
            cb(null, true);
        } else {
            cb(new Error('Only PDF, JPG, JPEG, and PNG files are allowed.'));
        }
    }
});

// Check student access
function requireStudent(req, res, next) {

    if (!req.session.user) {
        return res.status(401).json({
            message: 'Please log in first.'
        });
    }

    if (req.session.user.role !== 'Student') {
        return res.status(403).json({
            message: 'Only students can submit activities.'
        });
    }

    next();
}

// Submit a new student activity
router.post('/submit', requireStudent, upload.single('evidence'), async (req, res) => {

    const {
        category,
        title,
        description,
        activityDate
    } = req.body;

    if (!category || !title || !description || !activityDate) {

        if (req.file) {
            fs.unlinkSync(req.file.path);
        }

        return res.status(400).json({
            message: 'Please fill in all required fields.'
        });
    }

    try {
        // Find the selected category
        const [categories] = await db.promise().query(
            'SELECT id FROM skill_categories WHERE name = ?',
            [category]
        );

        if (categories.length === 0) {
            throw new Error('Invalid activity category.');
        }

        // Find an active verifier
        const [verifiers] = await db.promise().query(
            `SELECT id FROM users
             WHERE role = 'Verifier' AND status = 'Active'
             ORDER BY id
             LIMIT 1`
        );

        if (verifiers.length === 0) {
            throw new Error('No active verifier is available.');
        }

        // Start database transaction
        const connection = db.promise();

        await connection.beginTransaction();

        try {
            // Save the activity
            const [activityResult] = await connection.query(
                `INSERT INTO activities
                 (student_id, verifier_id, category_id, title,
                  description, activity_date, status)
                 VALUES (?, ?, ?, ?, ?, ?, 'Pending')`,
                [
                    req.session.user.id,
                    verifiers[0].id,
                    categories[0].id,
                    title,
                    description,
                    activityDate
                ]
            );

            // Save evidence information if a file was uploaded
            if (req.file) {
                await connection.query(
                    `INSERT INTO evidence
                     (activity_id, file_path)
                     VALUES (?, ?)`,
                    [
                        activityResult.insertId,
                        'uploads/' + req.file.filename
                    ]
                );
            }

            await connection.commit();

            res.status(201).json({
                message: 'Activity submitted successfully!'
            });

        } catch (error) {
            await connection.rollback();
            throw error;
        }

    } catch (error) {

        // Remove uploaded file if database saving fails
        if (req.file && fs.existsSync(req.file.path)) {
            fs.unlinkSync(req.file.path);
        }

        console.error('Activity submission error:', error);

        res.status(500).json({
            message: 'Activity submission failed. Please try again.'
        });
    }
});

// Get activities belonging to the logged-in student
router.get('/my-activities', async (req, res) => {

    if (!req.session.user) {
        return res.status(401).json({
            message: 'Please log in first.'
        });
    }

    if (req.session.user.role !== 'Student') {
        return res.status(403).json({
            message: 'Only students can view these activities.'
        });
    }

    try {
        const [activities] = await db.promise().query(
            `SELECT
                activities.id,
                activities.title,
                activities.description,
                activities.activity_date,
                activities.status,
                skill_categories.name AS category,
                evidence.id AS evidence_id
             FROM activities
             JOIN skill_categories
                ON activities.category_id = skill_categories.id
             LEFT JOIN evidence
                ON activities.id = evidence.activity_id
             WHERE activities.student_id = ?
             ORDER BY activities.id DESC`,
            [req.session.user.id]
        );

        res.status(200).json({
            activities: activities
        });

    } catch (error) {
        console.error('Error retrieving activities:', error);

        res.status(500).json({
            message: 'Could not retrieve activities.'
        });
    }
});
// Get skills associated with the student's approved activities
router.get('/my-skills', requireStudent, async (req, res) => {
    try {
        const [skills] = await db.promise().query(
            `SELECT
                s.id,
                s.name,
                GROUP_CONCAT(
                    DISTINCT a.title
                    ORDER BY a.activity_date DESC
                    SEPARATOR ', '
                ) AS activities
             FROM skills s
             JOIN activity_skills acs
                ON s.id = acs.skill_id
             JOIN activities a
                ON acs.activity_id = a.id
             WHERE a.student_id = ?
               AND a.status = 'Approved'
             GROUP BY s.id, s.name
             ORDER BY s.name`,
            [req.session.user.id]
        );

        res.status(200).json({ skills: skills });

    } catch (error) {
        console.error('Error retrieving student skills:', error);
        res.status(500).json({
            message: 'Could not retrieve student skills.'
        });
    }
});
// View evidence securely
router.get('/evidence/:id', async (req, res) => {

    if (!req.session.user) {
        return res.status(401).send('Please log in first.');
    }

    const evidenceId = Number(req.params.id);

    if (!Number.isInteger(evidenceId) || evidenceId <= 0) {
        return res.status(400).send('Invalid evidence ID.');
    }

    try {
        const [files] = await db.promise().query(
            `SELECT e.file_path
             FROM evidence e
             JOIN activities a ON e.activity_id = a.id
             WHERE e.id = ?
             AND (
                 a.student_id = ?
                 OR a.verifier_id = ?
             )`,
            [
                evidenceId,
                req.session.user.id,
                req.session.user.id
            ]
        );

        if (files.length === 0) {
            return res.status(404).send('Evidence not found or access denied.');
        }

        const filePath = path.resolve(__dirname, '..', files[0].file_path);
        const uploadFolderPath = path.resolve(__dirname, '..', 'uploads');

        if (!filePath.startsWith(uploadFolderPath + path.sep)) {
            return res.status(403).send('Invalid file location.');
        }

        res.sendFile(filePath, (error) => {
            if (error && !res.headersSent) {
                res.status(404).send('Could not open evidence file.');
            }
        });

    } catch (error) {
        console.error('Evidence access error:', error);
        res.status(500).send('Could not retrieve evidence.');
    }
});
// Replace existing evidence file
router.put('/evidence/:id', requireStudent, upload.single('evidence'), async (req, res) => {

    if (!req.file) {
        return res.status(400).json({
            message: 'Please select a replacement file.'
        });
    }

    const evidenceId = Number(req.params.id);
    let databaseUpdated = false;

    if (!Number.isInteger(evidenceId) || evidenceId <= 0) {
        fs.unlinkSync(req.file.path);

        return res.status(400).json({
            message: 'Invalid evidence ID.'
        });
    }

    try {
        const [records] = await db.promise().query(
            `SELECT e.file_path
             FROM evidence e
             JOIN activities a ON e.activity_id = a.id
             WHERE e.id = ?
             AND a.student_id = ?
             AND a.status = 'Pending'`,
            [evidenceId, req.session.user.id]
        );

        if (records.length === 0) {
            fs.unlinkSync(req.file.path);

            return res.status(404).json({
                message: 'Evidence not found or activity is not pending.'
            });
        }

        const oldFilePath = path.resolve(__dirname, '..', records[0].file_path);
        const newFilePath = 'uploads/' + req.file.filename;

        await db.promise().query(
            'UPDATE evidence SET file_path = ? WHERE id = ?',
            [newFilePath, evidenceId]
        );

        databaseUpdated = true;

        const uploadFolder = path.resolve(__dirname, '..', 'uploads');

        if (
            oldFilePath.startsWith(uploadFolder + path.sep) &&
            fs.existsSync(oldFilePath)
        ) {
            try {
                fs.unlinkSync(oldFilePath);
            } catch (fileError) {
                console.error('Could not delete old evidence file:', fileError);
            }
        }

        res.status(200).json({
            message: 'Evidence replaced successfully!'
        });

    } catch (error) {
        if (!databaseUpdated && fs.existsSync(req.file.path)) {
            fs.unlinkSync(req.file.path);
        }

        console.error('Evidence replacement error:', error);

        res.status(500).json({
            message: 'Could not replace evidence.'
        });
    }
});

// Handle file upload errors
router.use((error, req, res, next) => {

    if (error instanceof multer.MulterError) {
        return res.status(400).json({
            message: 'File upload failed. Maximum file size is 5 MB.'
        });
    }

    if (error) {
        return res.status(400).json({
            message: error.message
        });
    }

    next();
});

module.exports = router;