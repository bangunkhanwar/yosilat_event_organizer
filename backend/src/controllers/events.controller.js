const pool = require('../config/db');

async function listPublik(req, res) {
  const { rows } = await pool.query("SELECT id, nama, slug, deskripsi, tanggal_mulai, tanggal_selesai, lokasi, file_proposal, biaya_tanding, biaya_jurus FROM events WHERE status = 'publish' ORDER BY tanggal_mulai ASC");
  res.json({ events: rows });
}
async function detailPublik(req, res) {
  const { rows } = await pool.query("SELECT id, nama, slug, deskripsi, tanggal_mulai, tanggal_selesai, lokasi, file_proposal, biaya_tanding, biaya_jurus FROM events WHERE slug = $1 AND status = 'publish'", [req.params.slug]);
  if (rows.length === 0) return res.status(404).json({ message: 'Event tidak ditemukan.' });
  res.json({ event: rows[0] });
}
function toSlug(nama) { return nama.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-'); }
async function listAdmin(req, res) {
  const { rows } = await pool.query('SELECT * FROM events ORDER BY created_at DESC');
  res.json({ events: rows });
}
async function create(req, res) {
  const { nama, deskripsi, tanggal_mulai, tanggal_selesai, lokasi, biaya_tanding, biaya_jurus, status } = req.body;
  if (!nama) return res.status(400).json({ message: 'Nama event wajib diisi.' });
  const slugDasar = toSlug(nama);
  let slug = slugDasar;
  let counter = 1;
  while (true) {
    const cek = await pool.query('SELECT 1 FROM events WHERE slug = $1', [slug]);
    if (cek.rows.length === 0) break;
    counter += 1;
    slug = slugDasar + '-' + counter;
  }
  const { rows } = await pool.query(
    "INSERT INTO events (nama, slug, deskripsi, tanggal_mulai, tanggal_selesai, lokasi, biaya_tanding, biaya_jurus, status) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,COALESCE($9,'draft')) RETURNING *",
    [nama, slug, deskripsi || null, tanggal_mulai || null, tanggal_selesai || null, lokasi || null, biaya_tanding || 0, biaya_jurus || 0, status]
  );
  res.status(201).json({ event: rows[0] });
}
async function update(req, res) {
  const { id } = req.params;
  const { nama, deskripsi, tanggal_mulai, tanggal_selesai, lokasi, biaya_tanding, biaya_jurus, status } = req.body;
  const { rows } = await pool.query(
    'UPDATE events SET nama = COALESCE($1, nama), deskripsi = COALESCE($2, deskripsi), tanggal_mulai = COALESCE($3, tanggal_mulai), tanggal_selesai = COALESCE($4, tanggal_selesai), lokasi = COALESCE($5, lokasi), biaya_tanding = COALESCE($6, biaya_tanding), biaya_jurus = COALESCE($7, biaya_jurus), status = COALESCE($8, status) WHERE id = $9 RETURNING *',
    [nama, deskripsi, tanggal_mulai, tanggal_selesai, lokasi, biaya_tanding, biaya_jurus, status, id]
  );
  if (rows.length === 0) return res.status(404).json({ message: 'Event tidak ditemukan.' });
  res.json({ event: rows[0] });
}
async function uploadProposalFile(req, res) {
  const { id } = req.params;
  if (!req.file) return res.status(400).json({ message: 'File proposal wajib diunggah.' });
  const relPath = '/uploads/proposal/' + req.file.filename;
  const { rows } = await pool.query('UPDATE events SET file_proposal = $1 WHERE id = $2 RETURNING *', [relPath, id]);
  if (rows.length === 0) return res.status(404).json({ message: 'Event tidak ditemukan.' });
  res.json({ event: rows[0] });
}
async function remove(req, res) {
  await pool.query('DELETE FROM events WHERE id = $1', [req.params.id]);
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
