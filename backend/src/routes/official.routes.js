const express = require('express'); const router = express.Router({ mergeParams: true });
const officialController = require('../controllers/official.controller');
const { requireUser } = require('../middleware/auth.middleware');
const cekPendaftaranDibuka = require('../middleware/pendaftaran.middleware');
const { uploadOfficialFoto } = require('../middleware/upload.middleware');
router.use(requireUser);
router.get('/', officialController.list);
router.post(
  '/',
  cekPendaftaranDibuka,
  uploadOfficialFoto.single('foto'),
  cekPendaftaranDibuka,
  officialController.create
);
router.put('/:officialId', uploadOfficialFoto.single('foto'), officialController.update);
router.delete('/:officialId', officialController.remove);
module.exports = router;
