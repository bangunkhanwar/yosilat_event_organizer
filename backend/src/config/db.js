const { Pool, types } = require('pg');

// tanggal PostgreSQL sebagai YYYY-MM-DD.
types.setTypeParser(1082, (value) => value);
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'yosilat',
});
pool.on('error', (err) => console.error('Unexpected error pada koneksi database:', err));
module.exports = pool;
