const express = require('express');
const { upload } = require('../middleware/upload');
const controller = require('../controllers/reportsController');

const router = express.Router();

router.post('/', upload.single('photo'), controller.createReport);
router.get('/', controller.listReports);
router.get('/priority', controller.priorityRanking);
router.get('/by-client', controller.reportsByClient);
router.get('/near', controller.reportsNear);
router.get('/:id', controller.getReport);
router.patch('/:id/status', controller.updateStatus);
router.patch('/:id/assign', controller.assignWorker);

module.exports = router;
