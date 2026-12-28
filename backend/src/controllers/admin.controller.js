const pool = require('../config/db');
const {
  klasifikasikanTanding,
  klasifikasikanUsiaSaja,
} = require('../services/klasifikasi.service');

async function siapkanAtletAdmin(req) {
  const gagal = (status, message) => {
    throw Object.assign(new Error(message), { status });
  };

  let current = null;
  if (req.params.id) {
    const result = await pool.query('SELECT * FROM atlet WHERE id = $1', [req.params.id]);
    current = result.rows[0];
    if (!current) gagal(404, 'Atlet tidak ditemukan.');
  }

  const data = { ...current, ...req.body };
  data.event_kontingen_id = current?.event_kontingen_id || data.event_kontingen_id;
  if (!data.event_kontingen_id) gagal(400, 'Pilih kontingen peserta event.');
  if (!['PUTRA', 'PUTRI'].includes(data.jenis_kelamin)) gagal(400, 'Jenis kelamin tidak valid.');
  if (!['PEMULA', 'PRESTASI'].includes(data.daftar)) gagal(400, 'Kategori daftar tidak valid.');
  if (!['TANDING', 'JURUS'].includes(data.jenis_tanding_jurus)) gagal(400, 'Pilih Tanding atau Jurus.');

  const event = await pool.query(
    'SELECT e.tanggal_mulai FROM event_kontingen ek JOIN events e ON e.id = ek.event_id WHERE ek.id = $1',
    [data.event_kontingen_id]
  );
  if (!event.rows.length) gagal(404, 'Kontingen peserta event tidak ditemukan.');

  const params = {
    tanggalLahir: data.tanggal_lahir,
    tanggalAcuanEvent: event.rows[0].tanggal_mulai || new Date().toISOString().slice(0, 10),
    gender: data.jenis_kelamin,
    beratBadan: Number(data.berat_badan),
  };
  const tanding = data.jenis_tanding_jurus === 'TANDING';
  const hasil = tanding
    ? await klasifikasikanTanding(params)
    : await klasifikasikanUsiaSaja(params);
  if (hasil.error) gagal(422, hasil.error);

  data.kategori_usia_id = hasil.kategoriUsia.id;
  data.kelas_tanding_id = tanding ? hasil.kelasTanding.id : null;

  if (
    req.body.kategori_usia_id
    && Number(req.body.kategori_usia_id) !== data.kategori_usia_id
  ) {
    gagal(422, `Kategori usia harus ${hasil.kategoriUsia.nama}, sesuai tanggal lahir dan tanggal event.`);
  }

  if (tanding && req.body.kelas_tanding_id) {
    const id = Number(req.body.kelas_tanding_id);
    if (!Number.isInteger(id) || id < 1) {
      gagal(400, 'Kelas tanding tidak valid.');
    }

    const result = await pool.query(
      'SELECT * FROM kelas_tanding WHERE id = $1',
      [id]
    );
    const kelas = result.rows[0];

    if (
      !kelas
      || kelas.kategori_usia_id !== data.kategori_usia_id
      || kelas.gender !== data.jenis_kelamin
      || !Number.isFinite(params.beratBadan)
      || params.beratBadan < Number(kelas.bb_min)
      || params.beratBadan > Number(kelas.bb_max)
    ) {
      gagal(422, 'Kelas tanding harus sesuai kategori usia, jenis kelamin, dan berat badan.');
    }
    data.kelas_tanding_id = kelas.id;
  }

  let jurus = req.body.kategori_jurus_id;
  if (!tanding && jurus === undefined && current?.jenis_tanding_jurus === 'JURUS') {
    const result = await pool.query(
      'SELECT kategori_jurus_id FROM atlet_jurus WHERE atlet_id = $1',
      [current.id]
    );
    jurus = result.rows.length
      ? result.rows.map((row) => row.kategori_jurus_id)
      : current.kategori_jurus_id;
  }

  const list = Array.isArray(jurus) ? jurus : (jurus ? [jurus] : []);
  data.kategori_jurus_id = tanding
    ? []
    : [...new Set(list.map(Number).filter((id) => Number.isInteger(id) && id > 0))];

  if (!tanding && !data.kategori_jurus_id.length) {
    gagal(400, 'Pilih minimal satu kategori jurus.');
  }

  return data;
}
const { buatWorkbookAtletEvent, buatWorkbookAtletEventTemplate } = require('../services/export.service');
const { hitungUlangTagihan } = require('../services/billing.service');

/** GET /api/admin/events/:eventId/kontingen - daftar kontingen peserta sebuah event */
async function listKontingenPerEvent(req, res) {
  const { rows } = await pool.query(
    `SELECT ek.id AS event_kontingen_id, ek.status, ek.created_at,
            k.nama_kontingen, k.no_telp, k.alamat,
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
     JOIN kontingen k ON k.id = ek.kontingen_id
     WHERE ek.event_id = $1
     ORDER BY k.nama_kontingen ASC`,
    [req.params.eventId]
  );
  res.json({ kontingen: rows });
}

/** GET /api/admin/event-kontingen/:id - detail lengkap satu kontingen (untuk dilihat admin) */
async function detailEventKontingen(req, res) {
  const { id } = req.params;

  const ekRes = await pool.query(
    `SELECT ek.*, k.nama_kontingen, k.no_telp, k.alamat, e.nama AS event_nama
     FROM event_kontingen ek
     JOIN kontingen k ON k.id = ek.kontingen_id
     JOIN events e ON e.id = ek.event_id
     WHERE ek.id = $1`,
    [id]
  );
  if (ekRes.rows.length === 0) return res.status(404).json({ message: 'Data tidak ditemukan.' });

  const atletRes = await pool.query(
    `SELECT a.*, ku.nama AS kategori_usia_nama, kt.kode_kelas,
            (SELECT string_agg(kj.nama, ', ' ORDER BY kj.urutan)
             FROM atlet_jurus aj
             JOIN kategori_jurus kj ON kj.id = aj.kategori_jurus_id
             WHERE aj.atlet_id = a.id) AS kategori_jurus_nama,
            (SELECT array_agg(aj.kategori_jurus_id ORDER BY kj.urutan)
             FROM atlet_jurus aj
             JOIN kategori_jurus kj ON kj.id = aj.kategori_jurus_id
             WHERE aj.atlet_id = a.id) AS kategori_jurus_ids
     FROM atlet a
     LEFT JOIN kategori_usia ku ON ku.id = a.kategori_usia_id
     LEFT JOIN kelas_tanding kt ON kt.id = a.kelas_tanding_id
     WHERE a.event_kontingen_id = $1 ORDER BY a.created_at ASC`,
    [id]
  );

  const officialRes = await pool.query(
    'SELECT * FROM official WHERE event_kontingen_id = $1',
    [id]
  );

  const pembayaranRes = await pool.query(
    'SELECT * FROM pembayaran WHERE event_kontingen_id = $1 ORDER BY created_at DESC',
    [id]
  );

  return res.json({
    eventKontingen: ekRes.rows[0],
    atlet: atletRes.rows,
    official: officialRes.rows,
    pembayaran: pembayaranRes.rows
  });
}

/** PUT /api/admin/atlet/:id/nomor - set nomor pertandingan */
async function setNomorPertandingan(req, res) {
  const { nomor_pertandingan } = req.body;
  if (!nomor_pertandingan) return res.status(400).json({ message: 'nomor_pertandingan wajib diisi.' });

  const { rows } = await pool.query(
    'UPDATE atlet SET nomor_pertandingan = $1 WHERE id = $2 RETURNING *',
    [nomor_pertandingan, req.params.id]
  );
  if (rows.length === 0) return res.status(404).json({ message: 'Atlet tidak ditemukan.' });
  res.json({ atlet: rows[0] });
}

/** PUT /api/admin/atlet/:id/verifikasi - admin tandai data atlet valid/ditolak */
async function verifikasiAtlet(req, res) {
  const { status_verifikasi, catatan_verifikasi } = req.body;
  if (!['pending', 'valid', 'ditolak'].includes(status_verifikasi)) {
    return res.status(400).json({ message: 'status_verifikasi harus pending, valid, atau ditolak.' });
  }
  const { rows } = await pool.query(
    'UPDATE atlet SET status_verifikasi = $1, catatan_verifikasi = $2 WHERE id = $3 RETURNING *',
    [status_verifikasi, catatan_verifikasi || null, req.params.id]
  );
  if (rows.length === 0) return res.status(404).json({ message: 'Atlet tidak ditemukan.' });
  res.json({ atlet: rows[0] });
}

/** GET /api/admin/events/:id/export - unduh data atlet event dalam bentuk Excel */
async function exportEventExcel(req, res) {
  const hasil = await buatWorkbookAtletEvent(req.params.id);
  if (!hasil) return res.status(404).json({ message: 'Event tidak ditemukan.' });

  const namaFile = `data-atlet-${hasil.namaEvent.replace(/\s+/g, '-').toLowerCase()}.xlsx`;
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="${namaFile}"`);

  await hasil.workbook.xlsx.write(res);
  res.end();
}

/** GET /api/admin/events/:id/export-template - unduh template import */
async function exportEventExcelTemplate(req, res) {
  const hasil = await buatWorkbookAtletEventTemplate(req.params.id);
  if (!hasil) return res.status(404).json({ message: 'Event tidak ditemukan.' });

  const namaFile = `template-import-${hasil.namaEvent.replace(/\s+/g, '-').toLowerCase()}.xlsx`;
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="${namaFile}"`);

  await hasil.workbook.xlsx.write(res);
  res.end();
}

/** GET /api/admin/events/:eventId/rekap - rekap pendaftaran */
async function rekapEvent(req, res) {
  const { eventId } = req.params;

  const ringkas = await pool.query(
    `SELECT
       (SELECT COUNT(*) FROM event_kontingen WHERE event_id = $1) AS jumlah_kontingen,
       (SELECT COUNT(*) FROM atlet a JOIN event_kontingen ek ON ek.id = a.event_kontingen_id WHERE ek.event_id = $1) AS jumlah_atlet,
       (SELECT COUNT(*) FROM atlet a JOIN event_kontingen ek ON ek.id = a.event_kontingen_id WHERE ek.event_id = $1 AND a.jenis_tanding_jurus = 'TANDING') AS jumlah_tanding,
       (SELECT COUNT(*) FROM atlet a JOIN event_kontingen ek ON ek.id = a.event_kontingen_id WHERE ek.event_id = $1 AND a.jenis_tanding_jurus = 'JURUS') AS jumlah_jurus,
       (SELECT COUNT(*) FROM official o JOIN event_kontingen ek ON ek.id = o.event_kontingen_id WHERE ek.event_id = $1) AS jumlah_official,
       (SELECT COUNT(*) FROM atlet a JOIN event_kontingen ek ON ek.id = a.event_kontingen_id WHERE ek.event_id = $1 AND a.pembayaran_id IS NULL) AS jumlah_atlet_belum_bayar,
       (SELECT COALESCE(SUM(p.jumlah_tagihan),0) FROM pembayaran p JOIN event_kontingen ek ON ek.id = p.event_kontingen_id WHERE ek.event_id = $1 AND p.status <> 'ditolak') AS total_biaya,
       (SELECT COUNT(*) FROM pembayaran p JOIN event_kontingen ek ON ek.id = p.event_kontingen_id WHERE ek.event_id = $1 AND p.status = 'selesai') AS kwitansi_selesai,
       (SELECT COUNT(*) FROM pembayaran p JOIN event_kontingen ek ON ek.id = p.event_kontingen_id WHERE ek.event_id = $1 AND p.status = 'menunggu_konfirmasi') AS kwitansi_konfirmasi,
       (SELECT COUNT(*) FROM pembayaran p JOIN event_kontingen ek ON ek.id = p.event_kontingen_id WHERE ek.event_id = $1 AND p.status = 'menunggu_pembayaran') AS kwitansi_pending,
       (SELECT COUNT(*) FROM pembayaran p JOIN event_kontingen ek ON ek.id = p.event_kontingen_id WHERE ek.event_id = $1 AND p.status = 'ditolak') AS kwitansi_ditolak
     `,
    [eventId]
  );

  const kategoriUsia = await pool.query(
    `SELECT ku.nama, COUNT(*)::int AS jumlah
     FROM atlet a
     JOIN event_kontingen ek ON ek.id = a.event_kontingen_id
     JOIN kategori_usia ku ON ku.id = a.kategori_usia_id
     WHERE ek.event_id = $1
     GROUP BY ku.nama, ku.urutan
     ORDER BY ku.urutan`,
    [eventId]
  );

  const kategoriJurus = await pool.query(
    `SELECT kj.nama, COUNT(*)::int AS jumlah
     FROM atlet_jurus aj
     JOIN atlet a ON a.id = aj.atlet_id
     JOIN event_kontingen ek ON ek.id = a.event_kontingen_id
     JOIN kategori_jurus kj ON kj.id = aj.kategori_jurus_id
     WHERE ek.event_id = $1
     GROUP BY kj.nama, kj.urutan
     ORDER BY kj.urutan`,
    [eventId]
  );

  const kelasTanding = await pool.query(
    `SELECT kt.kode_kelas, kt.gender, COUNT(*)::int AS jumlah
     FROM atlet a
     JOIN event_kontingen ek ON ek.id = a.event_kontingen_id
     JOIN kelas_tanding kt ON kt.id = a.kelas_tanding_id
     WHERE ek.event_id = $1 AND a.jenis_tanding_jurus = 'TANDING'
     GROUP BY kt.kode_kelas, kt.gender, kt.urutan
     ORDER BY kt.urutan`,
    [eventId]
  );

  const kontingen = await pool.query(
    `SELECT k.nama_kontingen,
            (SELECT COUNT(*) FROM atlet a WHERE a.event_kontingen_id = ek.id) AS jumlah_atlet,
            (SELECT COUNT(*) FROM official o WHERE o.event_kontingen_id = ek.id) AS jumlah_official,
            (SELECT COUNT(*) FROM atlet a WHERE a.event_kontingen_id = ek.id AND a.pembayaran_id IS NULL) AS belum_bayar,
            (SELECT COALESCE(SUM(p.jumlah_tagihan),0) FROM pembayaran p WHERE p.event_kontingen_id = ek.id AND p.status <> 'ditolak') AS total_biaya,
            (SELECT COUNT(*) FROM pembayaran p WHERE p.event_kontingen_id = ek.id AND p.status = 'selesai') AS kwitansi_selesai,
            (SELECT COUNT(*) FROM pembayaran p WHERE p.event_kontingen_id = ek.id) AS jumlah_kwitansi
     FROM event_kontingen ek
     JOIN kontingen k ON k.id = ek.kontingen_id
     WHERE ek.event_id = $1
     ORDER BY k.nama_kontingen ASC`,
    [eventId]
  );

  res.json({
    ringkasan: ringkas.rows[0],
    kategoriUsia: kategoriUsia.rows,
    kategoriJurus: kategoriJurus.rows,
    kelasTanding: kelasTanding.rows,
    kontingen: kontingen.rows,
  });
}

// ---------- MASTER DATA (read-only untuk versi ini) ----------

async function listKategoriUsia(req, res) {
  const { rows } = await pool.query('SELECT * FROM kategori_usia ORDER BY urutan ASC');
  res.json({ kategoriUsia: rows });
}

async function listKategoriJurus(req, res) {
  const { rows } = await pool.query('SELECT id, nama, urutan, biaya FROM kategori_jurus ORDER BY urutan ASC');
  res.json({ kategoriJurus: rows });
}

async function listKelasTanding(req, res) {
  const { kategori_usia_id, gender } = req.query;
  const kondisi = [];
  const params = [];
  if (kategori_usia_id) {
    params.push(kategori_usia_id);
    kondisi.push(`kategori_usia_id = $${params.length}`);
  }
  if (gender) {
    params.push(gender);
    kondisi.push(`gender = $${params.length}`);
  }
  const where = kondisi.length ? `WHERE ${kondisi.join(' AND ')}` : '';
  const { rows } = await pool.query(
    `SELECT id, kategori_usia_id, gender, kode_kelas, urutan, bb_min, bb_max, biaya
     FROM kelas_tanding ${where}
     ORDER BY kategori_usia_id, gender, urutan ASC`,
    params
  );
  res.json({ kelasTanding: rows });
}

// ========== MASTER JURUS PER EVENT ==========

async function hitungUlangSemuaTagihanEvent(eventId) {
  const { rows } = await pool.query(
    'SELECT id FROM event_kontingen WHERE event_id = $1',
    [eventId]
  );

  for (const row of rows) {
    await hitungUlangTagihan(row.id);
  }
}

async function listKategoriJurusPerEvent(req, res) {
  const { eventId } = req.params;

  const eventRes = await pool.query(
    'SELECT id, nama, biaya_jurus FROM events WHERE id = $1',
    [eventId]
  );

  if (eventRes.rows.length === 0) {
    return res.status(404).json({
      message: 'Event tidak ditemukan.',
    });
  }

  const { rows } = await pool.query(
    `SELECT
       $1::uuid AS event_id,
       kj.id,
       kj.nama,
       kj.urutan,
       kj.biaya AS biaya_master,
       ehj.biaya AS biaya_event,
       COALESCE(
         ehj.biaya,
         $2::numeric,
         0
       ) AS biaya_efektif,
       CASE
         WHEN ehj.id IS NULL
           THEN 'default_event'
         ELSE 'khusus_event'
       END AS sumber_biaya
     FROM kategori_jurus kj
     LEFT JOIN event_harga_jurus ehj
       ON ehj.event_id = $1
      AND ehj.kategori_jurus_id = kj.id
     ORDER BY
       kj.urutan ASC,
       kj.id ASC`,
    [
      eventId,
      eventRes.rows[0].biaya_jurus,
    ]
  );

  return res.json({
    event: eventRes.rows[0],
    kategoriJurus: rows,
  });
}

async function updateKategoriJurus(req, res) {
  const id = Number(req.params.id);

  if (
    !Number.isInteger(id) ||
    id <= 0
  ) {
    return res.status(400).json({
      message: 'ID kategori jurus tidak valid.',
    });
  }

  const currentRes = await pool.query(
    `SELECT
       id,
       nama,
       urutan,
       biaya
     FROM kategori_jurus
     WHERE id = $1`,
    [id]
  );

  if (currentRes.rows.length === 0) {
    return res.status(404).json({
      message: 'Kategori jurus tidak ditemukan.',
    });
  }

  const current = currentRes.rows[0];

  const nama =
    req.body.nama !== undefined
      ? String(req.body.nama).trim()
      : current.nama;

  const urutan =
    req.body.urutan !== undefined
      ? Number(req.body.urutan)
      : Number(current.urutan);

  if (!nama) {
    return res.status(400).json({
      message: 'Nama kategori jurus wajib diisi.',
    });
  }

  if (
    !Number.isInteger(urutan) ||
    urutan <= 0
  ) {
    return res.status(400).json({
      message:
        'Urutan harus berupa angka bulat lebih dari 0.',
    });
  }

  const duplikat = await pool.query(
    `SELECT id
     FROM kategori_jurus
     WHERE LOWER(nama) = LOWER($1)
       AND id <> $2
     LIMIT 1`,
    [
      nama,
      id,
    ]
  );

  if (duplikat.rows.length > 0) {
    return res.status(409).json({
      message:
        'Nama kategori jurus sudah digunakan.',
    });
  }

  const { rows } = await pool.query(
    `UPDATE kategori_jurus
     SET
       nama = $1,
       urutan = $2
     WHERE id = $3
     RETURNING
       id,
       nama,
       urutan,
       biaya`,
    [
      nama,
      urutan,
      id,
    ]
  );

  return res.json({
    kategoriJurus: rows[0],
  });
}

async function createKategoriJurus(req, res) {
  const nama = String(req.body.nama || '').trim();
  const urutan = Number(req.body.urutan);

  if (!nama) {
    return res.status(400).json({ message: 'Nama kategori jurus wajib diisi.' });
  }
  if (!Number.isInteger(urutan) || urutan <= 0) {
    return res.status(400).json({ message: 'Urutan harus berupa angka bulat lebih dari 0.' });
  }

  const duplikat = await pool.query(
    'SELECT id FROM kategori_jurus WHERE LOWER(nama) = LOWER($1) LIMIT 1',
    [nama]
  );
  if (duplikat.rows.length > 0) {
    return res.status(409).json({ message: 'Nama kategori jurus sudah digunakan.' });
  }

  const { rows } = await pool.query(
    'INSERT INTO kategori_jurus (nama, urutan) VALUES ($1,$2) RETURNING id, nama, urutan, biaya',
    [nama, urutan]
  );
  res.status(201).json({ kategoriJurus: rows[0] });
}

async function deleteKategoriJurus(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: 'ID kategori jurus tidak valid.' });
  }

  const pakai = await pool.query(
    'SELECT COUNT(*)::int AS total FROM atlet WHERE kategori_jurus_id = $1',
    [id]
  );
  if (Number(pakai.rows[0]?.total || 0) > 0) {
    return res.status(409).json({ message: 'Kategori jurus masih dipakai oleh atlet, tidak bisa dihapus.' });
  }

  const del = await pool.query('DELETE FROM kategori_jurus WHERE id = $1 RETURNING id', [id]);
  if (del.rows.length === 0) return res.status(404).json({ message: 'Kategori jurus tidak ditemukan.' });
  res.status(204).send();
}

async function setHargaKategoriJurusEvent(req, res) {
  const { eventId } = req.params;

  const kategoriJurusId =
    Number(req.params.id);

  const biayaRaw =
    req.body.biaya;

  if (
    !Number.isInteger(kategoriJurusId) ||
    kategoriJurusId <= 0
  ) {
    return res.status(400).json({
      message:
        'ID kategori jurus tidak valid.',
    });
  }

  if (
    biayaRaw === undefined ||
    biayaRaw === null ||
    String(biayaRaw).trim() === ''
  ) {
    return res.status(400).json({
      message: 'Biaya wajib diisi.',
    });
  }

  const biaya = Number(biayaRaw);

  if (
    !Number.isFinite(biaya) ||
    biaya < 0
  ) {
    return res.status(400).json({
      message:
        'Biaya harus berupa angka 0 atau lebih.',
    });
  }

  const eventRes = await pool.query(
    'SELECT id FROM events WHERE id = $1',
    [eventId]
  );

  if (eventRes.rows.length === 0) {
    return res.status(404).json({
      message: 'Event tidak ditemukan.',
    });
  }

  const masterRes = await pool.query(
    `SELECT id
     FROM kategori_jurus
     WHERE id = $1`,
    [kategoriJurusId]
  );

  if (masterRes.rows.length === 0) {
    return res.status(404).json({
      message:
        'Kategori jurus tidak ditemukan.',
    });
  }

  const { rows } = await pool.query(
    `INSERT INTO event_harga_jurus (
       event_id,
       kategori_jurus_id,
       biaya
     )
     VALUES ($1, $2, $3)

     ON CONFLICT (
       event_id,
       kategori_jurus_id
     )

     DO UPDATE SET
       biaya = EXCLUDED.biaya

     RETURNING
       id,
       event_id,
       kategori_jurus_id,
       biaya,
       created_at,
       updated_at`,
    [
      eventId,
      kategoriJurusId,
      biaya,
    ]
  );

  await hitungUlangSemuaTagihanEvent(
    eventId
  );

  return res.json({
    hargaJurus: rows[0],
  });
}

async function hapusHargaKategoriJurusEvent(
  req,
  res
) {
  const { eventId } = req.params;

  const kategoriJurusId =
    Number(req.params.id);

  if (
    !Number.isInteger(kategoriJurusId) ||
    kategoriJurusId <= 0
  ) {
    return res.status(400).json({
      message:
        'ID kategori jurus tidak valid.',
    });
  }

  const deleted = await pool.query(
    `DELETE FROM event_harga_jurus
     WHERE event_id = $1
       AND kategori_jurus_id = $2
     RETURNING id`,
    [
      eventId,
      kategoriJurusId,
    ]
  );

  if (deleted.rows.length === 0) {
    return res.status(404).json({
      message:
        'Harga khusus jurus untuk event ini tidak ditemukan.',
    });
  }

  await hitungUlangSemuaTagihanEvent(
    eventId
  );

  return res.json({
    message:
      'Harga khusus jurus dihapus. Harga kembali mengikuti default event.',
  });
}

// ========== MASTER TANDING PER EVENT ==========

async function listKelasTandingPerEvent(req, res) {
  const { eventId } = req.params;

  const eventRes = await pool.query(
    `SELECT
       id,
       nama,
       biaya_tanding
     FROM events
     WHERE id = $1`,
    [eventId]
  );

  if (eventRes.rows.length === 0) {
    return res.status(404).json({
      message: 'Event tidak ditemukan.',
    });
  }

  const { kategori_usia_id, gender } = req.query;

  const kondisi = [];
  const params = [
    eventId,
    eventRes.rows[0].biaya_tanding,
  ];

  if (kategori_usia_id) {
    params.push(kategori_usia_id);
    kondisi.push(
      `kt.kategori_usia_id = $${params.length}`
    );
  }

  if (gender) {
    const genderUpper =
      String(gender).trim().toUpperCase();

    if (!['PUTRA', 'PUTRI'].includes(genderUpper)) {
      return res.status(400).json({
        message: 'Gender harus PUTRA atau PUTRI.',
      });
    }

    params.push(genderUpper);
    kondisi.push(
      `kt.gender = $${params.length}`
    );
  }

  const where =
    kondisi.length > 0
      ? `WHERE ${kondisi.join(' AND ')}`
      : '';

  const { rows } = await pool.query(
    `SELECT
       $1::uuid AS event_id,
       kt.id,
       kt.kategori_usia_id,
       ku.nama AS kategori_usia_nama,
       kt.gender,
       kt.kode_kelas,
       kt.urutan,
       kt.bb_min,
       kt.bb_max,
       kt.biaya AS biaya_master,
       eht.biaya AS biaya_event,

       COALESCE(
         eht.biaya,
         $2::numeric,
         0
       ) AS biaya_efektif,

       CASE
         WHEN eht.id IS NULL
           THEN 'default_event'
         ELSE 'khusus_event'
       END AS sumber_biaya

     FROM kelas_tanding kt

     JOIN kategori_usia ku
       ON ku.id = kt.kategori_usia_id

     LEFT JOIN event_harga_tanding eht
       ON eht.event_id = $1
      AND eht.kelas_tanding_id = kt.id

     ${where}

     ORDER BY
       ku.urutan ASC,
       kt.gender ASC,
       kt.urutan ASC,
       kt.id ASC`,
    params
  );

  return res.json({
    event: eventRes.rows[0],
    kelasTanding: rows,
  });
}

async function updateKelasTanding(req, res) {
  const id = Number(req.params.id);

  if (
    !Number.isInteger(id) ||
    id <= 0
  ) {
    return res.status(400).json({
      message: 'ID kelas tanding tidak valid.',
    });
  }

  const currentRes = await pool.query(
    `SELECT
       id,
       kategori_usia_id,
       gender,
       kode_kelas,
       urutan,
       bb_min,
       bb_max,
       biaya
     FROM kelas_tanding
     WHERE id = $1`,
    [id]
  );

  if (currentRes.rows.length === 0) {
    return res.status(404).json({
      message: 'Kelas tanding tidak ditemukan.',
    });
  }

  const current = currentRes.rows[0];

  const kategoriUsiaId =
    req.body.kategori_usia_id !== undefined
      ? Number(req.body.kategori_usia_id)
      : Number(current.kategori_usia_id);

  const gender =
    req.body.gender !== undefined
      ? String(req.body.gender)
          .trim()
          .toUpperCase()
      : current.gender;

  const kodeKelas =
    req.body.kode_kelas !== undefined
      ? String(req.body.kode_kelas).trim()
      : current.kode_kelas;

  const urutan =
    req.body.urutan !== undefined
      ? Number(req.body.urutan)
      : Number(current.urutan);

  const bbMin =
    req.body.bb_min !== undefined
      ? Number(req.body.bb_min)
      : Number(current.bb_min);

  const bbMax =
    req.body.bb_max !== undefined
      ? Number(req.body.bb_max)
      : Number(current.bb_max);

  if (
    !Number.isInteger(kategoriUsiaId) ||
    kategoriUsiaId <= 0
  ) {
    return res.status(400).json({
      message: 'Kategori usia tidak valid.',
    });
  }

  if (!['PUTRA', 'PUTRI'].includes(gender)) {
    return res.status(400).json({
      message: 'Gender harus PUTRA atau PUTRI.',
    });
  }

  if (!kodeKelas) {
    return res.status(400).json({
      message: 'Kode kelas wajib diisi.',
    });
  }

  if (
    !Number.isInteger(urutan) ||
    urutan <= 0
  ) {
    return res.status(400).json({
      message:
        'Urutan harus berupa angka bulat lebih dari 0.',
    });
  }

  if (
    !Number.isFinite(bbMin) ||
    !Number.isFinite(bbMax) ||
    bbMin < 0 ||
    bbMax <= bbMin
  ) {
    return res.status(400).json({
      message:
        'Rentang berat badan tidak valid. BB maksimum harus lebih besar dari BB minimum.',
    });
  }

  const kategoriUsiaRes = await pool.query(
    `SELECT id
     FROM kategori_usia
     WHERE id = $1`,
    [kategoriUsiaId]
  );

  if (kategoriUsiaRes.rows.length === 0) {
    return res.status(400).json({
      message: 'Kategori usia tidak ditemukan.',
    });
  }

  // Cegah kode kelas ganda pada kategori usia + gender sama.
  const duplikatKode = await pool.query(
    `SELECT id
     FROM kelas_tanding
     WHERE kategori_usia_id = $1
       AND gender = $2
       AND LOWER(kode_kelas) = LOWER($3)
       AND id <> $4
     LIMIT 1`,
    [
      kategoriUsiaId,
      gender,
      kodeKelas,
      id,
    ]
  );

  if (duplikatKode.rows.length > 0) {
    return res.status(409).json({
      message:
        'Kode kelas sudah digunakan pada kategori usia dan gender tersebut.',
    });
  }

  // Cegah rentang BB bertabrakan dengan kelas lain.
  const overlapRes = await pool.query(
    `SELECT
       id,
       kode_kelas,
       bb_min,
       bb_max
     FROM kelas_tanding
     WHERE kategori_usia_id = $1
       AND gender = $2
       AND id <> $3
       AND $4 <= bb_max
       AND $5 >= bb_min
     ORDER BY urutan ASC
     LIMIT 1`,
    [
      kategoriUsiaId,
      gender,
      id,
      bbMin,
      bbMax,
    ]
  );

  if (overlapRes.rows.length > 0) {
    const bentrok = overlapRes.rows[0];

    return res.status(409).json({
      message:
        `Rentang berat badan bertabrakan dengan kelas ${bentrok.kode_kelas} (${bentrok.bb_min} - ${bentrok.bb_max} kg).`,
    });
  }

  // Jika kelas sudah dipakai atlet, jangan sampai edit
  // membuat data atlet lama menjadi tidak sesuai master baru.
  const atletTidakSesuai = await pool.query(
    `SELECT COUNT(*)::int AS total
     FROM atlet
     WHERE kelas_tanding_id = $1
       AND (
         kategori_usia_id <> $2
         OR jenis_kelamin <> $3
         OR berat_badan < $4
         OR berat_badan > $5
       )`,
    [
      id,
      kategoriUsiaId,
      gender,
      bbMin,
      bbMax,
    ]
  );

  if (
    Number(atletTidakSesuai.rows[0]?.total || 0) > 0
  ) {
    return res.status(409).json({
      message:
        'Perubahan tidak dapat disimpan karena ada atlet yang sudah menggunakan kelas ini dan menjadi tidak sesuai dengan kategori usia, gender, atau rentang berat badan baru.',
    });
  }

  const { rows } = await pool.query(
    `UPDATE kelas_tanding
     SET
       kategori_usia_id = $1,
       gender = $2,
       kode_kelas = $3,
       urutan = $4,
       bb_min = $5,
       bb_max = $6
     WHERE id = $7
     RETURNING
       id,
       kategori_usia_id,
       gender,
       kode_kelas,
       urutan,
       bb_min,
       bb_max,
       biaya`,
    [
      kategoriUsiaId,
      gender,
      kodeKelas,
      urutan,
      bbMin,
      bbMax,
      id,
    ]
  );

  return res.json({
    kelasTanding: rows[0],
  });
}

async function createKelasTanding(req, res) {
  const kategoriUsiaId = Number(req.body.kategori_usia_id);
  const gender = String(req.body.gender || '').trim().toUpperCase();
  const kodeKelas = String(req.body.kode_kelas || '').trim();
  const urutan = Number(req.body.urutan);
  const bbMin = Number(req.body.bb_min);
  const bbMax = Number(req.body.bb_max);

  if (!Number.isInteger(kategoriUsiaId) || kategoriUsiaId <= 0) {
    return res.status(400).json({ message: 'Kategori usia tidak valid.' });
  }
  if (!['PUTRA', 'PUTRI'].includes(gender)) {
    return res.status(400).json({ message: 'Gender harus PUTRA atau PUTRI.' });
  }
  if (!kodeKelas) return res.status(400).json({ message: 'Kode kelas wajib diisi.' });
  if (!Number.isInteger(urutan) || urutan <= 0) {
    return res.status(400).json({ message: 'Urutan harus berupa angka bulat lebih dari 0.' });
  }
  if (!Number.isFinite(bbMin) || !Number.isFinite(bbMax) || bbMin < 0 || bbMax <= bbMin) {
    return res.status(400).json({ message: 'Rentang berat badan tidak valid. BB maksimum harus lebih besar dari BB minimum.' });
  }

  const ku = await pool.query('SELECT id FROM kategori_usia WHERE id = $1', [kategoriUsiaId]);
  if (ku.rows.length === 0) return res.status(400).json({ message: 'Kategori usia tidak ditemukan.' });

  const dup = await pool.query(
    `SELECT id FROM kelas_tanding
     WHERE kategori_usia_id = $1 AND gender = $2 AND LOWER(kode_kelas) = LOWER($3) LIMIT 1`,
    [kategoriUsiaId, gender, kodeKelas]
  );
  if (dup.rows.length > 0) {
    return res.status(409).json({ message: 'Kode kelas sudah digunakan pada kategori usia dan gender tersebut.' });
  }

  const ov = await pool.query(
    `SELECT kode_kelas FROM kelas_tanding
     WHERE kategori_usia_id = $1 AND gender = $2 AND $3 <= bb_max AND $4 >= bb_min LIMIT 1`,
    [kategoriUsiaId, gender, bbMin, bbMax]
  );
  if (ov.rows.length > 0) {
    return res.status(409).json({ message: `Rentang berat badan bertabrakan dengan kelas ${ov.rows[0].kode_kelas}.` });
  }

  const { rows } = await pool.query(
    `INSERT INTO kelas_tanding (kategori_usia_id, gender, kode_kelas, urutan, bb_min, bb_max)
     VALUES ($1,$2,$3,$4,$5,$6)
     RETURNING id, kategori_usia_id, gender, kode_kelas, urutan, bb_min, bb_max, biaya`,
    [kategoriUsiaId, gender, kodeKelas, urutan, bbMin, bbMax]
  );
  res.status(201).json({ kelasTanding: rows[0] });
}

async function deleteKelasTanding(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: 'ID kelas tanding tidak valid.' });
  }

  const pakai = await pool.query(
    'SELECT COUNT(*)::int AS total FROM atlet WHERE kelas_tanding_id = $1',
    [id]
  );
  if (Number(pakai.rows[0]?.total || 0) > 0) {
    return res.status(409).json({ message: 'Kelas tanding masih dipakai oleh atlet, tidak bisa dihapus.' });
  }

  const del = await pool.query('DELETE FROM kelas_tanding WHERE id = $1 RETURNING id', [id]);
  if (del.rows.length === 0) return res.status(404).json({ message: 'Kelas tanding tidak ditemukan.' });
  res.status(204).send();
}

async function setHargaKelasTandingEvent(req, res) {
  const { eventId } = req.params;

  const kelasTandingId =
    Number(req.params.id);

  if (
    !Number.isInteger(kelasTandingId) ||
    kelasTandingId <= 0
  ) {
    return res.status(400).json({
      message: 'ID kelas tanding tidak valid.',
    });
  }

  const biayaRaw = req.body.biaya;

  if (
    biayaRaw === undefined ||
    biayaRaw === null ||
    String(biayaRaw).trim() === ''
  ) {
    return res.status(400).json({
      message: 'Biaya wajib diisi.',
    });
  }

  const biaya = Number(biayaRaw);

  if (
    !Number.isFinite(biaya) ||
    biaya < 0
  ) {
    return res.status(400).json({
      message:
        'Biaya harus berupa angka 0 atau lebih.',
    });
  }

  const eventRes = await pool.query(
    `SELECT id
     FROM events
     WHERE id = $1`,
    [eventId]
  );

  if (eventRes.rows.length === 0) {
    return res.status(404).json({
      message: 'Event tidak ditemukan.',
    });
  }

  const masterRes = await pool.query(
    `SELECT id
     FROM kelas_tanding
     WHERE id = $1`,
    [kelasTandingId]
  );

  if (masterRes.rows.length === 0) {
    return res.status(404).json({
      message: 'Kelas tanding tidak ditemukan.',
    });
  }

  const { rows } = await pool.query(
    `INSERT INTO event_harga_tanding (
       event_id,
       kelas_tanding_id,
       biaya
     )
     VALUES ($1, $2, $3)

     ON CONFLICT (
       event_id,
       kelas_tanding_id
     )

     DO UPDATE SET
       biaya = EXCLUDED.biaya

     RETURNING
       id,
       event_id,
       kelas_tanding_id,
       biaya,
       created_at,
       updated_at`,
    [
      eventId,
      kelasTandingId,
      biaya,
    ]
  );

  await hitungUlangSemuaTagihanEvent(
    eventId
  );

  return res.json({
    hargaTanding: rows[0],
  });
}

async function hapusHargaKelasTandingEvent(
  req,
  res
) {
  const { eventId } = req.params;

  const kelasTandingId =
    Number(req.params.id);

  if (
    !Number.isInteger(kelasTandingId) ||
    kelasTandingId <= 0
  ) {
    return res.status(400).json({
      message: 'ID kelas tanding tidak valid.',
    });
  }

  const deleted = await pool.query(
    `DELETE FROM event_harga_tanding
     WHERE event_id = $1
       AND kelas_tanding_id = $2
     RETURNING id`,
    [
      eventId,
      kelasTandingId,
    ]
  );

  if (deleted.rows.length === 0) {
    return res.status(404).json({
      message:
        'Harga khusus tanding untuk event ini tidak ditemukan.',
    });
  }

  await hitungUlangSemuaTagihanEvent(
    eventId
  );

  return res.json({
    message:
      'Harga khusus tanding dihapus. Harga kembali mengikuti default event.',
  });
}

// ========== CRUD KONTINGEN (ADMIN) ==========

/** GET /api/admin/kontingen - daftar semua kontingen */
async function listAllKontingen(req, res) {
  const { rows } = await pool.query(
    `SELECT k.*, u.email AS user_email, u.nama AS user_nama
     FROM kontingen k
     JOIN users u ON u.id = k.user_id
     ORDER BY k.nama_kontingen ASC`
  );
  res.json({ kontingen: rows });
}

/** PUT /api/admin/kontingen/:id - update kontingen oleh admin */
/** PUT /api/admin/kontingen/:id - update kontingen oleh admin (termasuk ganti email pemilik) */
async function updateKontingen(req, res) {
  const { nama_kontingen, no_telp, alamat, email } = req.body;
  const kontingenId = req.params.id;

  // Ambil data kontingen saat ini
  const current = await pool.query('SELECT * FROM kontingen WHERE id = $1', [kontingenId]);
  if (current.rows.length === 0) {
    return res.status(404).json({ message: 'Kontingen tidak ditemukan.' });
  }

  let newUserId = current.rows[0].user_id; // default tetap user lama

  // Jika admin mengirim email baru
  if (email) {
    // Cari user berdasarkan email
    const userCheck = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (userCheck.rows.length === 0) {
      return res.status(400).json({ message: 'Email tidak terdaftar. Pastikan user sudah login Google terlebih dahulu.' });
    }

    const candidateUserId = userCheck.rows[0].id;

    // Jika email berbeda dengan pemilik saat ini, cek apakah user baru sudah punya kontingen lain
    if (candidateUserId !== current.rows[0].user_id) {
      const existing = await pool.query(
        'SELECT id FROM kontingen WHERE user_id = $1 AND id <> $2',
        [candidateUserId, kontingenId]
      );
      if (existing.rows.length > 0) {
        return res.status(409).json({ message: 'User ini sudah memiliki kontingen lain.' });
      }
    }

    newUserId = candidateUserId;
  }

  // Update data kontingen
  const { rows } = await pool.query(
    `UPDATE kontingen SET
       user_id = $1,
       nama_kontingen = COALESCE($2, nama_kontingen),
       no_telp = COALESCE($3, no_telp),
       alamat = COALESCE($4, alamat)
     WHERE id = $5 RETURNING *`,
    [newUserId, nama_kontingen, no_telp, alamat, kontingenId]
  );

  // Ambil email user untuk response (opsional, agar frontend bisa langsung pakai)
  const userRes = await pool.query('SELECT email FROM users WHERE id = $1', [newUserId]);
  const kontingen = rows[0];
  kontingen.user_email = userRes.rows[0]?.email || '';

  res.json({ kontingen });
}

/** DELETE /api/admin/kontingen/:id - hapus kontingen (hanya jika belum terdaftar event) */
async function deleteKontingen(req, res) {
  // Cek apakah kontingen terdaftar di event
  const cek = await pool.query('SELECT 1 FROM event_kontingen WHERE kontingen_id = $1 LIMIT 1', [req.params.id]);
  if (cek.rows.length > 0) {
    return res.status(409).json({ message: 'Kontingen tidak bisa dihapus karena sudah terdaftar di event.' });
  }
  await pool.query('DELETE FROM kontingen WHERE id = $1', [req.params.id]);
  res.status(204).send();
}

/** POST /api/admin/kontingen - admin tambah kontingen (perlu user_id) */
async function createKontingen(req, res) {
  const email = String(req.body.email || '').trim();
  const { user_id, nama_kontingen, no_telp, alamat } = req.body;

  if (!email && !user_id) {
    return res.status(400).json({ message: 'Email pemilik wajib diisi.' });
  }
  if (!nama_kontingen?.trim() || !no_telp?.trim() || !alamat?.trim()) {
    return res.status(400).json({
      message: 'Nama kontingen, telepon, dan alamat wajib diisi.',
    });
  }

  const userCheck = email
    ? await pool.query(
        'SELECT id, email FROM users WHERE LOWER(email) = LOWER($1)',
        [email]
      )
    : await pool.query(
        'SELECT id, email FROM users WHERE id = $1',
        [user_id]
      );

  if (!userCheck.rows.length) {
    return res.status(400).json({
      message: 'Pemilik harus login Google terlebih dahulu dengan email tersebut.',
    });
  }
  if (userCheck.rows.length > 1) {
    return res.status(409).json({
      message: 'Email terhubung ke beberapa user. Periksa data users.',
    });
  }

  const owner = userCheck.rows[0];
  const existing = await pool.query(
    'SELECT id FROM kontingen WHERE user_id = $1',
    [owner.id]
  );

  if (existing.rows.length) {
    return res.status(409).json({
      message: 'User ini sudah memiliki kontingen.',
    });
  }

  const { rows } = await pool.query(
    'INSERT INTO kontingen (user_id, nama_kontingen, no_telp, alamat) VALUES ($1,$2,$3,$4) RETURNING *',
    [owner.id, nama_kontingen.trim(), no_telp.trim(), alamat.trim()]
  );

  res.status(201).json({
    kontingen: { ...rows[0], user_email: owner.email },
  });
}

// ========== CRUD ATLET (ADMIN) ==========

/** POST /api/admin/atlet - admin tambah atlet (perlu event_kontingen_id) */
async function createAtlet(req, res) {
  const rawJenis = req.body.jenis_list ?? req.body.jenis_tanding_jurus;
  const jenisList = [...new Set(Array.isArray(rawJenis) ? rawJenis : [rawJenis])];

  if (!jenisList.length || jenisList.some((jenis) => !['TANDING', 'JURUS'].includes(jenis))) {
    return res.status(400).json({ message: 'Pilih Tanding atau Jurus.' });
  }

  const daftarAtlet = [];
  for (const jenis of jenisList) {
    daftarAtlet.push(await siapkanAtletAdmin({
      params: req.params,
      body: { ...req.body, jenis_tanding_jurus: jenis },
    }));
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const tersimpan = [];

    for (const data of daftarAtlet) {
      const jurusIds = data.jenis_tanding_jurus === 'JURUS'
        ? data.kategori_jurus_id
        : [];

      const { rows } = await client.query(
        `INSERT INTO atlet (
           event_kontingen_id, nama_lengkap, nik, jenis_kelamin, tempat_lahir, tanggal_lahir,
           tinggi_badan, berat_badan, no_telp, email, daftar, jenis_tanding_jurus,
           kategori_usia_id, kelas_tanding_id, kategori_jurus_id
         ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) RETURNING *`,
        [
          data.event_kontingen_id, data.nama_lengkap, data.nik, data.jenis_kelamin,
          data.tempat_lahir, data.tanggal_lahir, data.tinggi_badan, data.berat_badan,
          data.no_telp || null, data.email || null, data.daftar, data.jenis_tanding_jurus,
          data.kategori_usia_id, data.kelas_tanding_id, jurusIds[0] || null,
        ]
      );

      const atlet = rows[0];
      for (const jurusId of jurusIds) {
        await client.query(
          'INSERT INTO atlet_jurus (atlet_id, kategori_jurus_id) VALUES ($1,$2) ON CONFLICT (atlet_id, kategori_jurus_id) DO NOTHING',
          [atlet.id, jurusId]
        );
      }
      tersimpan.push(atlet);
    }

    await client.query('COMMIT');
    res.status(201).json({
      atlet: tersimpan[0],
      atletList: tersimpan,
    });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function updateAtletGabungan(req, res) {
  const gagal = (status, message) => {
    throw Object.assign(new Error(message), { status });
  };
  const rawJenis = req.body.jenis_list;
  const jenisList = [...new Set(Array.isArray(rawJenis) ? rawJenis : [])];

  if (!jenisList.length || jenisList.some((jenis) => !['TANDING', 'JURUS'].includes(jenis))) {
    gagal(400, 'Pilih minimal satu kategori: Tanding atau Jurus.');
  }

  const rawIds = req.body.atlet_ids ?? [req.params.id];
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (
    !Array.isArray(rawIds) || !rawIds.length
    || rawIds.some((id) => typeof id !== 'string' || !uuid.test(id))
  ) {
    gagal(400, 'Daftar ID atlet tidak valid.');
  }

  const ids = [...new Set(rawIds.map((id) => id.toLowerCase()))];
  if (!ids.includes(req.params.id.toLowerCase())) {
    gagal(400, 'Daftar ID harus memuat atlet yang diedit.');
  }

  const daftarAtlet = [];
  for (const jenis of jenisList) {
    daftarAtlet.push(await siapkanAtletAdmin({
      params: req.params,
      body: { ...req.body, jenis_tanding_jurus: jenis },
    }));
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      'SELECT * FROM atlet WHERE id = ANY($1::uuid[]) ORDER BY id FOR UPDATE',
      [ids]
    );

    const utama = rows.find((row) => row.id === req.params.id.toLowerCase());
    if (!utama || rows.length !== ids.length) {
      gagal(404, 'Data atlet tidak ditemukan.');
    }
    if (rows.some((row) =>
      row.event_kontingen_id !== utama.event_kontingen_id
      || row.nik !== utama.nik
      || row.nama_lengkap !== utama.nama_lengkap
    )) {
      gagal(400, 'Pendaftaran yang diedit harus milik atlet dan kontingen event yang sama.');
    }
    if (new Set(rows.map((row) => row.jenis_tanding_jurus)).size !== rows.length) {
      gagal(409, 'Ada pendaftaran ganda pada jenis yang sama. Rapikan data atlet terlebih dahulu.');
    }

    const tambahan = await client.query(
      'SELECT id FROM atlet WHERE event_kontingen_id = $1 AND nik = $2 AND nama_lengkap = $3 AND NOT (id = ANY($4::uuid[])) LIMIT 1',
      [utama.event_kontingen_id, utama.nik, utama.nama_lengkap, ids]
    );
    if (tambahan.rows.length) {
      gagal(409, 'Data pendaftaran telah berubah. Muat ulang daftar atlet lalu edit kembali.');
    }

    const dihapus = rows.filter((row) => !jenisList.includes(row.jenis_tanding_jurus));
    if (dihapus.some((row) => row.pembayaran_id)) {
      gagal(409, 'Kategori yang sudah terhubung tagihan tidak dapat dihapus melalui edit atlet.');
    }

    const kolom = [
      'nama_lengkap', 'nik', 'jenis_kelamin', 'tempat_lahir', 'tanggal_lahir',
      'tinggi_badan', 'berat_badan', 'no_telp', 'email', 'daftar',
      'jenis_tanding_jurus', 'kategori_usia_id', 'kelas_tanding_id', 'kategori_jurus_id',
    ];
    const tersimpan = [];

    for (const data of daftarAtlet) {
      const jurusIds = data.jenis_tanding_jurus === 'JURUS'
        ? data.kategori_jurus_id
        : [];

      const nilai = kolom.map((key) => {
        if (key === 'kategori_jurus_id') return jurusIds[0] || null;
        return data[key] === '' ? null : data[key];
      });

      const existing = rows.find(
        (row) => row.jenis_tanding_jurus === data.jenis_tanding_jurus
      );
      let result;

      if (existing) {
        result = await client.query(
          `UPDATE atlet SET ${kolom.map((key, i) => `${key} = $${i + 1}`).join(', ')}
           WHERE id = $${nilai.length + 1} RETURNING *`,
          [...nilai, existing.id]
        );
      } else {
        const insertKolom = [
          'event_kontingen_id', ...kolom, 'pas_foto', 'kartu_keluarga', 'ktp',
        ];
        const insertNilai = [
          utama.event_kontingen_id, ...nilai,
          utama.pas_foto, utama.kartu_keluarga, utama.ktp,
        ];

        result = await client.query(
          `INSERT INTO atlet (${insertKolom.join(', ')})
           VALUES (${insertNilai.map((_, i) => `$${i + 1}`).join(', ')}) RETURNING *`,
          insertNilai
        );
      }

      const atlet = result.rows[0];
      await client.query(
        'DELETE FROM atlet_jurus WHERE atlet_id = $1',
        [atlet.id]
      );
      for (const jurusId of jurusIds) {
        await client.query(
          'INSERT INTO atlet_jurus (atlet_id, kategori_jurus_id) VALUES ($1,$2)',
          [atlet.id, jurusId]
        );
      }
      tersimpan.push(atlet);
    }

    if (dihapus.length) {
      await client.query(
        'DELETE FROM atlet WHERE id = ANY($1::uuid[])',
        [dihapus.map((row) => row.id)]
      );
    }

    await hitungUlangTagihan(utama.event_kontingen_id, client);
    await client.query('COMMIT');
    res.json({ atlet: tersimpan[0], atletList: tersimpan });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

/** PUT /api/admin/atlet/:id - update atlet oleh admin */
async function updateAtlet(req, res) {
  if (req.body.jenis_list !== undefined) {
    return updateAtletGabungan(req, res);
  }
  req.body = await siapkanAtletAdmin(req);
  const { nama_lengkap, nik, jenis_kelamin, tempat_lahir, tanggal_lahir, tinggi_badan, berat_badan, no_telp, email, daftar, jenis_tanding_jurus, kategori_usia_id, kelas_tanding_id, kategori_jurus_id } = req.body;

  // Normalisasi multi-jurus: satu nilai utama + daftar id (null = tidak disentuh)
  let kategoriJurusId = null;
  let kategoriJurusIds = null;
  if (kategori_jurus_id !== undefined) {
    const raw = kategori_jurus_id;
    const list = Array.isArray(raw) ? raw : (raw ? [raw] : []);
    kategoriJurusIds = [...new Set(list.map(Number).filter((n) => Number.isInteger(n) && n > 0))];
    kategoriJurusId = kategoriJurusIds[0] || null;
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      `UPDATE atlet SET
         nama_lengkap = COALESCE($1, nama_lengkap),
         nik = COALESCE($2, nik),
         jenis_kelamin = COALESCE($3, jenis_kelamin),
         tempat_lahir = COALESCE($4, tempat_lahir),
         tanggal_lahir = COALESCE($5, tanggal_lahir),
         tinggi_badan = COALESCE($6, tinggi_badan),
         berat_badan = COALESCE($7, berat_badan),
         no_telp = COALESCE($8, no_telp),
         email = COALESCE($9, email),
         daftar = COALESCE($10, daftar),
         jenis_tanding_jurus = COALESCE($11, jenis_tanding_jurus),
         kategori_usia_id = COALESCE($12, kategori_usia_id),
         kelas_tanding_id = $13,
         kategori_jurus_id = $14
       WHERE id = $15 RETURNING *`,
      [nama_lengkap, nik, jenis_kelamin, tempat_lahir, tanggal_lahir, tinggi_badan, berat_badan, no_telp, email, daftar, jenis_tanding_jurus, kategori_usia_id, kelas_tanding_id, kategoriJurusId, req.params.id]
    );
    if (rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Atlet tidak ditemukan.' });
    }
    const atlet = rows[0];

    if (kategoriJurusIds !== null) {
      await client.query('DELETE FROM atlet_jurus WHERE atlet_id = $1', [atlet.id]);
      for (const jId of kategoriJurusIds) {
        await client.query(
          'INSERT INTO atlet_jurus (atlet_id, kategori_jurus_id) VALUES ($1,$2) ON CONFLICT (atlet_id, kategori_jurus_id) DO NOTHING',
          [atlet.id, jId]
        );
      }
    }

    await client.query('COMMIT');
    await hitungUlangTagihan(atlet.event_kontingen_id);
    res.json({ atlet });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

/** DELETE /api/admin/atlet/:id - hapus atlet oleh admin */
async function deleteAtlet(req, res) {
  const del = await pool.query('DELETE FROM atlet WHERE id = $1 RETURNING id', [req.params.id]);
  if (del.rows.length === 0) return res.status(404).json({ message: 'Atlet tidak ditemukan.' });
  res.status(204).send();
}

// ========== CRUD OFFICIAL (ADMIN) ==========

/** POST /api/admin/official - admin tambah official */
async function createOfficial(req, res) {
  const { event_kontingen_id, nama_lengkap, jenis_kelamin, jabatan } = req.body;
  if (!event_kontingen_id) return res.status(400).json({ message: 'event_kontingen_id wajib.' });
  const foto = req.file ? '/uploads/official/' + req.file.filename : null;
  const { rows } = await pool.query(
    'INSERT INTO official (event_kontingen_id, nama_lengkap, jenis_kelamin, jabatan, foto) VALUES ($1,$2,$3,$4,$5) RETURNING *',
    [event_kontingen_id, nama_lengkap, jenis_kelamin, jabatan, foto]
  );
  res.status(201).json({ official: rows[0] });
}

/** PUT /api/admin/official/:id - update official oleh admin */
async function updateOfficial(req, res) {
  const { nama_lengkap, jenis_kelamin, jabatan } = req.body;
  const foto = req.file ? '/uploads/official/' + req.file.filename : null;
  const { rows } = await pool.query(
    `UPDATE official SET
       nama_lengkap = COALESCE($1, nama_lengkap),
       jenis_kelamin = COALESCE($2, jenis_kelamin),
       jabatan = COALESCE($3, jabatan),
       foto = COALESCE($4, foto)
     WHERE id = $5 RETURNING *`,
    [nama_lengkap, jenis_kelamin, jabatan, foto, req.params.id]
  );
  if (rows.length === 0) return res.status(404).json({ message: 'Official tidak ditemukan.' });
  res.json({ official: rows[0] });
}

/** DELETE /api/admin/official/:id - hapus official */
async function deleteOfficial(req, res) {
  const del = await pool.query('DELETE FROM official WHERE id = $1 RETURNING id', [req.params.id]);
  if (del.rows.length === 0) return res.status(404).json({ message: 'Official tidak ditemukan.' });
  res.status(204).send();
}

// Total count
async function totalAtlet(req, res) {
  const { rows } = await pool.query('SELECT COUNT(*)::int AS total FROM atlet');
  res.json({ total: rows[0].total });
}
async function totalOfficial(req, res) {
  const { rows } = await pool.query('SELECT COUNT(*)::int AS total FROM official');
  res.json({ total: rows[0].total });
}

// List all official (dengan filter opsional)
async function listAllOfficial(req, res) {
  const { event_id, kontingen_id } = req.query;
  let query = `
    SELECT o.*, k.nama_kontingen, e.nama AS event_nama
    FROM official o
    JOIN event_kontingen ek ON ek.id = o.event_kontingen_id
    JOIN kontingen k ON k.id = ek.kontingen_id
    JOIN events e ON e.id = ek.event_id
  `;
  const params = [];
  const conditions = [];
  if (event_id) { params.push(event_id); conditions.push(`ek.event_id = $${params.length}`); }
  if (kontingen_id) { params.push(kontingen_id); conditions.push(`ek.id = $${params.length}`); }
  if (conditions.length) query += ' WHERE ' + conditions.join(' AND ');
  query += ' ORDER BY e.nama, k.nama_kontingen, o.nama_lengkap';
  const { rows } = await pool.query(query, params);
  res.json({ official: rows });
}

// ========== REKENING PEMBAYARAN ==========

/** GET /api/admin/rekening - semua rekening (admin) */
async function listRekening(req, res) {
  const { rows } = await pool.query('SELECT * FROM rekening ORDER BY created_at ASC');
  res.json({ rekening: rows });
}

/** GET /api/master/rekening - rekening aktif (publik) */
async function listRekeningAktif(req, res) {
  const { rows } = await pool.query('SELECT * FROM rekening WHERE aktif = TRUE ORDER BY created_at ASC');
  res.json({ rekening: rows });
}

/** POST /api/admin/rekening - tambah rekening */
async function createRekening(req, res) {
  const { bank, nomor_rekening, atas_nama } = req.body;
  if (!bank || !nomor_rekening || !atas_nama) {
    return res.status(400).json({ message: 'Bank, nomor rekening, dan atas nama wajib diisi.' });
  }
  const { rows } = await pool.query(
    'INSERT INTO rekening (bank, nomor_rekening, atas_nama) VALUES ($1,$2,$3) RETURNING *',
    [bank, nomor_rekening, atas_nama]
  );
  res.status(201).json({ rekening: rows[0] });
}

/** PUT /api/admin/rekening/:id - update rekening */
async function updateRekening(req, res) {
  const { bank, nomor_rekening, atas_nama, aktif } = req.body;
  const { rows } = await pool.query(
    `UPDATE rekening SET
       bank = COALESCE($1, bank),
       nomor_rekening = COALESCE($2, nomor_rekening),
       atas_nama = COALESCE($3, atas_nama),
       aktif = COALESCE($4, aktif)
     WHERE id = $5 RETURNING *`,
    [bank, nomor_rekening, atas_nama, (typeof aktif === 'boolean' ? aktif : null), req.params.id]
  );
  if (rows.length === 0) return res.status(404).json({ message: 'Rekening tidak ditemukan.' });
  res.json({ rekening: rows[0] });
}

/** DELETE /api/admin/rekening/:id - hapus rekening */
async function deleteRekening(req, res) {
  const del = await pool.query('DELETE FROM rekening WHERE id = $1 RETURNING id', [req.params.id]);
  if (del.rows.length === 0) return res.status(404).json({ message: 'Rekening tidak ditemukan.' });
  res.status(204).send();
}

const asyncHandler = require('../middleware/asyncHandler');
module.exports = {
  // ====== EVENT ======
  listKontingenPerEvent: asyncHandler(listKontingenPerEvent),
  detailEventKontingen: asyncHandler(detailEventKontingen),
  exportEventExcel: asyncHandler(exportEventExcel),
  setNomorPertandingan: asyncHandler(setNomorPertandingan),
  verifikasiAtlet: asyncHandler(verifikasiAtlet),

   // ====== MASTER DATA ======
  listKategoriUsia: asyncHandler(listKategoriUsia),
  listKategoriJurus: asyncHandler(listKategoriJurus),
  listKelasTanding: asyncHandler(listKelasTanding),

  listKategoriJurusPerEvent:
    asyncHandler(listKategoriJurusPerEvent),

  updateKategoriJurus:
    asyncHandler(updateKategoriJurus),

  createKategoriJurus:
    asyncHandler(createKategoriJurus),

  deleteKategoriJurus:
    asyncHandler(deleteKategoriJurus),

  setHargaKategoriJurusEvent:
    asyncHandler(setHargaKategoriJurusEvent),

  hapusHargaKategoriJurusEvent:
    asyncHandler(hapusHargaKategoriJurusEvent),
  
  listKelasTandingPerEvent:
    asyncHandler(listKelasTandingPerEvent),

  updateKelasTanding:
    asyncHandler(updateKelasTanding),

  createKelasTanding:
    asyncHandler(createKelasTanding),

  deleteKelasTanding:
    asyncHandler(deleteKelasTanding),

  setHargaKelasTandingEvent:
    asyncHandler(setHargaKelasTandingEvent),

  hapusHargaKelasTandingEvent:
    asyncHandler(hapusHargaKelasTandingEvent),

  // ====== CRUD KONTINGEN (ADMIN) ======
  listAllKontingen: asyncHandler(listAllKontingen),
  createKontingen: asyncHandler(createKontingen),
  updateKontingen: asyncHandler(updateKontingen),
  deleteKontingen: asyncHandler(deleteKontingen),

  // ====== CRUD ATLET (ADMIN) ======
  createAtlet: asyncHandler(createAtlet),
  updateAtlet: asyncHandler(updateAtlet),
  deleteAtlet: asyncHandler(deleteAtlet),

  // ====== CRUD OFFICIAL (ADMIN) ======
  createOfficial: asyncHandler(createOfficial),
  updateOfficial: asyncHandler(updateOfficial),
  deleteOfficial: asyncHandler(deleteOfficial),

  exportEventExcelTemplate: asyncHandler(exportEventExcelTemplate),
  totalAtlet: asyncHandler(totalAtlet),
  totalOfficial: asyncHandler(totalOfficial),
  listAllOfficial: asyncHandler(listAllOfficial),

  // ====== REKENING ======
  listRekening: asyncHandler(listRekening),
  listRekeningAktif: asyncHandler(listRekeningAktif),
  createRekening: asyncHandler(createRekening),
  updateRekening: asyncHandler(updateRekening),
  deleteRekening: asyncHandler(deleteRekening),

  // ====== REKAP ======
  rekapEvent: asyncHandler(rekapEvent),
};