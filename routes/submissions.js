const express = require('express');
const { body, validationResult } = require('express-validator');
const pool = require('../db');
const router = express.Router();

// POST /api/submit
router.post(
    '/submit',
    [
        body('email')
            .isEmail()
            .withMessage('Valid email is required')
            .normalizeEmail(),
        body('team_name')
            .trim()
            .notEmpty()
            .withMessage('Team name is required'),
        body('github_url')
            .trim()
            .notEmpty()
            .withMessage('GitHub URL is required')
            .isURL()
            .withMessage('Please provide a valid GitHub URL'),
        body('project_description')
            .trim()
            .notEmpty()
            .withMessage('Project description is required')
            .isLength({ min: 10 })
            .withMessage('Description must be at least 10 characters'),
        body('project_url')
            .optional({ checkFalsy: true })
            .isURL()
            .withMessage('Please provide a valid project URL'),
        body('tech_stack')
            .trim()
            .notEmpty()
            .withMessage('Tech stack is required'),
    ],
    async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array().map((e) => e.msg),
            });
        }

        const { email, team_name, github_url, project_description, project_url, tech_stack } = req.body;

        try {
            // Check if team already submitted
            const existing = await pool.query(
                'SELECT id FROM submissions WHERE email = $1 AND team_name = $2',
                [email, team_name]
            );

            if (existing.rows.length > 0) {
                return res.status(409).json({
                    success: false,
                    errors: ['Your team has already submitted a project.'],
                });
            }

            // Insert submission
            const result = await pool.query(
                `INSERT INTO submissions (email, team_name, github_url, project_description, project_url, tech_stack)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id, created_at`,
                [email, team_name, github_url, project_description, project_url || null, tech_stack]
            );

            const submission = result.rows[0];

            return res.status(201).json({
                success: true,
                message: 'Project submitted successfully!',
                data: {
                    submission_id: submission.id,
                    timestamp: submission.created_at,
                },
            });
        } catch (err) {
            console.error('❌ Submission error:', err.message);
            return res.status(500).json({
                success: false,
                errors: ['Server error. Please try again later.'],
            });
        }
    }
);

// GET /api/submissions/check?email=&team_name=
router.get('/submissions/check', async (req, res) => {
    const { email, team_name } = req.query;

    if (!email || !team_name) {
        return res.status(400).json({
            success: false,
            errors: ['Email and team_name query params are required'],
        });
    }

    try {
        const result = await pool.query(
            'SELECT id, created_at FROM submissions WHERE email = $1 AND team_name = $2',
            [email, team_name]
        );

        if (result.rows.length > 0) {
            return res.json({
                success: true,
                hasSubmitted: true,
                data: result.rows[0],
            });
        }

        return res.json({
            success: true,
            hasSubmitted: false,
        });
    } catch (err) {
        console.error('❌ Check error:', err.message);
        return res.status(500).json({
            success: false,
            errors: ['Server error. Please try again later.'],
        });
    }
});

module.exports = router;
