const pool = require('../config/db');
const { getOwnedEventKontingen } = require('../services/ownership.service');
const { klasifikasikanTanding, klasifikasikanUsiaSaja } = require('../services/klasifikasi.service');
const { hitungUlangTagihan, bisaUbahData } = require('../services/billing.service');
function fileUrl(file) { return file ? '/uploads/' + file.fieldname + '/' + file.filename : null; }

async function list(req, res) {
  const ek = await getOwnedEventKontingen(req.user.id, req.params.ekId);
  if (!ek) return res.status(404).json({ message: 'Data tidak ditemukan.' });
  const { rows } = await pool.query(
    "SELECT a.*, ku.nama AS kategori_usia_nama, kt.kode_kelas, kt.bb_min, kt.bb_max, (SELECT string_agg(kj.nama, ', ' ORDER BY kj.urutan) FROM atlet_jurus aj JOIN kategori_jurus kj ON kj.id = aj.kategori_jurus_id WHERE aj.atlet_id = a.id) AS kategori_jurus_nama FROM atlet a LEFT JOIN kategori_usia ku ON ku.id = a.kategori_usia_id LEFT JOIN kelas_tanding kt ON kt.id = a.kelas_tanding_id WHERE a.event_kontingen_id = $1 ORDER BY a.created_at ASC",
    [ek.id]
  );
  res.json({ atlet: rows });
}

async function create(req, res) {
  const ek = await getOwnedEventKontingen(req.user.id, req.params.ekId);
  if (!ek) return res.status(404).json({ message: 'Data tidak ditemukan.' });

  const { nama_lengkap, nik, jenis_kelamin, tempat_lahir, tanggal_lahir, tinggi_badan, berat_badan, no_telp, email, daftar, jenis_tanding_jurus, kategori_jurus_id } = req.body;
  if (!['PUTRA','PUTRI'].includes(jenis_kelamin)) return res.status(400).json({ message: 'Jenis kelamin tidak valid.' });
  if (!['TANDING','JURUS'].includes(jenis_tanding_jurus)) return res.status(400).json({ message: 'Jenis tanding/jurus tidak valid.' });

  const eventRow = await pool.query('SELECT tanggal_mulai FROM events WHERE id = $1', [ek.event_id]);
  const tanggalAcuan = eventRow.rows[0]?.tanggal_mulai || new Date().toISOString().slice(0,10);

  let kategoriUsiaId, kelasTandingId, kategoriJurusId = null;
  let kategoriJurusIds = [];

  if (jenis_tanding_jurus === 'TANDING') {
    const hasil = await klasifikasikanTanding({ tanggalLahir: tanggal_lahir, tanggalAcuanEvent: tanggalAcuan, gender: jenis_kelamin, beratBadan: Number(berat_badan) });
    if (hasil.error) return res.status(422).json({ message: hasil.error });
    kategoriUsiaId = hasil.kategoriUsia.id;
    kelasTandingId = hasil.kelasTanding.id;
  } else {
    const raw = kategori_jurus_id;
    const list = Array.isArray(raw) ? raw : (raw ? [raw] : []);
    kategoriJurusIds = [...new Set(list.map(Number).filter((n) => Number.isInteger(n) && n > 0))];
    if (kategoriJurusIds.length === 0) return res.status(400).json({ message: 'Pilih minimal satu kategori jurus.' });
    const hasil = await klasifikasikanUsiaSaja({ tanggalLahir: tanggal_lahir, tanggalAcuanEvent: tanggalAcuan });
    if (hasil.error) return res.status(422).json({ message: hasil.error });
    kategoriUsiaId = hasil.kategoriUsia.id;
    kategoriJurusId = kategoriJurusIds[0]; // jurus utama (kompatibilitas kolom lama)
  }

  const files = req.files || {};
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      "INSERT INTO atlet (event_kontingen_id, nama_lengkap, nik, jenis_kelamin, tempat_lahir, tanggal_lahir, tinggi_badan, berat_badan, no_telp, email, pas_foto, kartu_keluarga, ktp, daftar, jenis_tanding_jurus, kategori_usia_id, kelas_tanding_id, kategori_jurus_id) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18) RETURNING *",
      [ek.id, nama_lengkap, nik, jenis_kelamin, tempat_lahir, tanggal_lahir, tinggi_badan, berat_badan, no_telp||null, email||null, fileUrl(files.pas_foto?.[0]), fileUrl(files.kartu_keluarga?.[0]), fileUrl(files.ktp?.[0]), daftar, jenis_tanding_jurus, kategoriUsiaId, kelasTandingId, kategoriJurusId]
    );
    const atlet = rows[0];
    if (jenis_tanding_jurus === 'JURUS') {
      for (const jId of kategoriJurusIds) {
        await client.query(
          'INSERT INTO atlet_jurus (atlet_id, kategori_jurus_id) VALUES ($1,$2) ON CONFLICT (atlet_id, kategori_jurus_id) DO NOTHING',
          [atlet.id, jId]
        );
      }
    }
    await client.query('COMMIT');
    await hitungUlangTagihan(ek.id);
    res.status(201).json({ atlet });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function remove(req, res) {
  const ek = await getOwnedEventKontingen(req.user.id, req.params.ekId);
  if (!ek) return res.status(404).json({ message: 'Data tidak ditemukan.' });
  if (!(await bisaUbahData(req.params.atletId))) return res.status(409).json({ message: 'Atlet ini sudah termasuk pembayaran yang terverifikasi, tidak bisa dihapus.' });
  const del = await pool.query('DELETE FROM atlet WHERE id = $1 AND event_kontingen_id = $2 RETURNING id', [req.params.atletId, ek.id]);
  if (del.rows.length === 0) return res.status(404).json({ message: 'Atlet tidak ditemukan.' });
  await hitungUlangTagihan(ek.id);
  res.status(204).send();
}

const asyncHandler = require('../middleware/asyncHandler');
module.exports = {
  list: asyncHandler(list),
  create: asyncHandler(create),
  update: asyncHandler(update),
  remove: asyncHandler(remove),
};

async function update(req, res) {
  const ek = await getOwnedEventKontingen(req.user.id, req.params.ekId);
  if (!ek) return res.status(404).json({ message: 'Data tidak ditemukan.' });

  const rawIds = req.body.atletIds;
  const ids = (Array.isArray(rawIds) ? rawIds : [rawIds]).filter(Boolean);
  if (ids.length === 0) return res.status(400).json({ message: 'ID atlet wajib.' });

  const { nama_lengkap, nik, jenis_kelamin, tempat_lahir, tanggal_lahir, tinggi_badan, berat_badan, no_telp, email, daftar } = req.body;
  if (!['PUTRA','PUTRI'].includes(jenis_kelamin)) return res.status(400).json({ message: 'Jenis kelamin tidak valid.' });

  const atletRows = [];
  for (const id of ids) {
    const cek = await pool.query(
      'SELECT id, jenis_tanding_jurus FROM atlet WHERE id = $1 AND event_kontingen_id = $2',
      [id, ek.id]
    );
    if (cek.rows.length === 0) return res.status(404).json({ message: 'Atlet tidak ditemukan.' });
    const tagihan = await pool.query(
      'SELECT p.status FROM pembayaran p JOIN atlet a ON a.pembayaran_id = p.id WHERE a.id = $1',
      [id]
    );

    if (tagihan.rows.length && tagihan.rows[0].status !== 'menunggu_pembayaran') {
      return res.status(409).json({
        message: 'Edit dikunci karena pembayaran menunggu konfirmasi atau sudah selesai.',
      });
    }
    atletRows.push(cek.rows[0]);
  }

  const eventRow = await pool.query('SELECT tanggal_mulai FROM events WHERE id = $1', [ek.event_id]);
  const tanggalAcuan = eventRow.rows[0]?.tanggal_mulai || new Date().toISOString().slice(0,10);

  const kategoriData = {};
  for (const row of atletRows) {
    if (row.jenis_tanding_jurus === 'TANDING') {
      const hasil = await klasifikasikanTanding({ tanggalLahir: tanggal_lahir, tanggalAcuanEvent: tanggalAcuan, gender: jenis_kelamin, beratBadan: Number(berat_badan) });
      if (hasil.error) return res.status(422).json({ message: hasil.error });
      kategoriData[row.id] = { kategoriUsiaId: hasil.kategoriUsia.id, kelasTandingId: hasil.kelasTanding.id };
    } else {
      const hasil = await klasifikasikanUsiaSaja({ tanggalLahir: tanggal_lahir, tanggalAcuanEvent: tanggalAcuan });
      if (hasil.error) return res.status(422).json({ message: hasil.error });
      kategoriData[row.id] = { kategoriUsiaId: hasil.kategoriUsia.id, kelasTandingId: null };
    }
  }

  const files = req.files || {};
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const updated = [];
    for (const id of ids) {
      const kd = kategoriData[id];
      const { rows } = await client.query(
        `UPDATE atlet SET
           nama_lengkap = $1, nik = $2, jenis_kelamin = $3, tempat_lahir = $4, tanggal_lahir = $5,
           tinggi_badan = $6, berat_badan = $7, no_telp = $8, email = $9, daftar = $10,
           kategori_usia_id = $11, kelas_tanding_id = $12,
           pas_foto = COALESCE($13, pas_foto),
           kartu_keluarga = COALESCE($14, kartu_keluarga),
           ktp = COALESCE($15, ktp)
         WHERE id = $16 AND event_kontingen_id = $17 RETURNING *`,
        [nama_lengkap, nik, jenis_kelamin, tempat_lahir, tanggal_lahir, tinggi_badan, berat_badan,
         no_telp || null, email || null, daftar,
         kd.kategoriUsiaId, kd.kelasTandingId,
         fileUrl(files.pas_foto?.[0]), fileUrl(files.kartu_keluarga?.[0]), fileUrl(files.ktp?.[0]),
         id, ek.id]
      );
      updated.push(rows[0]);
    }
    await client.query('COMMIT');
    await hitungUlangTagihan(ek.id);
    res.json({ atlet: updated });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
