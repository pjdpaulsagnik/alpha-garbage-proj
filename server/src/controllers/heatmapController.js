const Report = require('../models/Report');

// MapLibre/Deck.gl-style heatmap: a GeoJSON point per report, weighted equally.
// The client's heatmap layer handles kernel-density rendering, so no server-side
// image needs to be generated.
async function heatmapGeoJson(req, res) {
  const { status = 'pending' } = req.query;
  const filter = status === 'all' ? {} : { status };
  const reports = await Report.find(filter, 'location').lean();

  res.json({
    type: 'FeatureCollection',
    features: reports.map((r) => ({
      type: 'Feature',
      geometry: r.location,
      properties: { weight: 1 },
    })),
  });
}

// Grid-bucketed hotspot ranking, useful for a "top hotspots" list in the sidebar.
async function hotspots(req, res) {
  const gridMeters = Number(process.env.HOTSPOT_GRID_METERS || 250);
  const degreesPerMeter = 1 / 111320; // approx at the equator, fine for MVP-scale clustering
  const cell = gridMeters * degreesPerMeter;

  const buckets = await Report.aggregate([
    { $match: { status: 'pending' } },
    {
      $group: {
        _id: {
          lat: {
            $multiply: [{ $floor: { $divide: [{ $arrayElemAt: ['$location.coordinates', 1] }, cell] } }, cell],
          },
          lng: {
            $multiply: [{ $floor: { $divide: [{ $arrayElemAt: ['$location.coordinates', 0] }, cell] } }, cell],
          },
        },
        count: { $sum: 1 },
      },
    },
    { $sort: { count: -1 } },
    { $limit: 50 },
  ]);

  res.json(
    buckets.map((b) => ({
      latitude: b._id.lat + cell / 2,
      longitude: b._id.lng + cell / 2,
      count: b.count,
    })),
  );
}

module.exports = { heatmapGeoJson, hotspots };
