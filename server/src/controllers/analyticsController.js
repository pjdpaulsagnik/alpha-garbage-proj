const Report = require('../models/Report');

async function summary(_req, res) {
  const [total, pending, cleaned] = await Promise.all([
    Report.countDocuments(),
    Report.countDocuments({ status: 'pending' }),
    Report.countDocuments({ status: 'cleaned' }),
  ]);

  const since = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);
  const trend = await Report.aggregate([
    { $match: { reportedAt: { $gte: since } } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$reportedAt' } },
        reported: { $sum: 1 },
        cleaned: { $sum: { $cond: [{ $eq: ['$status', 'cleaned'] }, 1, 0] } },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  res.json({
    total,
    pending,
    cleaned,
    trend: trend.map((t) => ({ date: t._id, reported: t.reported, cleaned: t.cleaned })),
  });
}

module.exports = { summary };
