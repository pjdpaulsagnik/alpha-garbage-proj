const Report = require('../models/Report');
const { cityHealth } = require('../services/riskEngine');

async function summary(_req, res) {
  const [total, pending, inProgress, resolved] = await Promise.all([
    Report.countDocuments(),
    Report.countDocuments({ status: 'pending' }),
    Report.countDocuments({ status: 'in_progress' }),
    Report.countDocuments({ status: 'resolved' }),
  ]);

  const since = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);
  const trend = await Report.aggregate([
    { $match: { reportedAt: { $gte: since } } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$reportedAt' } },
        reported: { $sum: 1 },
        cleaned: { $sum: { $cond: [{ $eq: ['$status', 'resolved'] }, 1, 0] } },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  res.json({
    total,
    pending,
    inProgress,
    resolved,
    cleaned: resolved, // legacy alias for old dashboard consumers
    trend: trend.map((t) => ({ date: t._id, reported: t.reported, cleaned: t.cleaned })),
  });
}

// Feature 6: city health score — one aggregate + per-ward, worst first.
async function health(_req, res) {
  const openByWard = await Report.aggregate([
    { $match: { status: { $in: ['pending', 'in_progress'] } } },
    { $group: { _id: '$ward', count: { $sum: 1 } } },
  ]);
  const counts = Object.fromEntries(openByWard.map((w) => [w._id, w.count]));
  res.json(cityHealth(counts));
}

// Feature 8: daily digest for leadership.
async function dailySummary(_req, res) {
  const dayStart = new Date();
  dayStart.setHours(0, 0, 0, 0);

  const todays = await Report.find({ reportedAt: { $gte: dayStart } }).lean();
  const resolvedToday = todays.filter((r) => r.status === 'resolved');
  const pendingToday = todays.filter((r) => r.status !== 'resolved');

  // Response time = Reported → first Assigned/In Progress timeline entry.
  const responseTimes = todays
    .map((r) => {
      const reported = r.timeline?.find((t) => t.stage === 'Reported');
      const responded = r.timeline?.find((t) => t.stage === 'Assigned' || t.stage === 'In Progress');
      if (!reported || !responded) return null;
      return (new Date(responded.timestamp) - new Date(reported.timestamp)) / 60000;
    })
    .filter((v) => v !== null && v >= 0);
  const avgResponseTimeMinutes = responseTimes.length
    ? Math.round(responseTimes.reduce((s, v) => s + v, 0) / responseTimes.length)
    : null;

  const byWard = {};
  for (const r of todays) {
    if (!r.ward) continue;
    byWard[r.ward] = byWard[r.ward] || { reports: 0, riskSum: 0 };
    byWard[r.ward].reports += 1;
    byWard[r.ward].riskSum += r.riskScore || 0;
  }
  const worstWards = Object.entries(byWard)
    .sort((a, b) => b[1].riskSum - a[1].riskSum)
    .slice(0, 3)
    .map(([ward, v]) => ({ ward, reports: v.reports, avgRisk: Math.round(v.riskSum / v.reports) }));

  const openByWard = await Report.aggregate([
    { $match: { status: { $in: ['pending', 'in_progress'] } } },
    { $group: { _id: '$ward', count: { $sum: 1 } } },
  ]);
  const healthData = cityHealth(Object.fromEntries(openByWard.map((w) => [w._id, w.count])));

  const byCategory = {};
  for (const r of todays) byCategory[r.category] = (byCategory[r.category] || 0) + 1;

  res.json({
    reportDate: new Date().toISOString().slice(0, 10),
    totalReports: todays.length,
    avgResponseTimeMinutes,
    resolved: resolvedToday.length,
    pending: pendingToday.length,
    worstWards,
    byCategory,
    cityHealthScore: healthData.cityHealthScore,
    cityHealthScoreTrend: healthData.trend,
  });
}

module.exports = { summary, health, dailySummary };
