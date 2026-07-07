const Worker = require('../models/Worker');

async function listWorkers(_req, res) {
  const workers = await Worker.find().sort({ name: 1 });
  res.json(workers);
}

async function createWorker(req, res) {
  const { name, phone } = req.body;
  if (!name) return res.status(400).json({ error: 'name is required' });
  const worker = await Worker.create({ name, phone });
  res.status(201).json(worker);
}

module.exports = { listWorkers, createWorker };
