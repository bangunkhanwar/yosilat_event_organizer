const pool = require('../config/db');
const {
  PERIODE_EVENT_SQL,
  siapkanPeriodeEvent,
} = require('../services/event-period.service');

async function listPublik(req, res) {
  const { rows } = await pool.query(
    `SELECT e.*, ${PERIODE_EVENT_SQL}
     FROM events e
     WHERE e.status IN ('publish', 'selesai')
     ORDER BY COALESCE(e.tanggal_selesai, e.tanggal_mulai) ASC NULLS LAST, e.nama ASC`
  );

  res.json({
    events: rows.filter((event) => !event.event_selesai),
    eventsSelesai: rows
      .filter((event) => event.event_selesai)
      .sort((a, b) =>
        (b.tanggal_selesai || b.tanggal_mulai || '').localeCompare(
          a.tanggal_selesai || a.tanggal_mulai || ''
        )
      ),
  });
}

async function detailPublik(req, res) {
  const { rows } = await pool.query(
    `SELECT e.*, ${PERIODE_EVENT_SQL}
     FROM events e
     WHERE e.slug = $1 AND e.status IN ('publish', 'selesai')`,
    [req.params.slug]
  );

  if (!rows.length) {
    return res.status(404).json({ message: 'Event tidak ditemukan.' });
  }

  res.json({ event: rows[0] });
}

function toSlug(nama) {
  return nama
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

async function listAdmin(req, res) {
  const { rows } = await pool.query(
    `SELECT e.*, ${PERIODE_EVENT_SQL}
     FROM events e
     ORDER BY e.created_at DESC`
  );

  res.json({ events: rows });
}

async function create(req, res) {
  const { nama, deskripsi, lokasi, biaya_tanding, biaya_jurus } = req.body;

  if (typeof nama !== 'string' || !nama.trim()) {
    return res.status(400).json({ message: 'Nama event wajib diisi.' });
  }

  const periode = siapkanPeriodeEvent(req.body);
  const slugDasar = toSlug(nama);

  let slug = slugDasar;
  let counter = 1;

  while (true) {
    const cek = await pool.query(
      'SELECT 1 FROM events WHERE slug = $1',
      [slug]
    );

    if (!cek.rows.length) break;

    counter += 1;
    slug = slugDasar + '-' + counter;
  }

  const { rows } = await pool.query(
    `INSERT INTO events (
      nama, slug, deskripsi, tanggal_mulai, tanggal_selesai,
      tanggal_penutupan_pendaftaran, lokasi, biaya_tanding, biaya_jurus, status
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
    [
      nama.trim(),
      slug,
      deskripsi || null,
      periode.tanggal_mulai,
      periode.tanggal_selesai,
      periode.tanggal_penutupan_pendaftaran,
      lokasi || null,
      biaya_tanding || 0,
      biaya_jurus || 0,
      periode.status,
    ]
  );

  res.status(201).json({ event: rows[0] });
}

async function update(req, res) {
  const { rows: existing } = await pool.query(
    'SELECT * FROM events WHERE id = $1',
    [req.params.id]
  );

  if (!existing.length) {
    return res.status(404).json({ message: 'Event tidak ditemukan.' });
  }

  const { nama, deskripsi, lokasi, biaya_tanding, biaya_jurus } = req.body;

  if (
    nama !== undefined
    && (typeof nama !== 'string' || !nama.trim())
  ) {
    return res.status(400).json({ message: 'Nama event wajib diisi.' });
  }

  const periode = siapkanPeriodeEvent(req.body, existing[0]);

  const { rows } = await pool.query(
    `UPDATE events SET
      nama = COALESCE($1, nama),
      deskripsi = COALESCE($2, deskripsi),
      tanggal_mulai = $3,
      tanggal_selesai = $4,
      tanggal_penutupan_pendaftaran = $5,
      lokasi = COALESCE($6, lokasi),
      biaya_tanding = COALESCE($7, biaya_tanding),
      biaya_jurus = COALESCE($8, biaya_jurus),
      status = $9
     WHERE id = $10 RETURNING *`,
    [
      nama?.trim(),
      deskripsi,
      periode.tanggal_mulai,
      periode.tanggal_selesai,
      periode.tanggal_penutupan_pendaftaran,
      lokasi,
      biaya_tanding,
      biaya_jurus,
      periode.status,
      req.params.id,
    ]
  );

  if (!rows.length) {
    return res.status(404).json({ message: 'Event tidak ditemukan.' });
  }

  res.json({ event: rows[0] });
}

async function uploadProposalFile(req, res) {
  const { id } = req.params;

  if (!req.file) {
    return res.status(400).json({
      message: 'File proposal wajib diunggah.',
    });
  }

  const relPath = '/uploads/proposal/' + req.file.filename;

  const { rows } = await pool.query(
    'UPDATE events SET file_proposal = $1 WHERE id = $2 RETURNING *',
    [relPath, id]
  );

  if (!rows.length) {
    return res.status(404).json({ message: 'Event tidak ditemukan.' });
  }

  res.json({ event: rows[0] });
}

async function remove(req, res) {
  await pool.query(
    'DELETE FROM events WHERE id = $1',
    [req.params.id]
  );

  res.status(204).send();
}

const asyncHandler = require('../middleware/asyncHandler');

module.exports = {
  listPublik: asyncHandler(listPublik),
  detailPublik: asyncHandler(detailPublik),
  listAdmin: asyncHandler(listAdmin),
  create: asyncHandler(create),
  update: asyncHandler(update),
  uploadProposalFile: asyncHandler(uploadProposalFile),
  remove: asyncHandler(remove),
};