const express = require('express');
const { body, validationResult } = require('express-validator');
const pool = require('../db');
const router = express.Router();

// POST /api/login
router.post(
    '/login',
    [
        body('email')
            .isEmail()
            .withMessage('Please provide a valid email address')
            .normalizeEmail(),
        body('team_name')
            .trim()
            .notEmpty()
            .withMessage('Team name is required')
            .isLength({ min: 2, max: 100 })
            .withMessage('Team name must be between 2 and 100 characters'),
    ],
    async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array().map((e) => e.msg),
            });
        }

        const { email, team_name } = req.body;

        try {
            // Insert user if not exists, or get existing user
            const result = await pool.query(
                `INSERT INTO users (email, team_name)
         VALUES ($1, $2)
         ON CONFLICT (email, team_name) DO UPDATE SET email = EXCLUDED.email
         RETURNING id, email, team_name, created_at`,
                [email, team_name]
            );

            const user = result.rows[0];

            return res.json({
                success: true,
                message: 'Login successful',
                data: {
                    user_id: user.id,
                    email: user.email,
                    team_name: user.team_name,
                },
            });
        } catch (err) {
            console.error('❌ Login error:', err.message);
            return res.status(500).json({
                success: false,
                errors: ['Server error. Please try again later.'],
            });
        }
    }
);

module.exports = router;
