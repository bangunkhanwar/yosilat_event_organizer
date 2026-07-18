const pool = require('../config/db');
async function hitungUlangTagihan(eventKontingenId) {
  const { rows: ekRows } = await pool.query('SELECT ek.id, e.biaya_tanding, e.biaya_jurus FROM event_kontingen ek JOIN events e ON e.id = ek.event_id WHERE ek.id = $1', [eventKontingenId]);
  if (ekRows.length === 0) return;
  const { biaya_tanding, biaya_jurus } = ekRows[0];
  const { rows: countRows } = await pool.query('SELECT jenis_tanding_jurus, COUNT(*) AS jumlah FROM atlet WHERE event_kontingen_id = $1 GROUP BY jenis_tanding_jurus', [eventKontingenId]);
  let total = 0;
  for (const row of countRows) {
    const jumlah = Number(row.jumlah);
    if (row.jenis_tanding_jurus === 'TANDING') total += jumlah * Number(biaya_tanding);
    if (row.jenis_tanding_jurus === 'JURUS') total += jumlah * Number(biaya_jurus);
  }
  await pool.query("UPDATE pembayaran SET jumlah_tagihan = $1 WHERE event_kontingen_id = $2 AND status = 'menunggu_pembayaran'", [total, eventKontingenId]);
}
async function bisaUbahData(eventKontingenId) {
  const { rows } = await pool.query('SELECT status FROM pembayaran WHERE event_kontingen_id = $1', [eventKontingenId]);
  if (rows.length === 0) return true;
  return rows[0].status === 'menunggu_pembayaran';
}
module.exports = { hitungUlangTagihan, bisaUbahData };
