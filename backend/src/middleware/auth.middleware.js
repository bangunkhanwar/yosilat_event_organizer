const jwt = require('jsonwebtoken');
function getTokenFromHeader(req) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  return (scheme === 'Bearer' && token) ? token : null;
}
function requireUser(req, res, next) {
  const token = getTokenFromHeader(req);
  if (!token) return res.status(401).json({ message: 'Silakan login terlebih dahulu.' });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (payload.role !== 'user') return res.status(403).json({ message: 'Akses ditolak.' });
    req.user = payload;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Sesi login tidak valid atau sudah kedaluwarsa.' });
  }
}
function requireAdmin(req, res, next) {
  const token = getTokenFromHeader(req);
  if (!token) return res.status(401).json({ message: 'Silakan login sebagai admin.' });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (payload.role !== 'admin') return res.status(403).json({ message: 'Akses ditolak.' });
    req.admin = payload;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Sesi admin tidak valid atau sudah kedaluwarsa.' });
  }
}
module.exports = { requireUser, requireAdmin };
