const express = require('express');
const cors = require('cors');
const { pool } = require('./db/db');
const authMiddleware = require('./middleware/authMiddleware');
const taskRoutes = require('./routes/tasks');

const app = express();
app.use(express.json());
app.use(cors());
app.set('trust proxy', 1); // Trust nginx proxy for rate limiting

// ── Health check endpoint (no auth required) ──
app.get('/api/tasks/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'task-service',
    timestamp: new Date().toISOString()
  });
});

// ใช้ middleware ตรวจ token กับทุก routes ของ tasks
app.use('/api/tasks', authMiddleware, taskRoutes);

const PORT = process.env.PORT || 3002;

// ── Wait for database before starting ──
async function start() {
  let retries = 10;

  while (retries > 0) {
    try {
      await pool.query('SELECT 1');
      console.log('[Task-Service] ✅ Connected to database');
      break;
    } catch (err) {
      console.log(`[Task-Service] ⏳ Database not ready, retrying... (${retries} attempts left)`);
      retries--;
      await new Promise(r => setTimeout(r, 3000));
    }
  }

  // Start Express server on 0.0.0.0 to accept external connections
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Task-Service] 🚀 Running on 0.0.0.0:${PORT}`);
    console.log(`[Task-Service] JWT_SECRET: ${process.env.JWT_SECRET ? '✅ Set' : '❌ Not set'}`);
  });
}

start().catch(err => {
  console.error('[Task-Service] Fatal error:', err);
  process.exit(1);
});