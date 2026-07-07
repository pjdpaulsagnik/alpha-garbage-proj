const express = require('express');
const controller = require('../controllers/workersController');

const router = express.Router();

router.get('/', controller.listWorkers);
router.post('/', controller.createWorker);

module.exports = router;
