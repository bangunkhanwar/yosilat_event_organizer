const pool = require('../config/db');

// Hitung total biaya untuk sekumpulan atlet (array id).
// Dipakai saat membuat tagihan/kwitansi baru.
async function hitungTotalAtletIds(atletIds) {
  if (!atletIds || atletIds.length === 0) return 0;
  const { rows } = await pool.query(
    `
      SELECT
        COALESCE(
          SUM(
            CASE
              WHEN a.jenis_tanding_jurus = 'TANDING'
              THEN COALESCE(eht.biaya, e.biaya_tanding, 0)

              WHEN a.jenis_tanding_jurus = 'JURUS'
              THEN (
                SELECT COALESCE(SUM(COALESCE(ehj.biaya, e.biaya_jurus, 0)), 0)
                FROM atlet_jurus aj
                LEFT JOIN event_harga_jurus ehj
                  ON ehj.event_id = ek.event_id
                  AND ehj.kategori_jurus_id = aj.kategori_jurus_id
                WHERE aj.atlet_id = a.id
              )

              ELSE 0
            END
          ),
          0
        ) AS total
      FROM atlet a
      JOIN event_kontingen ek ON ek.id = a.event_kontingen_id
      JOIN events e ON e.id = ek.event_id
      LEFT JOIN event_harga_tanding eht
        ON eht.event_id = ek.event_id
        AND eht.kelas_tanding_id = a.kelas_tanding_id
      WHERE a.id = ANY($1::uuid[])
    `,
    [atletIds]
  );
  return Number(rows[0]?.total || 0);
}

// Hitung ulang jumlah tagihan semua kwitansi berstatus "menunggu_pembayaran"
// milik sebuah kontingen, berdasarkan atlet yang sudah ter-link (pembayaran_id).
async function hitungUlangTagihan(eventKontingenId, db = pool) {
  await db.query(
    `
      UPDATE pembayaran p
      SET jumlah_tagihan = COALESCE((
        SELECT SUM(
          CASE
            WHEN a.jenis_tanding_jurus = 'TANDING'
            THEN COALESCE(eht.biaya, e.biaya_tanding, 0)

            WHEN a.jenis_tanding_jurus = 'JURUS'
            THEN (
              SELECT COALESCE(SUM(COALESCE(ehj.biaya, e.biaya_jurus, 0)), 0)
              FROM atlet_jurus aj
              LEFT JOIN event_harga_jurus ehj
                ON ehj.event_id = ek.event_id
                AND ehj.kategori_jurus_id = aj.kategori_jurus_id
              WHERE aj.atlet_id = a.id
            )

            ELSE 0
          END
        )
        FROM atlet a
        JOIN event_kontingen ek ON ek.id = a.event_kontingen_id
        JOIN events e ON e.id = ek.event_id
        LEFT JOIN event_harga_tanding eht
          ON eht.event_id = ek.event_id
          AND eht.kelas_tanding_id = a.kelas_tanding_id
        WHERE a.pembayaran_id = p.id
      ), 0)
      WHERE p.event_kontingen_id = $1
        AND p.status = 'menunggu_pembayaran'
    `,
    [eventKontingenId]
  );
}

async function bisaUbahData(atletId) {
  const { rows } = await pool.query('SELECT pembayaran_id FROM atlet WHERE id = $1', [atletId]);
  if (rows.length === 0) return true;
  return rows[0].pembayaran_id === null;
}

module.exports = { hitungUlangTagihan, hitungTotalAtletIds, bisaUbahData };