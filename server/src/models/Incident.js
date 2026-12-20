const mongoose = require('mongoose');

const incidentSchema = new mongoose.Schema({
  monitor: { type: mongoose.Schema.Types.ObjectId, ref: 'Monitor', required: true },
  startedAt: { type: Date, required: true, default: Date.now },
  resolvedAt: { type: Date, default: null },
  durationMs: { type: Number, default: null },
  reason: { type: String, default: null },
});

incidentSchema.index({ monitor: 1, startedAt: -1 });
incidentSchema.index({ monitor: 1, resolvedAt: 1 });

module.exports = mongoose.model('Incident', incidentSchema);