const Report = require('../models/Report');

function toDto(report) {
  const [longitude, latitude] = report.location.coordinates;
  return {
    id: report._id.toString(),
    clientId: report.clientId,
    latitude,
    longitude,
    photoUrl: report.photoUrl,
    reportedAt: report.reportedAt,
    status: report.status,
    assignedWorker: report.assignedWorker,
    cleanedAt: report.cleanedAt,
    createdAt: report.createdAt,
  };
}

async function createReport(req, res) {
  const { clientId, latitude, longitude, reportedAt } = req.body;

  if (!req.file) {
    return res.status(400).json({ error: 'photo file is required' });
  }
  const lat = Number(latitude);
  const lng = Number(longitude);
  if (Number.isNaN(lat) || Number.isNaN(lng)) {
    return res.status(400).json({ error: 'latitude and longitude must be numbers' });
  }

  const report = await Report.create({
    clientId,
    location: { type: 'Point', coordinates: [lng, lat] },
    photoUrl: `/uploads/${req.file.filename}`,
    reportedAt: reportedAt ? new Date(reportedAt) : new Date(),
  });

  res.status(201).json(toDto(report));
}

async function listReports(req, res) {
  const { status } = req.query;
  const filter = status ? { status } : {};
  const reports = await Report.find(filter).sort({ reportedAt: -1 }).populate('assignedWorker');
  res.json(reports.map(toDto));
}

async function getReport(req, res) {
  const report = await Report.findById(req.params.id).populate('assignedWorker');
  if (!report) return res.status(404).json({ error: 'not found' });
  res.json(toDto(report));
}

async function updateStatus(req, res) {
  const { status } = req.body;
  if (!['pending', 'cleaned'].includes(status)) {
    return res.status(400).json({ error: 'status must be pending or cleaned' });
  }
  const report = await Report.findByIdAndUpdate(
    req.params.id,
    { status, cleanedAt: status === 'cleaned' ? new Date() : null },
    { new: true },
  );
  if (!report) return res.status(404).json({ error: 'not found' });
  res.json(toDto(report));
}

async function assignWorker(req, res) {
  const { workerId } = req.body;
  const report = await Report.findByIdAndUpdate(
    req.params.id,
    { assignedWorker: workerId || null },
    { new: true },
  ).populate('assignedWorker');
  if (!report) return res.status(404).json({ error: 'not found' });
  res.json(toDto(report));
}

async function reportsNear(req, res) {
  const { lat, lng, radiusMeters = 500 } = req.query;
  const reports = await Report.find({
    location: {
      $near: {
        $geometry: { type: 'Point', coordinates: [Number(lng), Number(lat)] },
        $maxDistance: Number(radiusMeters),
      },
    },
  }).populate('assignedWorker');
  res.json(reports.map(toDto));
}

module.exports = {
  createReport,
  listReports,
  getReport,
  updateStatus,
  assignWorker,
  reportsNear,
};
