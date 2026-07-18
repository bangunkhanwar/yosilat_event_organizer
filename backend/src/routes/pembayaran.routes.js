const express = require('express'); const router = express.Router({ mergeParams: true });
const pembayaranController = require('../controllers/pembayaran.controller');
const { requireUser } = require('../middleware/auth.middleware');
const { uploadBuktiTransfer } = require('../middleware/upload.middleware');
router.use(requireUser);
router.get('/', pembayaranController.getMilikSaya);
router.post('/bukti-transfer', uploadBuktiTransfer.single('bukti_transfer'), pembayaranController.uploadBukti);
module.exports = router;
