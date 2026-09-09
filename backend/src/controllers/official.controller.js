const pool = require('../config/db');
const { getOwnedEventKontingen } = require('../services/ownership.service');
const { bisaUbahData } = require('../services/billing.service');

function fileUrl(file) {
  return file ? '/uploads/official/' + file.filename : null;
}

/** GET /api/me/event-kontingen/:ekId/official */
async function list(req, res) {
  const ek = await getOwnedEventKontingen(req.user.id, req.params.ekId);
  if (!ek) return res.status(404).json({ message: 'Data kontingen/event tidak ditemukan.' });

  const { rows } = await pool.query(
    'SELECT * FROM official WHERE event_kontingen_id = $1 ORDER BY created_at ASC',
    [ek.id]
  );
  res.json({ official: rows });
}

/** POST /api/me/event-kontingen/:ekId/official */
async function create(req, res) {
  const ek = await getOwnedEventKontingen(req.user.id, req.params.ekId);
  if (!ek) return res.status(404).json({ message: 'Data kontingen/event tidak ditemukan.' });

  if (!(await bisaUbahData(ek.id))) {
    return res.status(409).json({
      message: 'Data official tidak bisa diubah karena bukti transfer sudah diunggah. Hubungi admin jika perlu koreksi.',
    });
  }

  const { nama_lengkap, jenis_kelamin, jabatan } = req.body;
  if (!nama_lengkap || !jenis_kelamin || !jabatan) {
    return res.status(400).json({ message: 'Nama lengkap, jenis kelamin, dan jabatan wajib diisi.' });
  }
  if (!['LAKI_LAKI', 'PEREMPUAN'].includes(jenis_kelamin)) {
    return res.status(400).json({ message: 'Jenis kelamin harus LAKI_LAKI atau PEREMPUAN.' });
  }

  const foto = fileUrl(req.file);
  const { rows } = await pool.query(
    'INSERT INTO official (event_kontingen_id, nama_lengkap, jenis_kelamin, jabatan, foto) VALUES ($1, $2, $3, $4, $5) RETURNING *',
    [ek.id, nama_lengkap, jenis_kelamin, jabatan, foto]
  );
  res.status(201).json({ official: rows[0] });
}

/** DELETE /api/me/event-kontingen/:ekId/official/:officialId */
async function remove(req, res) {
  const ek = await getOwnedEventKontingen(req.user.id, req.params.ekId);
  if (!ek) return res.status(404).json({ message: 'Data kontingen/event tidak ditemukan.' });

  if (!(await bisaUbahData(ek.id))) {
    return res.status(409).json({
      message: 'Data official tidak bisa dihapus karena bukti transfer sudah diunggah. Hubungi admin jika perlu koreksi.',
    });
  }

  const del = await pool.query(
    'DELETE FROM official WHERE id = $1 AND event_kontingen_id = $2 RETURNING id',
    [req.params.officialId, ek.id]
  );
  if (del.rows.length === 0) return res.status(404).json({ message: 'Official tidak ditemukan.' });
  res.status(204).send();
}

/** PUT /api/me/event-kontingen/:ekId/official/:officialId */
async function update(req, res) {
  const ek = await getOwnedEventKontingen(req.user.id, req.params.ekId);
  if (!ek) return res.status(404).json({ message: 'Data kontingen/event tidak ditemukan.' });

  const { nama_lengkap, jenis_kelamin, jabatan } = req.body;
  if (!nama_lengkap || !jenis_kelamin || !jabatan) {
    return res.status(400).json({ message: 'Nama lengkap, jenis kelamin, dan jabatan wajib diisi.' });
  }
  if (!['LAKI_LAKI', 'PEREMPUAN'].includes(jenis_kelamin)) {
    return res.status(400).json({ message: 'Jenis kelamin harus LAKI_LAKI atau PEREMPUAN.' });
  }

  const foto = fileUrl(req.file);
  const { rows } = await pool.query(
    `UPDATE official SET
       nama_lengkap = $1,
       jenis_kelamin = $2,
       jabatan = $3,
       foto = COALESCE($4, foto)
     WHERE id = $5 AND event_kontingen_id = $6 RETURNING *`,
    [nama_lengkap, jenis_kelamin, jabatan, foto, req.params.officialId, ek.id]
  );
  if (rows.length === 0) return res.status(404).json({ message: 'Official tidak ditemukan.' });
  res.json({ official: rows[0] });
}

const asyncHandler = require('../middleware/asyncHandler');
module.exports = {
  list: asyncHandler(list),
  create: asyncHandler(create),
  update: asyncHandler(update),
  remove: asyncHandler(remove),
};