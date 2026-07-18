const express = require('express'); const router = express.Router();
const eventsController = require('../controllers/events.controller');
router.get('/', eventsController.listPublik);
router.get('/:slug', eventsController.detailPublik);
module.exports = router;
