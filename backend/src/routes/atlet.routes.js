const express = require('express'); const router = express.Router({ mergeParams: true });
const atletController = require('../controllers/atlet.controller');
const { requireUser } = require('../middleware/auth.middleware');
const cekPendaftaranDibuka = require('../middleware/pendaftaran.middleware');
const multer = require('multer'); const path = require('path'); const crypto = require('crypto');
const UPLOAD_ROOT = path.join(__dirname, '..', '..', 'uploads');
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(UPLOAD_ROOT, file.fieldname)),
  filename: (req, file, cb) => { const ext = path.extname(file.originalname).toLowerCase(); cb(null, Date.now() + '-' + crypto.randomBytes(16).toString('hex') + ext); }
});
const ALLOWED_MIME = new Set(['image/jpeg','image/png','image/webp','application/pdf']);
const uploadAtletFiles = multer({
  storage, limits: { fileSize: Number(process.env.MAX_UPLOAD_MB || 5) * 1024 * 1024 },
  fileFilter: (req, file, cb) => { if (!ALLOWED_MIME.has(file.mimetype)) return cb(new Error('Format file tidak didukung. Gunakan JPG, PNG, WEBP, atau PDF.')); cb(null, true); }
}).fields([{ name: 'pas_foto', maxCount:1 }, { name: 'kartu_keluarga', maxCount:1 }, { name: 'ktp', maxCount:1 }]);
router.use(requireUser);
router.get('/', atletController.list);
router.post(
  '/',
  cekPendaftaranDibuka,
  uploadAtletFiles,
  cekPendaftaranDibuka,
  atletController.create
);
router.put('/', uploadAtletFiles, atletController.update);
router.delete('/:atletId', atletController.remove);
module.exports = router;
