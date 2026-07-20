const pool = require('../config/db');
async function hitungUlangTagihan(eventKontingenId) {
  const { rows: ekRows } = await pool.query('SELECT ek.id, e.biaya_tanding, e.biaya_jurus FROM event_kontingen ek JOIN events e ON e.id = ek.event_id WHERE ek.id = $1', [eventKontingenId]);
  if (ekRows.length === 0) return;
  const { biaya_tanding, biaya_jurus } = ekRows[0];

  // hanya hitung atlet yang BELUM terkunci ke pembayaran manapun
  const { rows: countRows } = await pool.query(
    "SELECT jenis_tanding_jurus, COUNT(*) AS jumlah FROM atlet WHERE event_kontingen_id = $1 AND pembayaran_id IS NULL GROUP BY jenis_tanding_jurus",
    [eventKontingenId]
  );
  let total = 0;
  for (const row of countRows) {
    const jumlah = Number(row.jumlah);
    if (row.jenis_tanding_jurus === 'TANDING') total += jumlah * Number(biaya_tanding);
    if (row.jenis_tanding_jurus === 'JURUS') total += jumlah * Number(biaya_jurus);
  }

  const { rows: pendingRows } = await pool.query(
    "SELECT id FROM pembayaran WHERE event_kontingen_id = $1 AND status = 'menunggu_pembayaran'",
    [eventKontingenId]
  );

  if (pendingRows.length > 0) {
    if (total > 0) {
      await pool.query('UPDATE pembayaran SET jumlah_tagihan = $1 WHERE id = $2', [total, pendingRows[0].id]);
    } else {
      // semua atlet yang belum tertagih dihapus -> bersihkan tagihan kosong
      await pool.query('DELETE FROM pembayaran WHERE id = $1', [pendingRows[0].id]);
    }
  } else if (total > 0) {
    // belum ada tagihan aktif, dan ada atlet baru yang perlu ditagih
    await pool.query(
      "INSERT INTO pembayaran (event_kontingen_id, jumlah_tagihan, status) VALUES ($1, $2, 'menunggu_pembayaran')",
      [eventKontingenId, total]
    );
  }
}

async function bisaUbahData(atletId) {
  const { rows } = await pool.query('SELECT pembayaran_id FROM atlet WHERE id = $1', [atletId]);
  if (rows.length === 0) return true;
  return rows[0].pembayaran_id === null;
}

module.exports = { hitungUlangTagihan, bisaUbahData };