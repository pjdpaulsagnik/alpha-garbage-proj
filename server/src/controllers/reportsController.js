const Report = require('../models/Report');
const { classifyImage } = require('../services/aiClassifier');
const {
  scoreReport,
  riskBand,
  predictDelayImpact,
  estimateResolution,
} = require('../services/riskEngine');

const CATEGORIES = Report.CATEGORIES;

function toDto(report) {
  const [longitude, latitude] = report.location.coordinates;
  return {
    id: report._id.toString(),
    clientId: report.clientId,
    trackingId: report.trackingId,
    latitude,
    longitude,
    ward: report.ward,
    photoUrl: report.photoUrl,
    reportedAt: report.reportedAt,
    status: report.status,
    category: report.category,
    description: report.description,
    aiClassification: report.aiClassification,
    riskScore: report.riskScore,
    riskBand: riskBand(report.riskScore),
    riskFactors: report.riskFactors,
    riskContext: report.riskContext,
    predictedDelayImpact: report.predictedDelayImpact,
    estimatedResolutionHours: report.estimatedResolutionHours,
    expectedAqiImprovement: report.expectedAqiImprovement,
    timeline: report.timeline,
    assignedWorker: report.assignedWorker,
    cleanedAt: report.cleanedAt,
    createdAt: report.createdAt,
  };
}

async function nextTrackingId() {
  const year = new Date().getFullYear();
  const count = await Report.countDocuments();
  return `RPT-${year}-${String(count + 1).padStart(4, '0')}`;
}

async function createReport(req, res) {
  const { clientId, latitude, longitude, reportedAt, category, description } = req.body;

  if (!req.file) {
    return res.status(400).json({ error: 'photo file is required' });
  }
  const lat = Number(latitude);
  const lng = Number(longitude);
  if (Number.isNaN(lat) || Number.isNaN(lng)) {
    return res.status(400).json({ error: 'latitude and longitude must be numbers' });
  }

  const aiClassification = await classifyImage(req.file.originalname || req.file.filename);
  const effectiveCategory =
    category && CATEGORIES.includes(category) ? category : aiClassification.category;

  const risk = scoreReport({ latitude: lat, longitude: lng, aiClassification });
  const when = reportedAt ? new Date(reportedAt) : new Date();

  const report = await Report.create({
    clientId,
    trackingId: req.body.trackingId || (await nextTrackingId()),
    location: { type: 'Point', coordinates: [lng, lat] },
    ward: risk.ward,
    photoUrl: `/uploads/${req.file.filename}`,
    reportedAt: when,
    category: effectiveCategory,
    description: description || '',
    aiClassification,
    riskScore: risk.riskScore,
    riskFactors: risk.factors,
    riskContext: {
      windSpeedKmh: risk.windSpeedKmh,
      windDirection: risk.windDirection,
      currentAqi: risk.currentAqi,
      aqiTrend7day: risk.aqiTrend7day,
    },
    predictedDelayImpact: predictDelayImpact(risk.riskScore),
    ...estimateResolution(effectiveCategory, risk.riskScore),
    timeline: [{ stage: 'Reported', timestamp: when }],
  });

  res.status(201).json(toDto(report));
}

async function listReports(req, res) {
  const { status, ward, category, from, to, clientId } = req.query;
  const filter = {};
  if (status && status !== 'all') {
    // legacy alias from the old two-state model
    filter.status = status === 'cleaned' ? 'resolved' : status;
  }
  if (ward && ward !== 'all') filter.ward = ward;
  if (category && category !== 'all') filter.category = category;
  if (clientId) filter.clientId = clientId;
  if (from || to) {
    filter.reportedAt = {};
    if (from) filter.reportedAt.$gte = new Date(from);
    if (to) filter.reportedAt.$lte = new Date(to);
  }
  const reports = await Report.find(filter).sort({ reportedAt: -1 }).populate('assignedWorker');
  res.json(reports.map(toDto));
}

// Feature 4: city-wide AI priority ranking of active reports.
async function priorityRanking(_req, res) {
  const reports = await Report.find({ status: { $in: ['pending', 'in_progress'] } })
    .sort({ riskScore: -1, reportedAt: 1 })
    .populate('assignedWorker');

  const now = Date.now();
  res.json(
    reports.map((r, i) => ({
      priorityRank: i + 1,
      reportedMinutesAgo: Math.max(0, Math.round((now - r.reportedAt.getTime()) / 60000)),
      ...toDto(r),
    })),
  );
}

async function getReport(req, res) {
  const report = await Report.findById(req.params.id).populate('assignedWorker');
  if (!report) return res.status(404).json({ error: 'not found' });
  res.json(toDto(report));
}

async function updateStatus(req, res) {
  let { status } = req.body;
  if (status === 'cleaned') status = 'resolved'; // legacy alias
  if (!Report.STATUSES.includes(status)) {
    return res.status(400).json({ error: `status must be one of ${Report.STATUSES.join(', ')}` });
  }

  const report = await Report.findById(req.params.id).populate('assignedWorker');
  if (!report) return res.status(404).json({ error: 'not found' });

  report.status = status;
  const stageForStatus = { pending: 'Reported', in_progress: 'In Progress', resolved: 'Resolved' };
  const stage = stageForStatus[status];
  if (status !== 'pending' && !report.timeline.some((t) => t.stage === stage)) {
    report.timeline.push({ stage, timestamp: new Date() });
  }
  if (status === 'resolved') {
    report.cleanedAt = new Date();
  } else {
    report.cleanedAt = null;
    // Reopening: drop Resolved from the timeline so the stepper reflects reality.
    report.timeline = report.timeline.filter((t) => t.stage !== 'Resolved');
  }
  await report.save();

  res.json(toDto(report));
}

async function assignWorker(req, res) {
  const { workerId } = req.body;
  const report = await Report.findById(req.params.id);
  if (!report) return res.status(404).json({ error: 'not found' });

  report.assignedWorker = workerId || null;
  if (workerId) {
    if (report.status === 'pending') report.status = 'in_progress';
    const Worker = require('../models/Worker');
    const worker = await Worker.findById(workerId);
    const teamName = worker ? worker.name : undefined;
    if (!report.timeline.some((t) => t.stage === 'Assigned')) {
      report.timeline.push({ stage: 'Assigned', timestamp: new Date(), team: teamName });
    }
    if (!report.timeline.some((t) => t.stage === 'In Progress')) {
      report.timeline.push({ stage: 'In Progress', timestamp: new Date() });
    }
  }
  await report.save();
  await report.populate('assignedWorker');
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

// Feature 9: citizen feedback loop — statuses for one device's submissions.
async function reportsByClient(req, res) {
  const ids = String(req.query.clientIds || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (!ids.length) return res.json([]);
  const reports = await Report.find({ clientId: { $in: ids } }).populate('assignedWorker');
  res.json(
    reports.map((r) => ({
      ...toDto(r),
      impactMessage:
        r.status === 'resolved'
          ? `Your report helped reduce ${r.ward}'s AQI by ${r.expectedAqiImprovement} points`
          : null,
    })),
  );
}

module.exports = {
  createReport,
  listReports,
  priorityRanking,
  getReport,
  updateStatus,
  assignWorker,
  reportsNear,
  reportsByClient,
};
