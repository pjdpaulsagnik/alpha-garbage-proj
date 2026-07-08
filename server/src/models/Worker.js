const mongoose = require('mongoose');

const workerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    phone: { type: String, default: '' },
    active: { type: Boolean, default: true },
    status: { type: String, enum: ['Available', 'Busy'], default: 'Available' },
  },
  { timestamps: true },
);

module.exports = mongoose.model('Worker', workerSchema);
