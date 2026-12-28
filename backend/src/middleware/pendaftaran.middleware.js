const pool = require('../config/db');
const asyncHandler = require('./asyncHandler');
const { PERIODE_EVENT_SQL } = require('../services/event-period.service');

module.exports = asyncHandler(async (req, res, next) => {
  const { rows } = await pool.query(
    `SELECT ${PERIODE_EVENT_SQL}
     FROM event_kontingen ek
     JOIN events e ON e.id = ek.event_id
     JOIN kontingen k ON k.id = ek.kontingen_id
     WHERE ek.id = $1 AND k.user_id = $2`,
    [req.params.ekId, req.user.id]
  );

  if (!rows.length) {
    return res.status(404).json({
      message: 'Data kontingen/event tidak ditemukan.',
    });
  }

  if (!rows[0].pendaftaran_dibuka) {
    return res.status(409).json({
      message: 'Pendaftaran event ditutup atau tanggal penutupan belum diatur.',
    });
  }

  next();
});