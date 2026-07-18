const multer = require('multer');
const path = require('path');
const crypto = require('crypto');
const UPLOAD_ROOT = path.join(__dirname, '..', '..', 'uploads');
const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp', 'application/pdf']);
const MAX_BYTES = Number(process.env.MAX_UPLOAD_MB || 5) * 1024 * 1024;
function makeStorage(subfolder) {
  return multer.diskStorage({
    destination: (req, file, cb) => cb(null, path.join(UPLOAD_ROOT, subfolder)),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      const unique = crypto.randomBytes(16).toString('hex');
      cb(null, Date.now() + '-' + unique + ext);
    },
  });
}
function fileFilter(req, file, cb) {
  if (!ALLOWED_MIME.has(file.mimetype)) return cb(new Error('Format file tidak didukung. Gunakan JPG, PNG, WEBP, atau PDF.'));
  cb(null, true);
}
function buatUploader(subfolder) {
  return multer({ storage: makeStorage(subfolder), fileFilter, limits: { fileSize: MAX_BYTES } });
}
module.exports = {
  uploadPasFoto: buatUploader('pas_foto'),
  uploadKartuKeluarga: buatUploader('kartu_keluarga'),
  uploadKtp: buatUploader('ktp'),
  uploadBuktiTransfer: buatUploader('bukti_transfer'),
  uploadOfficialFoto: buatUploader('official'),
  uploadProposal: buatUploader('proposal'),
};
