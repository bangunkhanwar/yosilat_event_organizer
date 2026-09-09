const express = require('express');
const router = express.Router();
const adminController = require('../controllers/admin.controller');

// Endpoint publik untuk master data
router.get('/kategori-usia', adminController.listKategoriUsia);
router.get('/kelas-tanding', adminController.listKelasTanding);
router.get('/kategori-jurus', adminController.listKategoriJurus);
router.get('/rekening', adminController.listRekeningAktif);

module.exports = router;