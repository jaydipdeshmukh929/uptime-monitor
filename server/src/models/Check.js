const mongoose = require('mongoose');

const checkSchema = new mongoose.Schema({
  monitor: { type: mongoose.Schema.Types.ObjectId, ref: 'Monitor', required: true },
  status: { type: String, enum: ['up', 'down'], required: true },
  responseTimeMs: { type: Number, default: null },
  statusCode: { type: Number, default: null },
  error: { type: String, default: null },
  checkedAt: { type: Date, default: Date.now },
});

// History and stats queries: latest checks for one monitor
checkSchema.index({ monitor: 1, checkedAt: -1 });
// TTL: MongoDB deletes checks older than 30 days automatically
checkSchema.index({ checkedAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 30 });

module.exports = mongoose.model('Check', checkSchema);