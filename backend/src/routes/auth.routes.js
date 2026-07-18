const express = require('express'); const router = express.Router();
const authController = require('../controllers/auth.controller');
const { requireUser } = require('../middleware/auth.middleware');
router.post('/google', authController.loginGoogle);
router.post('/admin/login', authController.loginAdmin);
router.get('/me', requireUser, authController.me);
module.exports = router;
