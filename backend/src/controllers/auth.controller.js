const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const { OAuth2Client } = require('google-auth-library');
const pool = require('../config/db');
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

function signToken(payload) {
  return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
}

async function loginGoogle(req, res) {
  const { credential } = req.body;
  if (!credential) return res.status(400).json({ message: 'credential (id_token Google) wajib dikirim.' });
  let ticket;
  try {
    ticket = await googleClient.verifyIdToken({ idToken: credential, audience: process.env.GOOGLE_CLIENT_ID });
  } catch (err) {
    return res.status(401).json({ message: 'Token Google tidak valid.' });
  }
  const payload = ticket.getPayload();
  const { sub: googleId, email, name, picture } = payload;
  try {
    const existing = await pool.query('SELECT * FROM users WHERE google_id = $1', [googleId]);
    let user;
    if (existing.rows.length > 0) {
      user = existing.rows[0];
    } else {
      const inserted = await pool.query(
        'INSERT INTO users (google_id, email, nama, avatar_url) VALUES ($1, $2, $3, $4) RETURNING *',
        [googleId, email, name, picture]
      );
      user = inserted.rows[0];
    }
    const token = signToken({ role: 'user', id: user.id, email: user.email, nama: user.nama });
    return res.json({ token, user: { id: user.id, email: user.email, nama: user.nama, avatarUrl: user.avatar_url } });
  } catch (err) {
    console.error('Gagal login Google:', err);
    return res.status(500).json({ message: 'Terjadi kesalahan pada server saat login.' });
  }
}

async function loginAdmin(req, res) {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ message: 'Email dan password wajib diisi.' });
  try {
    const { rows } = await pool.query('SELECT * FROM admins WHERE email = $1', [email]);
    const admin = rows[0];
    if (!admin) return res.status(401).json({ message: 'Email atau password salah.' });
    const cocok = await bcrypt.compare(password, admin.password_hash);
    if (!cocok) return res.status(401).json({ message: 'Email atau password salah.' });
    const token = signToken({ role: 'admin', id: admin.id, email: admin.email, nama: admin.nama });
    return res.json({ token, admin: { id: admin.id, email: admin.email, nama: admin.nama } });
  } catch (err) {
    console.error('Gagal login admin:', err);
    return res.status(500).json({ message: 'Terjadi kesalahan pada server saat login.' });
  }
}

async function me(req, res) {
  return res.json({ user: req.user });
}

const asyncHandler = require('../middleware/asyncHandler');
module.exports = {
  loginGoogle: asyncHandler(loginGoogle),
  loginAdmin: asyncHandler(loginAdmin),
  me: asyncHandler(me),
};
