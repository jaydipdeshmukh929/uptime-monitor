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