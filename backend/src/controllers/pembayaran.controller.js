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

    if (setuju) {
      const nomor = 'KW-' + new Date().toISOString().slice(0, 10).replace(/-/g, '') + '-' + rows[0].id.replace(/-/g, '').slice(0, 8).toUpperCase();
      const kw = await client.query(
        'UPDATE pembayaran SET nomor_kwitansi = COALESCE(nomor_kwitansi, $1) WHERE id = $2 RETURNING nomor_kwitansi',
        [nomor, rows[0].id]
      );
      rows[0].nomor_kwitansi = kw.rows[0].nomor_kwitansi;
    } else {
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

function terbilang(n) {
  const angka = ['nol', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
  function parse(x) {
    x = Math.floor(Math.abs(x));
    let hasil = '';
    if (x < 12) hasil = angka[x];
    else if (x < 20) hasil = angka[x - 10] + ' belas';
    else if (x < 100) hasil = angka[Math.floor(x / 10)] + ' puluh' + (x % 10 ? ' ' + angka[x % 10] : '');
    else if (x < 200) hasil = 'seratus' + (x % 100 ? ' ' + parse(x % 100) : '');
    else if (x < 1000) hasil = angka[Math.floor(x / 100)] + ' ratus' + (x % 100 ? ' ' + parse(x % 100) : '');
    else if (x < 2000) hasil = 'seribu' + (x % 1000 ? ' ' + parse(x % 1000) : '');
    else if (x < 1000000) hasil = parse(Math.floor(x / 1000)) + ' ribu' + (x % 1000 ? ' ' + parse(x % 1000) : '');
    else if (x < 1000000000) hasil = parse(Math.floor(x / 1000000)) + ' juta' + (x % 1000000 ? ' ' + parse(x % 1000000) : '');
    else hasil = parse(Math.floor(x / 1000000000)) + ' milyar' + (x % 1000000000 ? ' ' + parse(x % 1000000000) : '');
    return hasil.replace(/\s+/g, ' ').trim();
  }
  const teks = parse(Math.round(n)) + ' rupiah';
  return teks.charAt(0).toUpperCase() + teks.slice(1);
}

const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

async function buildKwitansi(pembayaranId) {
  const head = await pool.query(
    `SELECT
       p.id, p.nomor_kwitansi, p.jumlah_tagihan, p.verified_at, p.status,
       e.nama AS event_nama, e.lokasi, e.tanggal_mulai, e.deskripsi,
       k.nama_kontingen,
       u.nama AS user_nama
     FROM pembayaran p
     JOIN event_kontingen ek ON ek.id = p.event_kontingen_id
     JOIN events e ON e.id = ek.event_id
     JOIN kontingen k ON k.id = ek.kontingen_id
     JOIN users u ON u.id = k.user_id
     WHERE p.id = $1`,
    [pembayaranId]
  );
  if (head.rows.length === 0) return null;
  const h = head.rows[0];

  const rincianRes = await pool.query(
    `SELECT label, SUM(1)::int AS jumlah, MAX(harga) AS harga_satuan, SUM(harga) AS subtotal
     FROM (
       SELECT a.id,
         CASE
           WHEN a.jenis_tanding_jurus = 'TANDING'
             THEN 'Pendaftaran Tanding - ' || COALESCE(kt.kode_kelas, '')
           WHEN a.jenis_tanding_jurus = 'JURUS'
             THEN 'Pendaftaran Jurus - ' || COALESCE((SELECT string_agg(kj.nama, ', ' ORDER BY kj.urutan) FROM atlet_jurus aj JOIN kategori_jurus kj ON kj.id = aj.kategori_jurus_id WHERE aj.atlet_id = a.id), '')
           ELSE 'Pendaftaran'
         END AS label,
         CASE
           WHEN a.jenis_tanding_jurus = 'TANDING'
             THEN COALESCE(eht.biaya, e.biaya_tanding, 0)
           WHEN a.jenis_tanding_jurus = 'JURUS'
             THEN (SELECT COALESCE(SUM(COALESCE(ehj.biaya, e.biaya_jurus, 0)), 0)
                   FROM atlet_jurus aj
                   LEFT JOIN event_harga_jurus ehj ON ehj.event_id = ek.event_id AND ehj.kategori_jurus_id = aj.kategori_jurus_id
                   WHERE aj.atlet_id = a.id)
           ELSE 0
         END AS harga
       FROM atlet a
       JOIN event_kontingen ek ON ek.id = a.event_kontingen_id
       JOIN events e ON e.id = ek.event_id
       LEFT JOIN kelas_tanding kt ON kt.id = a.kelas_tanding_id
       LEFT JOIN event_harga_tanding eht ON eht.event_id = ek.event_id AND eht.kelas_tanding_id = a.kelas_tanding_id
       WHERE a.pembayaran_id = $1
     ) t
     GROUP BY label
     ORDER BY label`,
    [pembayaranId]
  );

  const rincian = rincianRes.rows.map((r) => ({
    keterangan: r.label,
    jumlah: r.jumlah,
    harga_satuan: Number(r.harga_satuan),
    subtotal: Number(r.subtotal),
  }));
  const total = rincian.reduce((s, r) => s + r.subtotal, 0);

  const d = h.verified_at ? new Date(h.verified_at) : new Date();
  const tanggal = d.getDate() + ' ' + BULAN[d.getMonth()] + ' ' + d.getFullYear();
  const tahun = h.tanggal_mulai ? String(h.tanggal_mulai).slice(0, 4) : String(new Date().getFullYear());

  return {
    nomor_kwitansi: h.nomor_kwitansi,
    tanggal,
    kota: h.lokasi,
    terima_dari: h.user_nama || h.nama_kontingen,
    kontingen: h.nama_kontingen,
    event: { nama: h.event_nama, tahun, subjudul: h.deskripsi || '' },
    rincian,
    total,
    terbilang: terbilang(total),
  };
}

async function getKwitansiUser(req, res) {
  const cek = await pool.query(
    `SELECT p.id FROM pembayaran p
     JOIN event_kontingen ek ON ek.id = p.event_kontingen_id
     JOIN kontingen k ON k.id = ek.kontingen_id
     WHERE p.id = $1 AND k.user_id = $2`,
    [req.params.id, req.user.id]
  );
  if (cek.rows.length === 0) return res.status(404).json({ message: 'Kwitansi tidak ditemukan.' });
  const kwitansi = await buildKwitansi(req.params.id);
  if (!kwitansi) return res.status(404).json({ message: 'Kwitansi tidak ditemukan.' });
  res.json({ kwitansi });
}

async function getKwitansiAdmin(req, res) {
  const kwitansi = await buildKwitansi(req.params.id);
  if (!kwitansi) return res.status(404).json({ message: 'Kwitansi tidak ditemukan.' });
  res.json({ kwitansi });
}

const asyncHandler = require('../middleware/asyncHandler');
module.exports = {
  getMilikSaya: asyncHandler(getMilikSaya),
  buatTagihan: asyncHandler(buatTagihan),
  uploadBukti: asyncHandler(uploadBukti),
  hapusTagihan: asyncHandler(hapusTagihan),
  listAdmin: asyncHandler(listAdmin),
  verifikasi: asyncHandler(verifikasi),
  getKwitansiUser: asyncHandler(getKwitansiUser),
  getKwitansiAdmin: asyncHandler(getKwitansiAdmin),
};