const express = require('express');
const { pool } = require('../db/db');

const router = express.Router();

/**
 * Helper function to create a default profile if it doesn't exist
 * Used when user first calls GET /api/users/me
 */
async function ensureProfileExists(userId, username, email, role) {
  try {
    // Check if profile already exists
    const existingResult = await pool.query(
      'SELECT id FROM user_profiles WHERE user_id = $1',
      [userId]
    );

    // If profile exists, return it
    if (existingResult.rows.length > 0) {
      return existingResult.rows[0].id;
    }

    // Create new default profile
    const createResult = await pool.query(
      `INSERT INTO user_profiles (user_id, username, email, role, display_name)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id`,
      [userId, username, email, role, username]
    );

    console.log(`[User-Service] Auto-created profile for user ${userId} (${username})`);
    return createResult.rows[0].id;
  } catch (err) {
    console.error('[User-Service] Error ensuring profile exists:', err.message);
    // Continue even if auto-create fails
    return null;
  }
}

/**
 * GET /api/users/health
 * Health check endpoint (no authentication required)
 */
router.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'user-service',
    timestamp: new Date().toISOString()
  });
});

/**
 * GET /api/users/me
 * Returns logged-in user's profile
 * Auto-creates profile if it doesn't exist
 * Requires JWT authentication
 */
router.get('/me', async (req, res) => {
  try {
    const userId = req.user.sub;

    // Ensure profile exists (auto-create if needed)
    await ensureProfileExists(
      userId,
      req.user.username,
      req.user.email,
      req.user.role
    );

    // Fetch the profile
    const result = await pool.query(
      'SELECT * FROM user_profiles WHERE user_id = $1',
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Profile not found' });
    }

    const profile = result.rows[0];
    res.json({
      id: profile.id,
      user_id: profile.user_id,
      username: profile.username,
      email: profile.email,
      role: profile.role,
      display_name: profile.display_name,
      bio: profile.bio,
      avatar_url: profile.avatar_url,
      created_at: profile.created_at,
      updated_at: profile.updated_at
    });
  } catch (err) {
    console.error('[User-Service] GET /me error:', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

/**
 * PUT /api/users/me
 * Updates logged-in user's profile
 * Can update: display_name, bio, avatar_url
 * Requires JWT authentication
 */
router.put('/me', async (req, res) => {
  try {
    const userId = req.user.sub;
    const { display_name, bio, avatar_url } = req.body;

    // Ensure profile exists before updating
    await ensureProfileExists(
      userId,
      req.user.username,
      req.user.email,
      req.user.role
    );

    // Build update query dynamically
    const updates = [];
    const values = [];
    let paramIndex = 1;

    if (display_name !== undefined) {
      updates.push(`display_name = $${paramIndex++}`);
      values.push(display_name);
    }

    if (bio !== undefined) {
      updates.push(`bio = $${paramIndex++}`);
      values.push(bio);
    }

    if (avatar_url !== undefined) {
      updates.push(`avatar_url = $${paramIndex++}`);
      values.push(avatar_url);
    }

    // Always update the updated_at timestamp
    updates.push(`updated_at = NOW()`);

    // Validate update
    if (updates.length === 1) {  // Only updated_at
      return res.status(400).json({
        error: 'No fields to update. Provide: display_name, bio, or avatar_url'
      });
    }

    // Add user_id condition
    values.push(userId);

    const query = `
      UPDATE user_profiles
      SET ${updates.join(', ')}
      WHERE user_id = $${paramIndex}
      RETURNING *
    `;

    const result = await pool.query(query, values);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Profile not found' });
    }

    const profile = result.rows[0];
    res.json({
      message: 'Profile updated successfully',
      profile: {
        id: profile.id,
        user_id: profile.user_id,
        username: profile.username,
        email: profile.email,
        role: profile.role,
        display_name: profile.display_name,
        bio: profile.bio,
        avatar_url: profile.avatar_url,
        created_at: profile.created_at,
        updated_at: profile.updated_at
      }
    });
  } catch (err) {
    console.error('[User-Service] PUT /me error:', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

/**
 * GET /api/users
 * Returns all user profiles
 * Requires JWT + admin role
 */
router.get('/', async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        error: 'Forbidden: Admin role required'
      });
    }

    // Query pagination parameters
    const limit = Math.min(parseInt(req.query.limit) || 100, 1000);
    const offset = parseInt(req.query.offset) || 0;

    // Fetch total count
    const countResult = await pool.query(
      'SELECT COUNT(*) FROM user_profiles'
    );
    const total = parseInt(countResult.rows[0].count);

    // Fetch profiles with pagination
    const result = await pool.query(
      `SELECT * FROM user_profiles
       ORDER BY created_at DESC
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );

    const profiles = result.rows.map(p => ({
      id: p.id,
      user_id: p.user_id,
      username: p.username,
      email: p.email,
      role: p.role,
      display_name: p.display_name,
      bio: p.bio,
      avatar_url: p.avatar_url,
      created_at: p.created_at,
      updated_at: p.updated_at
    }));

    res.json({
      profiles,
      total,
      limit,
      offset,
      count: profiles.length
    });
  } catch (err) {
    console.error('[User-Service] GET / error:', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

/**
 * GET /api/users/:userId
 * Returns specific user's profile (if admin or own profile)
 * Requires JWT authentication
 */
router.get('/:userId', async (req, res) => {
  try {
    const targetUserId = parseInt(req.params.userId);
    const currentUserId = req.user.sub;

    // Check authorization: only admin or user viewing own profile
    if (req.user.role !== 'admin' && currentUserId !== targetUserId) {
      return res.status(403).json({
        error: 'Forbidden: Can only view own profile or be admin'
      });
    }

    // Fetch profile
    const result = await pool.query(
      'SELECT * FROM user_profiles WHERE user_id = $1',
      [targetUserId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Profile not found' });
    }

    const profile = result.rows[0];
    res.json({
      id: profile.id,
      user_id: profile.user_id,
      username: profile.username,
      email: profile.email,
      role: profile.role,
      display_name: profile.display_name,
      bio: profile.bio,
      avatar_url: profile.avatar_url,
      created_at: profile.created_at,
      updated_at: profile.updated_at
    });
  } catch (err) {
    console.error('[User-Service] GET /:userId error:', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
