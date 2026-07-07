require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');

const { connectDb } = require('./config/db');
const { uploadsDir } = require('./middleware/upload');
const reportsRouter = require('./routes/reports');
const workersRouter = require('./routes/workers');
const heatmapRouter = require('./routes/heatmap');
const analyticsRouter = require('./routes/analytics');

const app = express();
app.use(cors());
app.use(express.json());

app.use('/uploads', express.static(uploadsDir));
app.use(express.static(path.join(__dirname, '..', 'dashboard')));

app.get('/health', (_req, res) => res.json({ ok: true }));

app.use('/api/reports', reportsRouter);
app.use('/api/workers', workersRouter);
app.use('/api/heatmap', heatmapRouter);
app.use('/api/analytics', analyticsRouter);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || 'internal error' });
});

const port = process.env.PORT || 3000;

connectDb()
  .then(() => {
    app.listen(port, () => console.log(`[server] listening on :${port}`));
  })
  .catch((err) => {
    console.error('[server] failed to connect to MongoDB', err);
    process.exit(1);
  });
