const pool = require('../config/db');
const { getOwnedEventKontingen } = require('../services/ownership.service');
const { hitungTotalAtletIds } = require('../services/billing.service');

// GET /api/me/event-kontingen/:ekId/pembayaran - daftar kwitansi/tagihan
async function getMilikSaya(req, res) {
  const ek = await getOwnedEventKontingen(req.user.id, req.params.ekId);
  if (!ek) return res.status(404).json({ message: 'Data tidak ditemukan.' });
  const { rows } = await pool.query(
    'SELECT * FROM pembayaran WHERE event_kontingen_id = $1 ORDER BY created_at DESC',
    [ek.id]
  );
  res.json({ pembayaran: rows });
}

// POST /api/me/event-kontingen/:ekId/pembayaran - buat tagihan untuk atlet terpilih
async function buatTagihan(req, res) {
  const ek = await getOwnedEventKontingen(req.user.id, req.params.ekId);
  if (!ek) return res.status(404).json({ message: 'Data tidak ditemukan.' });

  const raw = req.body.atletIds;
  const ids = (Array.isArray(raw) ? raw : [raw]).filter(Boolean);
  if (ids.length === 0) return res.status(400).json({ message: 'Pilih minimal satu atlet.' });

  const { rows: valid } = await pool.query(
    'SELECT id FROM atlet WHERE event_kontingen_id = $1 AND pembayaran_id IS NULL AND id = ANY($2::uuid[])',
    [ek.id, ids]
  );
  if (valid.length === 0) return res.status(400).json({ message: 'Atlet terpilih sudah memiliki tagihan atau tidak valid.' });

  const total = await hitungTotalAtletIds(valid.map((r) => r.id));

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      "INSERT INTO pembayaran (event_kontingen_id, jumlah_tagihan, status) VALUES ($1,$2,'menunggu_pembayaran') RETURNING *",
      [ek.id, total]
    );
    await client.query(
      'UPDATE atlet SET pembayaran_id = $1 WHERE id = ANY($2::uuid[]) AND pembayaran_id IS NULL',
      [rows[0].id, valid.map((r) => r.id)]
    );
    await client.query('COMMIT');
    res.status(201).json({ pembayaran: rows[0] });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

// POST /api/me/event-kontingen/:ekId/pembayaran/:id/bukti-transfer
async function uploadBukti(req, res) {
  const ek = await getOwnedEventKontingen(req.user.id, req.params.ekId);
  if (!ek) return res.status(404).json({ message: 'Data tidak ditemukan.' });
  if (!req.file) return res.status(400).json({ message: 'File bukti transfer wajib.' });
  const cek = await pool.query(
    'SELECT * FROM pembayaran WHERE id = $1 AND event_kontingen_id = $2',
    [req.params.id, ek.id]
  );
  if (cek.rows.length === 0) return res.status(404).json({ message: 'Tagihan tidak ditemukan.' });
  if (cek.rows[0].status === 'selesai') return res.status(409).json({ message: 'Pembayaran sudah diverifikasi.' });
  const url = '/uploads/bukti_transfer/' + req.file.filename;
  const { rows } = await pool.query(
    "UPDATE pembayaran SET bukti_transfer_url = $1, status = 'menunggu_konfirmasi', catatan_admin = NULL WHERE id = $2 RETURNING *",
    [url, cek.rows[0].id]
  );
  res.json({ pembayaran: rows[0] });
}

// DELETE /api/me/event-kontingen/:ekId/pembayaran/:id - batalkan tagihan yang belum dibayar
async function hapusTagihan(req, res) {
  const ek = await getOwnedEventKontingen(req.user.id, req.params.ekId);
  if (!ek) return res.status(404).json({ message: 'Data tidak ditemukan.' });
  const cek = await pool.query(
    'SELECT * FROM pembayaran WHERE id = $1 AND event_kontingen_id = $2',
    [req.params.id, ek.id]
  );
  if (cek.rows.length === 0) return res.status(404).json({ message: 'Tagihan tidak ditemukan.' });
  if (cek.rows[0].status !== 'menunggu_pembayaran') {
    return res.status(409).json({ message: 'Hanya tagihan yang belum diunggah buktinya yang bisa dibatalkan.' });
  }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('UPDATE atlet SET pembayaran_id = NULL WHERE pembayaran_id = $1', [cek.rows[0].id]);
    await client.query('DELETE FROM pembayaran WHERE id = $1', [cek.rows[0].id]);
    await client.query('COMMIT');
    res.status(204).send();
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function listAdmin(req, res) {
  // tidak berubah
  const { status, event_id } = req.query;
  const kondisi = []; const params = [];
  if (status) { params.push(status); kondisi.push('p.status = $' + params.length); }
  if (event_id) { params.push(event_id); kondisi.push('ek.event_id = $' + params.length); }
  const where = kondisi.length ? 'WHERE ' + kondisi.join(' AND ') : '';
  const { rows } = await pool.query('SELECT p.*, k.nama_kontingen, e.nama AS event_nama FROM pembayaran p JOIN event_kontingen ek ON ek.id = p.event_kontingen_id JOIN kontingen k ON k.id = ek.kontingen_id JOIN events e ON e.id = ek.event_id ' + where + ' ORDER BY p.updated_at DESC', params);
  res.json({ pembayaran: rows });
}

async function verifikasi(req, res) {
  const { setuju, catatan } = req.body;
  if (typeof setuju !== 'boolean') return res.status(400).json({ message: 'Field setuju harus boolean.' });
  const statusBaru = setuju ? 'selesai' : 'ditolak';

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      "UPDATE pembayaran SET status = $1, catatan_admin = $2, verified_by = $3, verified_at = now() WHERE id = $4 RETURNING *",
      [statusBaru, catatan || null, req.admin.id, req.params.id]
    );
    if (rows.length === 0) { await client.query('ROLLBACK'); return res.status(404).json({ message: 'Data tidak ditemukan.' }); }

    if (!setuju) {
      await client.query(
        'UPDATE atlet SET pembayaran_id = NULL WHERE pembayaran_id = $1',
        [rows[0].id]
      );
    }

    await client.query('COMMIT');
    res.json({ pembayaran: rows[0] });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

const asyncHandler = require('../middleware/asyncHandler');
module.exports = {
  getMilikSaya: asyncHandler(getMilikSaya),
  buatTagihan: asyncHandler(buatTagihan),
  uploadBukti: asyncHandler(uploadBukti),
  hapusTagihan: asyncHandler(hapusTagihan),
  listAdmin: asyncHandler(listAdmin),
  verifikasi: asyncHandler(verifikasi),
};