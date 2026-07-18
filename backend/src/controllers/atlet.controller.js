const pool = require('../config/db');
const { getOwnedEventKontingen } = require('../services/ownership.service');
const { klasifikasikanTanding, klasifikasikanUsiaSaja } = require('../services/klasifikasi.service');
const { hitungUlangTagihan, bisaUbahData } = require('../services/billing.service');
function fileUrl(file) { return file ? '/uploads/' + file.fieldname + '/' + file.filename : null; }

async function list(req, res) {
  const ek = await getOwnedEventKontingen(req.user.id, req.params.ekId);
  if (!ek) return res.status(404).json({ message: 'Data tidak ditemukan.' });
  const { rows } = await pool.query(
    "SELECT a.*, ku.nama AS kategori_usia_nama, kt.kode_kelas, kt.bb_min, kt.bb_max, kj.nama AS kategori_jurus_nama FROM atlet a LEFT JOIN kategori_usia ku ON ku.id = a.kategori_usia_id LEFT JOIN kelas_tanding kt ON kt.id = a.kelas_tanding_id LEFT JOIN kategori_jurus kj ON kj.id = a.kategori_jurus_id WHERE a.event_kontingen_id = $1 ORDER BY a.created_at ASC",
    [ek.id]
  );
  res.json({ atlet: rows });
}

async function create(req, res) {
  const ek = await getOwnedEventKontingen(req.user.id, req.params.ekId);
  if (!ek) return res.status(404).json({ message: 'Data tidak ditemukan.' });
  if (!(await bisaUbahData(ek.id))) return res.status(409).json({ message: 'Data atlet terkunci karena bukti transfer sudah diunggah.' });

  const { nama_lengkap, nik, jenis_kelamin, tempat_lahir, tanggal_lahir, tinggi_badan, berat_badan, no_telp, email, daftar, jenis_tanding_jurus, kategori_jurus_id } = req.body;
  if (!['PUTRA','PUTRI'].includes(jenis_kelamin)) return res.status(400).json({ message: 'Jenis kelamin tidak valid.' });
  if (!['TANDING','JURUS'].includes(jenis_tanding_jurus)) return res.status(400).json({ message: 'Jenis tanding/jurus tidak valid.' });

  const eventRow = await pool.query('SELECT tanggal_mulai FROM events WHERE id = $1', [ek.event_id]);
  const tanggalAcuan = eventRow.rows[0]?.tanggal_mulai || new Date().toISOString().slice(0,10);

  let kategoriUsiaId, kelasTandingId, kategoriJurusId = null;
  if (jenis_tanding_jurus === 'TANDING') {
    const hasil = await klasifikasikanTanding({ tanggalLahir: tanggal_lahir, tanggalAcuanEvent: tanggalAcuan, gender: jenis_kelamin, beratBadan: Number(berat_badan) });
    if (hasil.error) return res.status(422).json({ message: hasil.error });
    kategoriUsiaId = hasil.kategoriUsia.id;
    kelasTandingId = hasil.kelasTanding.id;
  } else {
    if (!kategori_jurus_id) return res.status(400).json({ message: 'kategori_jurus_id wajib untuk jurus.' });
    const hasil = await klasifikasikanUsiaSaja({ tanggalLahir: tanggal_lahir, tanggalAcuanEvent: tanggalAcuan });
    if (hasil.error) return res.status(422).json({ message: hasil.error });
    kategoriUsiaId = hasil.kategoriUsia.id;
    kategoriJurusId = Number(kategori_jurus_id);
  }

  const files = req.files || {};
  const { rows } = await pool.query(
    "INSERT INTO atlet (event_kontingen_id, nama_lengkap, nik, jenis_kelamin, tempat_lahir, tanggal_lahir, tinggi_badan, berat_badan, no_telp, email, pas_foto, kartu_keluarga, ktp, daftar, jenis_tanding_jurus, kategori_usia_id, kelas_tanding_id, kategori_jurus_id) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18) RETURNING *",
    [ek.id, nama_lengkap, nik, jenis_kelamin, tempat_lahir, tanggal_lahir, tinggi_badan, berat_badan, no_telp||null, email||null, fileUrl(files.pas_foto?.[0]), fileUrl(files.kartu_keluarga?.[0]), fileUrl(files.ktp?.[0]), daftar, jenis_tanding_jurus, kategoriUsiaId, kelasTandingId, kategoriJurusId]
  );
  await hitungUlangTagihan(ek.id);
  res.status(201).json({ atlet: rows[0] });
}

async function remove(req, res) {
  const ek = await getOwnedEventKontingen(req.user.id, req.params.ekId);
  if (!ek) return res.status(404).json({ message: 'Data tidak ditemukan.' });
  if (!(await bisaUbahData(ek.id))) return res.status(409).json({ message: 'Tidak bisa hapus, pembayaran terkunci.' });
  const del = await pool.query('DELETE FROM atlet WHERE id = $1 AND event_kontingen_id = $2 RETURNING id', [req.params.atletId, ek.id]);
  if (del.rows.length === 0) return res.status(404).json({ message: 'Atlet tidak ditemukan.' });
  await hitungUlangTagihan(ek.id);
  res.status(204).send();
}

const asyncHandler = require('../middleware/asyncHandler');
module.exports = {
  list: asyncHandler(list),
  create: asyncHandler(create),
  remove: asyncHandler(remove),
};
