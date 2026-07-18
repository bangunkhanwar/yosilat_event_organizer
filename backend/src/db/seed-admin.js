require('dotenv').config();
const bcrypt = require('bcrypt');
const pool = require('../config/db');

async function main() {
  const [, , nama, email, password] = process.argv;
  if (!nama || !email || !password) {
    console.error('Cara pakai: node src/db/seed-admin.js "Nama Admin" admin@email.com passwordrahasia');
    process.exit(1);
  }

  const hash = await bcrypt.hash(password, 10);
  try {
    await pool.query(
      'INSERT INTO admins (nama, email, password_hash) VALUES ($1, $2, $3)',
      [nama, email, hash]
    );
    console.log(`Admin "${nama}" (${email}) berhasil dibuat.`);
  } catch (err) {
    if (err.code === '23505') {
      console.error('Email admin ini sudah terdaftar.');
    } else {
      console.error('Gagal membuat admin:', err.message);
    }
  } finally {
    await pool.end();
  }
}

main();