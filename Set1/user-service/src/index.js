const express = require('express');
const cors = require('cors');
const { pool } = require('./db/db');
const authMiddleware = require('./middleware/authMiddleware');
const usersRoutes = require('./routes/users');

const app = express();
const PORT = process.env.PORT || 3003;

// Middleware
app.use(express.json());
app.use(cors());
app.set('trust proxy', 1); // Trust nginx proxy for rate limiting

// ══════════════════════════════════════════════════════════
// Routes
// ══════════════════════════════════════════════════════════

// Health check (no auth required)
app.get('/api/users/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'user-service',
    timestamp: new Date().toISOString()
  });
});

// Protected routes (require JWT authentication)
// All /api/users/* routes require authentication
app.use('/api/users', authMiddleware, usersRoutes);

// ══════════════════════════════════════════════════════════
// Error handling
// ══════════════════════════════════════════════════════════

app.use((err, req, res, next) => {
  console.error('[User-Service] Error:', err.message);
  res.status(500).json({ error: 'Internal server error' });
});

// ══════════════════════════════════════════════════════════
// Start server with database connection check
// ══════════════════════════════════════════════════════════

async function start() {
  let retries = 10;

  // Wait for database to be ready
  while (retries > 0) {
    try {
      await pool.query('SELECT 1');
      console.log('[User-Service] ✅ Connected to user-db');
      break;
    } catch (err) {
      console.log(`[User-Service] ⏳ Database not ready, retrying... (${retries} attempts left)`);
      retries--;
      await new Promise(r => setTimeout(r, 3000));
    }
  }

  // Start Express server
  app.listen(PORT, () => {
    console.log(`[User-Service] 🚀 Running on port ${PORT}`);
    console.log(`[User-Service] JWT_SECRET: ${process.env.JWT_SECRET ? '✅ Set' : '❌ Not set'}`);
  });
}

// Start the service
start().catch(err => {
  console.error('[User-Service] Fatal error:', err);
  process.exit(1);
});

module.exports = app;
