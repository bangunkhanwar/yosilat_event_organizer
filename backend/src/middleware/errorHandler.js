const multer = require('multer');
function errorHandler(err, req, res, next) {
  console.error(err);
  if (err instanceof multer.MulterError) return res.status(400).json({ message: 'Upload gagal: ' + err.message });
  if (err.message && err.message.includes('Format file tidak didukung')) return res.status(400).json({ message: err.message });
  if (err.code === '23505') return res.status(409).json({ message: 'Data sudah ada / duplikat.' });
  if (err.code === '23503') return res.status(400).json({ message: 'Referensi data tidak valid.' });
  if (err.code === '23514') return res.status(400).json({ message: 'Data tidak sesuai aturan.' });
  const status = err.status || 500;
  const message = status === 500 ? 'Terjadi kesalahan pada server.' : err.message;
  res.status(status).json({ message });
}
module.exports = errorHandler;
