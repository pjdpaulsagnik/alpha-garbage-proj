const express = require('express');
const controller = require('../controllers/analyticsController');

const router = express.Router();

router.get('/summary', controller.summary);

module.exports = router;
