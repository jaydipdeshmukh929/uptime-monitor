const mongoose = require('mongoose');

const monitorSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    url: { type: String, required: true, trim: true },
    intervalMinutes: { type: Number, default: 5, min: 1, max: 60 },
    expectedStatus: { type: Number, default: 200, min: 100, max: 599 },
    isActive: { type: Boolean, default: true },
    currentStatus: { type: String, enum: ['unknown', 'up', 'down'], default: 'unknown' },
    lastCheckedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// The scheduler's "which monitors are due?" query uses this
monitorSchema.index({ isActive: 1, lastCheckedAt: 1 });

router.get('/:id/stats', c.stats);
router.get('/:id/checks', c.checks);
module.exports = mongoose.model('Monitor', monitorSchema);