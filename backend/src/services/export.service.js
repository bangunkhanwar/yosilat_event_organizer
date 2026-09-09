const ExcelJS = require('exceljs');
const pool = require('../config/db');

/**
 * Bangun workbook Excel berisi seluruh atlet pada sebuah event,
 * formatnya mengikuti pola TEMPLATE IMPORT EKSPOR di file master.
 */
async function buatWorkbookAtletEvent(eventId) {
  const eventRes = await pool.query('SELECT nama FROM events WHERE id = $1', [eventId]);
  if (eventRes.rows.length === 0) return null;
  const namaEvent = eventRes.rows[0].nama;

  const { rows } = await pool.query(
    `SELECT k.nama_kontingen, a.nama_lengkap, a.nik, a.jenis_kelamin, a.tanggal_lahir,
            a.daftar, a.jenis_tanding_jurus, a.berat_badan, a.tinggi_badan,
            ku.nama AS kategori_usia, kt.kode_kelas,
            (SELECT string_agg(kj.nama, ', ' ORDER BY kj.urutan)
             FROM atlet_jurus aj
             JOIN kategori_jurus kj ON kj.id = aj.kategori_jurus_id
             WHERE aj.atlet_id = a.id) AS kategori_jurus,
            a.nomor_pertandingan, a.status_verifikasi
     FROM atlet a
     JOIN event_kontingen ek ON ek.id = a.event_kontingen_id
     JOIN kontingen k ON k.id = ek.kontingen_id
     LEFT JOIN kategori_usia ku ON ku.id = a.kategori_usia_id
     LEFT JOIN kelas_tanding kt ON kt.id = a.kelas_tanding_id
     WHERE ek.event_id = $1
     ORDER BY k.nama_kontingen ASC, a.nama_lengkap ASC`,
    [eventId]
  );

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Data Atlet');

  sheet.columns = [
    { header: 'No', key: 'no', width: 5 },
    { header: 'Kontingen', key: 'kontingen', width: 25 },
    { header: 'Nama Lengkap', key: 'nama', width: 25 },
    { header: 'NIK', key: 'nik', width: 18 },
    { header: 'Jenis Kelamin', key: 'gender', width: 14 },
    { header: 'Tanggal Lahir', key: 'ttl', width: 14 },
    { header: 'Kategori Daftar', key: 'daftar', width: 14 },
    { header: 'Tanding/Jurus', key: 'jenis', width: 14 },
    { header: 'Berat Badan', key: 'bb', width: 12 },
    { header: 'Tinggi Badan', key: 'tb', width: 12 },
    { header: 'Kategori Usia', key: 'usia', width: 16 },
    { header: 'Kelas Tanding', key: 'kelas', width: 14 },
    { header: 'Kategori Jurus', key: 'jurus', width: 22 },
    { header: 'Nomor Tanding', key: 'nomor', width: 14 },
    { header: 'Status', key: 'status', width: 12 },
  ];

  sheet.getRow(1).font = { bold: true };
  sheet.getRow(1).fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFEBC73D' },
  };

  rows.forEach((r, idx) => {
    sheet.addRow({
      no: idx + 1,
      kontingen: r.nama_kontingen,
      nama: r.nama_lengkap,
      nik: r.nik,
      gender: r.jenis_kelamin,
      ttl: r.tanggal_lahir ? new Date(r.tanggal_lahir).toISOString().slice(0, 10) : '',
      daftar: r.daftar,
      jenis: r.jenis_tanding_jurus,
      bb: r.berat_badan,
      tb: r.tinggi_badan,
      usia: r.kategori_usia || '-',
      kelas: r.kode_kelas || '-',
      jurus: r.kategori_jurus || '-',
      nomor: r.nomor_pertandingan || '-',
      status: r.status_verifikasi,
    });
  });

  return { workbook, namaEvent };
}

async function buatWorkbookAtletEventTemplate(eventId) {
  const eventRes = await pool.query('SELECT nama FROM events WHERE id = $1', [eventId]);
  if (eventRes.rows.length === 0) return null;
  const namaEvent = eventRes.rows[0].nama;

  const { rows } = await pool.query(
    `SELECT k.nama_kontingen, a.nama_lengkap, a.nik, a.jenis_kelamin, a.tanggal_lahir,
            a.jenis_tanding_jurus, a.berat_badan, a.tinggi_badan,
            kt.kode_kelas, ku.nama AS kategori_usia, a.daftar,
            (SELECT o.nama_lengkap FROM official o
             WHERE o.event_kontingen_id = ek.id
               AND (o.jabatan ILIKE '%pelatih%' OR o.jabatan ILIKE '%manager%')
             LIMIT 1) AS pelatih,
            k.no_telp AS no_pelatih
     FROM atlet a
     JOIN event_kontingen ek ON ek.id = a.event_kontingen_id
     JOIN kontingen k ON k.id = ek.kontingen_id
     LEFT JOIN kategori_usia ku ON ku.id = a.kategori_usia_id
     LEFT JOIN kelas_tanding kt ON kt.id = a.kelas_tanding_id
     WHERE ek.event_id = $1
     ORDER BY k.nama_kontingen ASC, a.nama_lengkap ASC`,
    [eventId]
  );

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Template Import');

  // Header (baris 1)
  const headerRow = sheet.addRow([
    'kontingen', 'nama', 'nik', 'gender', 'lahir',
    'kategori', 'bb', 'tb', 'kelas', 'usia',
    'daftarbagan', 'pelatih', 'no pelatih'
  ]);
  headerRow.font = { bold: true };
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFEBC73D' },
  };

  // Baris keterangan (baris 2)
  sheet.addRow([
    'diisi nama kontingen',
    'diisi nama lengkap',
    "diisi 16 digit NIK, diawali tanda ' petik",
    'PUTRA/PUTRI',
    'tahun-bulan-tanggal',
    'TANDING/JURUS',
    'berat badan',
    'tinggi badan',
    'KELAS TANDING / (opsi kelas lengkap)',
    'PRA USIA DINI / USIA DINI 1 / dst',
    'PEMULA / PRESTASI',
    'diisi nama pelatih',
    "no HP pelatih diawali tanda ' petik"
  ]).font = { italic: true, color: { argb: 'FF888888' } };

  // Data atlet
  rows.forEach((r) => {
    const row = sheet.addRow([
      r.nama_kontingen,
      r.nama_lengkap,
      // NIK diawali petik satu
      "'" + r.nik,
      // Gender: PUTRA -> Laki laki, PUTRI -> Perempuan
      r.jenis_kelamin === 'PUTRA' ? 'Laki laki' : 'Perempuan',
      // Tanggal format YYYY-MM-DD
      r.tanggal_lahir ? new Date(r.tanggal_lahir).toISOString().slice(0, 10) : '',
      // Kategori: TANDING -> Tanding, JURUS -> Jurus
      r.jenis_tanding_jurus === 'TANDING' ? 'Tanding' : 'Jurus',
      r.berat_badan,
      r.tinggi_badan,
      r.kode_kelas || '',
      r.kategori_usia || '',
      // Daftarbagan: PEMULA -> Pemula, PRESTASI -> Prestasi
      r.daftar === 'PEMULA' ? 'Pemula' : 'Prestasi',
      r.pelatih || '',
      // No HP diawali petik satu
      r.no_pelatih ? "'" + r.no_pelatih : '',
    ]);

    // Format kolom NIK & no pelatih sebagai text (opsional, karena sudah ada petik)
    row.getCell(3).numFmt = '@';
    row.getCell(13).numFmt = '@';
  });

  // Lebar kolom disesuaikan
  sheet.columns.forEach(col => { col.width = 18; });

  return { workbook, namaEvent };
}

module.exports = { buatWorkbookAtletEvent, buatWorkbookAtletEventTemplate };
