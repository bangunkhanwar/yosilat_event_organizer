const pool = require('../config/db');
async function hitungUlangTagihan(eventKontingenId) {
  const { rows: totalRows } = await pool.query(
    `
      SELECT
        COALESCE(
          SUM(
            CASE
              WHEN a.jenis_tanding_jurus = 'TANDING'
              THEN COALESCE(
                eht.biaya,
                e.biaya_tanding,
                0
              )

              WHEN a.jenis_tanding_jurus = 'JURUS'
              THEN COALESCE(
                ehj.biaya,
                e.biaya_jurus,
                0
              )

              ELSE 0
            END
          ),
          0
        ) AS total
      FROM atlet a

      JOIN event_kontingen ek
        ON ek.id = a.event_kontingen_id

      JOIN events e
        ON e.id = ek.event_id

      LEFT JOIN event_harga_tanding eht
        ON eht.event_id = ek.event_id
        AND eht.kelas_tanding_id = a.kelas_tanding_id

      LEFT JOIN event_harga_jurus ehj
        ON ehj.event_id = ek.event_id
        AND ehj.kategori_jurus_id = a.kategori_jurus_id

      WHERE a.event_kontingen_id = $1
        AND a.pembayaran_id IS NULL
    `,
    [eventKontingenId]
  );

  const total = Number(totalRows[0]?.total || 0);

  const { rows: pendingRows } = await pool.query(
    `
      SELECT id
      FROM pembayaran
      WHERE event_kontingen_id = $1
        AND status = 'menunggu_pembayaran'
    `,
    [eventKontingenId]
  );

  if (pendingRows.length > 0) {
    if (total > 0) {
      await pool.query(
        `
          UPDATE pembayaran
          SET jumlah_tagihan = $1
          WHERE id = $2
        `,
        [total, pendingRows[0].id]
      );
    } else {
      await pool.query(
        `
          DELETE FROM pembayaran
          WHERE id = $1
        `,
        [pendingRows[0].id]
      );
    }
  } else if (total > 0) {
    await pool.query(
      `
        INSERT INTO pembayaran (
          event_kontingen_id,
          jumlah_tagihan,
          status
        )
        VALUES (
          $1,
          $2,
          'menunggu_pembayaran'
        )
      `,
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