const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'imagecropper',
  user: process.env.DB_USER || 'user',
  password: process.env.DB_PASSWORD || 'password',
  port: 5432,
});

async function init(retries = 10) {
  for (let i = 0; i < retries; i++) {
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS configs (
          id SERIAL PRIMARY KEY,
          scale_down FLOAT NOT NULL DEFAULT 0.1,
          logo_position VARCHAR(50) NOT NULL DEFAULT 'bottom-right',
          logo_image BYTEA
        )
      `);
      console.log('Database ready');
      return;
    } catch (err) {
      console.log(`Waiting for database... (${i + 1}/${retries})`);
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
  throw new Error('Could not connect to database');
}

module.exports = { pool, init };
