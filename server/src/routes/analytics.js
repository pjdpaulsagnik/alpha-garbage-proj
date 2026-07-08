const express = require('express');
const controller = require('../controllers/analyticsController');

const router = express.Router();

router.get('/summary', controller.summary);
router.get('/health', controller.health);
router.get('/daily-summary', controller.dailySummary);

module.exports = router;
