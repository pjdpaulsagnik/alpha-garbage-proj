const mongoose = require('mongoose');

const CATEGORIES = ['Smoke', 'Garbage Burning', 'Industrial Emission', 'Dust', 'Vehicle Emission', 'Other'];
const STATUSES = ['pending', 'in_progress', 'resolved'];
const TIMELINE_STAGES = ['Reported', 'Assigned', 'In Progress', 'Resolved'];

const reportSchema = new mongoose.Schema(
  {
    clientId: { type: String, index: true },
    trackingId: { type: String, index: true },
    location: {
      type: { type: String, enum: ['Point'], required: true, default: 'Point' },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: true,
      },
    },
    ward: { type: String, index: true },
    photoUrl: { type: String, required: true },
    reportedAt: { type: Date, required: true },
    status: { type: String, enum: STATUSES, default: 'pending', index: true },
    category: { type: String, enum: CATEGORIES, default: 'Other' },
    description: { type: String, default: '' },
    aiClassification: {
      category: String,
      confidence: Number,
      severityEstimate: String,
      notes: String,
    },
    riskScore: { type: Number, default: 0, index: true },
    riskFactors: {
      ai_severity_weight: Number,
      weather_impact: Number,
      historical_aqi_trend: Number,
      traffic_density: Number,
    },
    riskContext: {
      windSpeedKmh: Number,
      windDirection: String,
      currentAqi: Number,
      aqiTrend7day: [Number],
    },
    predictedDelayImpact: {
      hours: Number,
      aqiIncrease: Number,
    },
    estimatedResolutionHours: { type: Number, default: 3 },
    expectedAqiImprovement: { type: Number, default: 15 },
    timeline: [
      {
        stage: { type: String, enum: TIMELINE_STAGES },
        timestamp: Date,
        team: String,
      },
    ],
    assignedWorker: { type: mongoose.Schema.Types.ObjectId, ref: 'Worker', default: null },
    cleanedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

reportSchema.index({ location: '2dsphere' });

module.exports = mongoose.model('Report', reportSchema);
module.exports.CATEGORIES = CATEGORIES;
module.exports.STATUSES = STATUSES;
