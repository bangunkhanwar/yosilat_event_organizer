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
router.get('/events/:eventId/rekap', adminController.rekapEvent);

// Atlet
router.put('/atlet/:id/nomor', adminController.setNomorPertandingan);
router.put('/atlet/:id/verifikasi', adminController.verifikasiAtlet);

// Pembayaran
router.get('/pembayaran', pembayaranController.listAdmin);
router.put('/pembayaran/:id/verifikasi', pembayaranController.verifikasi);
router.get('/pembayaran/:id/kwitansi', pembayaranController.getKwitansiAdmin);

// Master data lama
router.get(
  '/master/kategori-usia',
  adminController.listKategoriUsia
);

router.get(
  '/master/kategori-jurus',
  adminController.listKategoriJurus
);

router.get(
  '/master/kelas-tanding',
  adminController.listKelasTanding
);

// Master Jurus per Event
router.get(
  '/events/:eventId/master/kategori-jurus',
  adminController.listKategoriJurusPerEvent
);

router.post(
  '/master/kategori-jurus',
  adminController.createKategoriJurus
);

router.put(
  '/master/kategori-jurus/:id',
  adminController.updateKategoriJurus
);

router.delete(
  '/master/kategori-jurus/:id',
  adminController.deleteKategoriJurus
);

router.put(
  '/events/:eventId/master/kategori-jurus/:id/harga',
  adminController.setHargaKategoriJurusEvent
);

router.delete(
  '/events/:eventId/master/kategori-jurus/:id/harga',
  adminController.hapusHargaKategoriJurusEvent
);

// Master Tanding per Event
router.get(
  '/events/:eventId/master/kelas-tanding',
  adminController.listKelasTandingPerEvent
);

router.post(
  '/master/kelas-tanding',
  adminController.createKelasTanding
);

router.put(
  '/master/kelas-tanding/:id',
  adminController.updateKelasTanding
);

router.delete(
  '/master/kelas-tanding/:id',
  adminController.deleteKelasTanding
);

router.put(
  '/events/:eventId/master/kelas-tanding/:id/harga',
  adminController.setHargaKelasTandingEvent
);

router.delete(
  '/events/:eventId/master/kelas-tanding/:id/harga',
  adminController.hapusHargaKelasTandingEvent
);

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

// Rekening pembayaran
router.get('/rekening', adminController.listRekening);
router.post('/rekening', adminController.createRekening);
router.put('/rekening/:id', adminController.updateRekening);
router.delete('/rekening/:id', adminController.deleteRekening);

module.exports = router;