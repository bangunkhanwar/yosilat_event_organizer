const pool = require('../config/db');
async function getOwnedEventKontingen(userId, eventKontingenId) {
  const { rows } = await pool.query('SELECT ek.*, k.user_id, k.nama_kontingen FROM event_kontingen ek JOIN kontingen k ON k.id = ek.kontingen_id WHERE ek.id = $1 AND k.user_id = $2', [eventKontingenId, userId]);
  return rows[0] || null;
}
module.exports = { getOwnedEventKontingen };
