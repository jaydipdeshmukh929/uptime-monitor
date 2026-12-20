const cron = require('node-cron');
const Monitor = require('../models/Monitor');
const Check = require('../models/Check');
const Incident = require('../models/Incident');
const { probe } = require('./checker');

const BATCH_SIZE = 10;
let running = false;

// Saves the check and opens/closes incidents when status changes
async function recordResult(monitor, result) {
  await Check.create({ monitor: monitor._id, ...result });

  const previous = monitor.currentStatus;
  if (result.status === 'down' && previous !== 'down') {
    const open = await Incident.findOne({ monitor: monitor._id, resolvedAt: null });
    if (!open) await Incident.create({ monitor: monitor._id, reason: result.error });
  } else if (result.status === 'up' && previous === 'down') {
    const open = await Incident.findOne({ monitor: monitor._id, resolvedAt: null });
    if (open) {
      open.resolvedAt = new Date();
      open.durationMs = open.resolvedAt - open.startedAt;
      await open.save();
    }
  }
  await Monitor.updateOne({ _id: monitor._id }, { currentStatus: result.status });
}

async function runDueChecks() {
  if (running) return; // don't overlap with a slow previous run
  running = true;
  try {
    const now = Date.now();
    const due = await Monitor.find({
      isActive: true,
      $or: [
        { lastCheckedAt: null },
        {
          $expr: {
            $lte: [
              '$lastCheckedAt',
              { $subtract: [new Date(now + 5000), { $multiply: ['$intervalMinutes', 60000] }] },
            ],
          },
        },
      ],
    });

    for (let i = 0; i < due.length; i += BATCH_SIZE) {
      const batch = due.slice(i, i + BATCH_SIZE);
      await Promise.allSettled(
        batch.map(async (m) => {
          await Monitor.updateOne({ _id: m._id }, { lastCheckedAt: new Date() });
          const result = await probe(m);
          await recordResult(m, result);
        })
      );
    }
  } catch (err) {
    console.error('Scheduler error:', err.message);
  } finally {
    running = false;
  }
}

function startScheduler() {
  cron.schedule('* * * * *', runDueChecks);
  console.log('Scheduler started (runs every minute)');
}

module.exports = { startScheduler, runDueChecks, recordResult };