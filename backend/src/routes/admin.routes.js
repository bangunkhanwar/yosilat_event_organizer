const express = require('express');
const router = express.Router();
const { requireAdmin } = require('../middleware/auth.middleware');
const { uploadProposal } = require('../middleware/upload.middleware');

const eventsController = require('../controllers/events.controller');
const adminController = require('../controllers/admin.controller');
const pembayaranController = require('../controllers/pembayaran.controller');

router.use(requireAdmin);

// Kelola event
router.get('/events', eventsController.listAdmin);
router.post('/events', eventsController.create);
router.put('/events/:id', eventsController.update);
router.delete('/events/:id', eventsController.remove);
router.post('/events/:id/proposal', uploadProposal.single('proposal'), eventsController.uploadProposalFile);

// Kepesertaan
router.get('/events/:eventId/kontingen', adminController.listKontingenPerEvent);
router.get('/event-kontingen/:id', adminController.detailEventKontingen);
router.get('/events/:id/export', adminController.exportEventExcel);
router.get('/events/:id/export-template', adminController.exportEventExcelTemplate);

// Atlet
router.put('/atlet/:id/nomor', adminController.setNomorPertandingan);
router.put('/atlet/:id/verifikasi', adminController.verifikasiAtlet);

// Pembayaran
router.get('/pembayaran', pembayaranController.listAdmin);
router.put('/pembayaran/:id/verifikasi', pembayaranController.verifikasi);

// Master data (read-only untuk versi awal)
router.get('/master/kategori-usia', adminController.listKategoriUsia);
router.get('/master/kategori-jurus', adminController.listKategoriJurus);
router.get('/master/kelas-tanding', adminController.listKelasTanding);

// CRUD Kontingen
router.get('/kontingen', adminController.listAllKontingen);
router.post('/kontingen', adminController.createKontingen);
router.put('/kontingen/:id', adminController.updateKontingen);
router.delete('/kontingen/:id', adminController.deleteKontingen);

// CRUD Atlet (admin)
router.post('/atlet', adminController.createAtlet);
router.put('/atlet/:id', adminController.updateAtlet);
router.delete('/atlet/:id', adminController.deleteAtlet);

// CRUD Official (admin)
router.post('/official', adminController.createOfficial);
router.put('/official/:id', adminController.updateOfficial);
router.delete('/official/:id', adminController.deleteOfficial);

router.get('/atlet-summary', adminController.totalAtlet);
router.get('/official-summary', adminController.totalOfficial);
router.get('/official', adminController.listAllOfficial);

module.exports = router;