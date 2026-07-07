const express = require('express');
const controller = require('../controllers/heatmapController');

const router = express.Router();

router.get('/', controller.heatmapGeoJson);
router.get('/hotspots', controller.hotspots);

module.exports = router;
