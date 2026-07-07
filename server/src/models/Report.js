const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema(
  {
    clientId: { type: String, index: true },
    location: {
      type: { type: String, enum: ['Point'], required: true, default: 'Point' },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: true,
      },
    },
    photoUrl: { type: String, required: true },
    reportedAt: { type: Date, required: true },
    status: { type: String, enum: ['pending', 'cleaned'], default: 'pending', index: true },
    assignedWorker: { type: mongoose.Schema.Types.ObjectId, ref: 'Worker', default: null },
    cleanedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

reportSchema.index({ location: '2dsphere' });

module.exports = mongoose.model('Report', reportSchema);
