const express = require('express'); const router = express.Router({ mergeParams: true });
const officialController = require('../controllers/official.controller');
const { requireUser } = require('../middleware/auth.middleware');
const { uploadOfficialFoto } = require('../middleware/upload.middleware');
router.use(requireUser);
router.get('/', officialController.list);
router.post('/', uploadOfficialFoto.single('foto'), officialController.create);
router.delete('/:officialId', officialController.remove);
module.exports = router;
