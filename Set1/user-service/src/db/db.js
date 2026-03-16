const { Pool } = require('pg');

// Create connection pool from DATABASE_URL or individual env variables
const pool = new Pool({
  host: process.env.DB_HOST || 'user-db',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'userdb',
  user: process.env.DB_USER || 'admin',
  password: process.env.DB_PASSWORD || 'secret',
});

// Connection event listeners
pool.on('connect', () => {
  console.log('[User-DB] Connected to PostgreSQL');
});

pool.on('error', (err) => {
  console.error('[User-DB] Unexpected error on idle client', err);
});

module.exports = { pool };
