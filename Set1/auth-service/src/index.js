const express = require('express');
const cors = require('cors');
const { pool } = require('./db/db');
const authRoutes = require('./routes/auth');

const app = express();
app.set('trust proxy', 1); // Trust nginx proxy for rate limiting
app.use(express.json());
app.use(cors());

// ── Health check endpoint (no auth required) ──
app.get('/api/auth/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'auth-service',
    timestamp: new Date().toISOString()
  });
});

app.use('/api/auth', authRoutes);

const PORT = process.env.PORT || 3001;

// ── Wait for database before starting ──
async function start() {
  let retries = 10;

  while (retries > 0) {
    try {
      await pool.query('SELECT 1');
      console.log('[Auth-Service] ✅ Connected to database');
      break;
    } catch (err) {
      console.log(`[Auth-Service] ⏳ Database not ready, retrying... (${retries} attempts left)`);
      retries--;
      await new Promise(r => setTimeout(r, 3000));
    }
  }

  // Start Express server on 0.0.0.0 to accept external connections
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Auth-Service] 🚀 Running on 0.0.0.0:${PORT}`);
    console.log(`[Auth-Service] JWT_SECRET: ${process.env.JWT_SECRET ? '✅ Set' : '❌ Not set'}`);
  });
}

start().catch(err => {
  console.error('[Auth-Service] Fatal error:', err);
  process.exit(1);
});