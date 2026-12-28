const pool = require('../config/db');
const {
  PERIODE_EVENT_SQL,
  PENDAFTARAN_DIBUKA_SQL,
} = require('../services/event-period.service');
async function getMilikSaya(req, res) {
  const { rows } = await pool.query('SELECT * FROM kontingen WHERE user_id = $1', [req.user.id]);
  res.json({ kontingen: rows[0] || null });
}
async function buat(req, res) {
  const { nama_kontingen, no_telp, alamat } = req.body;
  if (!nama_kontingen || !no_telp || !alamat) return res.status(400).json({ message: 'Nama, telepon, alamat wajib.' });
  const cek = await pool.query('SELECT id FROM kontingen WHERE user_id = $1', [req.user.id]);
  if (cek.rows.length > 0) return res.status(409).json({ message: 'Sudah punya kontingen.' });
  const { rows } = await pool.query('INSERT INTO kontingen (user_id, nama_kontingen, no_telp, alamat) VALUES ($1,$2,$3,$4) RETURNING *', [req.user.id, nama_kontingen, no_telp, alamat]);
  res.status(201).json({ kontingen: rows[0] });
}
async function edit(req, res) {
  const { nama_kontingen, no_telp, alamat } = req.body;
  const { rows } = await pool.query("UPDATE kontingen SET nama_kontingen = COALESCE($1, nama_kontingen), no_telp = COALESCE($2, no_telp), alamat = COALESCE($3, alamat) WHERE user_id = $4 RETURNING *", [nama_kontingen, no_telp, alamat, req.user.id]);
  if (rows.length === 0) return res.status(404).json({ message: 'Belum buat kontingen.' });
  res.json({ kontingen: rows[0] });
}
async function hapus(req, res) {
  const ikut = await pool.query('SELECT 1 FROM event_kontingen ek JOIN kontingen k ON k.id = ek.kontingen_id WHERE k.user_id = $1 LIMIT 1', [req.user.id]);
  if (ikut.rows.length > 0) return res.status(409).json({ message: 'Tidak bisa hapus, sudah terdaftar event.' });
  await pool.query('DELETE FROM kontingen WHERE user_id = $1', [req.user.id]);
  res.status(204).send();
}
async function daftarEvent(req, res) {
  const { event_id } = req.body;

  if (!event_id) {
    return res.status(400).json({ message: 'event_id wajib.' });
  }

  const k = await pool.query(
    'SELECT id FROM kontingen WHERE user_id = $1',
    [req.user.id]
  );

  if (!k.rows.length) {
    return res.status(400).json({
      message: 'Lengkapi profil kontingen.',
    });
  }

  const event = await pool.query(
    `SELECT e.id, ${PERIODE_EVENT_SQL}
     FROM events e
     WHERE e.id = $1 AND e.status IN ('publish', 'selesai')`,
    [event_id]
  );

  if (!event.rows.length) {
    return res.status(404).json({ message: 'Event tidak ditemukan.' });
  }

  if (!event.rows[0].pendaftaran_dibuka) {
    return res.status(409).json({
      message: 'Pendaftaran event ditutup atau tanggal penutupan belum diatur.',
    });
  }

  try {
    const { rows } = await pool.query(
      `INSERT INTO event_kontingen (event_id, kontingen_id)
       SELECT e.id, $2::uuid
       FROM events e
       WHERE e.id = $1 AND ${PENDAFTARAN_DIBUKA_SQL}
       RETURNING *`,
      [event_id, k.rows[0].id]
    );

    if (!rows.length) {
      return res.status(409).json({
        message: 'Pendaftaran event sudah ditutup.',
      });
    }

    res.status(201).json({ eventKontingen: rows[0] });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({
        message: 'Sudah terdaftar di event ini.',
      });
    }

    throw err;
  }
}
async function listEventSaya(req, res) {
  const { rows } = await pool.query(
    `SELECT ek.id, ek.status, ek.created_at, e.id AS event_id, e.nama AS event_nama, e.slug, e.tanggal_mulai, e.tanggal_selesai, e.tanggal_penutupan_pendaftaran,
       ${PERIODE_EVENT_SQL},
       (SELECT COUNT(*) FROM atlet a WHERE a.event_kontingen_id = ek.id) AS jumlah_atlet,
       (SELECT COUNT(*) FROM official o WHERE o.event_kontingen_id = ek.id) AS jumlah_official,
       (SELECT COUNT(*) FROM atlet a WHERE a.event_kontingen_id = ek.id AND a.pembayaran_id IS NULL) AS jumlah_atlet_belum_bayar,
       (SELECT COALESCE(SUM(jumlah_tagihan),0) FROM pembayaran WHERE event_kontingen_id = ek.id AND status <> 'ditolak') AS jumlah_tagihan,
       (SELECT COUNT(*) FROM pembayaran WHERE event_kontingen_id = ek.id) AS jumlah_kwitansi,
       CASE
         WHEN (SELECT COUNT(*) FROM atlet a WHERE a.event_kontingen_id = ek.id) = 0 THEN 'belum_bayar'
         WHEN (SELECT COUNT(*) FROM atlet a WHERE a.event_kontingen_id = ek.id AND a.pembayaran_id IS NULL) = 0 THEN 'selesai'
         WHEN EXISTS (SELECT 1 FROM pembayaran WHERE event_kontingen_id = ek.id AND status = 'menunggu_konfirmasi') THEN 'menunggu_konfirmasi'
         WHEN EXISTS (SELECT 1 FROM pembayaran WHERE event_kontingen_id = ek.id AND status = 'menunggu_pembayaran') THEN 'menunggu_pembayaran'
         ELSE 'belum_bayar'
       END AS status_pembayaran
     FROM event_kontingen ek
     JOIN events e ON e.id = ek.event_id
     JOIN kontingen k ON k.id = ek.kontingen_id
     WHERE k.user_id = $1
     ORDER BY ek.created_at DESC`,
    [req.user.id]
  );
  res.json({ eventKontingen: rows });
}

const asyncHandler = require('../middleware/asyncHandler');
module.exports = {
  getMilikSaya: asyncHandler(getMilikSaya),
  buat: asyncHandler(buat),
  edit: asyncHandler(edit),
  hapus: asyncHandler(hapus),
  daftarEvent: asyncHandler(daftarEvent),
  listEventSaya: asyncHandler(listEventSaya),
};
