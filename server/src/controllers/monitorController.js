const Monitor = require('../models/Monitor');
const Check = require('../models/Check');
const Incident = require('../models/Incident');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { assertPublicUrl } = require('../utils/urlSafety');

const FIELDS = ['name', 'url', 'intervalMinutes', 'expectedStatus', 'isActive'];
const pick = (obj) => Object.fromEntries(FIELDS.filter((f) => obj[f] !== undefined).map((f) => [f, obj[f]]));

async function findOwned(req) {
  const monitor = await Monitor.findOne({ _id: req.params.id, user: req.user._id });
  if (!monitor) throw new AppError('Monitor not found', 404);
  return monitor;
}

async function checkUrl(url) {
  try {
    await assertPublicUrl(url);
  } catch (e) {
    throw new AppError(e.message, 400, [{ field: 'url', message: e.message }]);
  }
}

exports.list = asyncHandler(async (req, res) => {
  const filter = { user: req.user._id };
  if (req.query.status) filter.currentStatus = req.query.status;
  if (req.query.search) {
    const escaped = req.query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.name = new RegExp(escaped, 'i');
  }
  const monitors = await Monitor.find(filter).sort({ createdAt: -1 });
  res.json({ monitors });
});

exports.create = asyncHandler(async (req, res) => {
  const data = pick(req.body);
  await checkUrl(data.url);
  const monitor = await Monitor.create({ ...data, user: req.user._id });
  res.status(201).json({ monitor });
});

exports.get = asyncHandler(async (req, res) => {
  res.json({ monitor: await findOwned(req) });
});

exports.update = asyncHandler(async (req, res) => {
  const monitor = await findOwned(req);
  const data = pick(req.body);
  if (data.url && data.url !== monitor.url) await checkUrl(data.url);
  Object.assign(monitor, data);
  await monitor.save();
  res.json({ monitor });
});

exports.remove = asyncHandler(async (req, res) => {
  const monitor = await findOwned(req);
  await Promise.all([
    Check.deleteMany({ monitor: monitor._id }),
    Incident.deleteMany({ monitor: monitor._id }),
  ]);
  await monitor.deleteOne();
  res.status(204).end();
});

exports.stats = asyncHandler(async (req, res) => {
  const monitor = await findOwned(req);
  const hours = Math.min(Math.max(parseInt(req.query.hours, 10) || 24, 1), 720);
  const since = new Date(Date.now() - hours * 3600 * 1000);

  const [agg] = await Check.aggregate([
    { $match: { monitor: monitor._id, checkedAt: { $gte: since } } },
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        up: { $sum: { $cond: [{ $eq: ['$status', 'up'] }, 1, 0] } },
        avgResponseMs: { $avg: '$responseTimeMs' },
      },
    },
  ]);

  const incidents = await Incident.find({ monitor: monitor._id }).sort({ startedAt: -1 }).limit(10);
  res.json({
    hours,
    totalChecks: agg?.total || 0,
    uptimePercent: agg ? Number(((agg.up / agg.total) * 100).toFixed(2)) : null,
    avgResponseMs: agg?.avgResponseMs ? Math.round(agg.avgResponseMs) : null,
    incidents,
  });
});

exports.checks = asyncHandler(async (req, res) => {
  const monitor = await findOwned(req);
  const limit = Math.min(parseInt(req.query.limit, 10) || 50, 200);
  const checks = await Check.find({ monitor: monitor._id }).sort({ checkedAt: -1 }).limit(limit);
  res.json({ checks: checks.reverse() }); // oldest first, ready for a chart
});