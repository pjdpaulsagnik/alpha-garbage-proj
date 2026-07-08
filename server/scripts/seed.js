// Demo seed: team roster + ~12 varied mock reports across wards, categories,
// and statuses (pending / in_progress / resolved) so the dashboard looks
// alive. Placeholder SVG photos are generated into the uploads dir.
// Run: node scripts/seed.js  (add --keep to not wipe existing reports)

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

const { connectDb } = require('../src/config/db');
const { uploadsDir } = require('../src/middleware/upload');
const Report = require('../src/models/Report');
const Worker = require('../src/models/Worker');
const { TEAM_ROSTER } = require('../src/mock/mockData');
const { classifyImage } = require('../src/services/aiClassifier');
const {
  scoreReport,
  predictDelayImpact,
  estimateResolution,
} = require('../src/services/riskEngine');

const CATEGORY_STYLE = {
  Smoke: { color: '#5c6670', emoji: 'SMOKE' },
  'Garbage Burning': { color: '#c0532b', emoji: 'GARBAGE BURNING' },
  'Industrial Emission': { color: '#4a4f8c', emoji: 'INDUSTRIAL' },
  Dust: { color: '#b39b5e', emoji: 'DUST' },
  'Vehicle Emission': { color: '#3d7068', emoji: 'VEHICLE' },
  Other: { color: '#777777', emoji: 'OTHER' },
};

function makePhoto(filename, category) {
  const { color, emoji } = CATEGORY_STYLE[category] || CATEGORY_STYLE.Other;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420">
  <rect width="640" height="420" fill="${color}"/>
  <rect y="300" width="640" height="120" fill="rgba(0,0,0,0.35)"/>
  <text x="320" y="220" font-family="sans-serif" font-size="42" fill="#fff" text-anchor="middle" font-weight="bold">${emoji}</text>
  <text x="320" y="365" font-family="sans-serif" font-size="22" fill="#eee" text-anchor="middle">mock citizen photo</text>
</svg>`;
  fs.writeFileSync(path.join(uploadsDir, filename), svg);
  return `/uploads/${filename}`;
}

// [category, lat, lng, description, status, hoursAgo]
const SEED_REPORTS = [
  ['Smoke',               22.7108, 88.3746, 'Black smoke from factory behind market', 'pending', 0.4],
  ['Garbage Burning',     22.7411, 88.3598, 'Large waste pile burning near canal',    'pending', 1.2],
  ['Industrial Emission', 22.7125, 88.3701, 'Continuous stack discharge since morning', 'in_progress', 3.5],
  ['Dust',                22.7195, 88.3475, 'Construction site with no dust barriers', 'pending', 2.1],
  ['Vehicle Emission',    22.6905, 88.3660, 'Bus depot idling engines, thick exhaust', 'pending', 0.8],
  ['Garbage Burning',     22.6820, 88.3885, 'Roadside garbage set on fire at night',   'in_progress', 5.0],
  ['Smoke',               22.7290, 88.3910, 'Smoke drifting over school grounds',      'resolved', 26],
  ['Dust',                22.7020, 88.4015, 'Unpaved road dust near hospital',         'resolved', 30],
  ['Industrial Emission', 22.6730, 88.3512, 'Chemical smell and haze from unit',       'pending', 6.5],
  ['Vehicle Emission',    22.7405, 88.3625, 'Truck queue emitting black smoke',        'resolved', 50],
  ['Other',               22.7110, 88.3760, 'Strong burning smell, source unclear',    'pending', 0.2],
  ['Garbage Burning',     22.7150, 88.3720, 'Market waste burning behind stalls',      'in_progress', 4.2],
];

async function main() {
  const keep = process.argv.includes('--keep');
  await connectDb();

  // Teams: upsert roster by name.
  for (const t of TEAM_ROSTER) {
    await Worker.findOneAndUpdate({ name: t.name }, t, { upsert: true, new: true });
  }
  const teams = await Worker.find();
  console.log(`[seed] ${teams.length} teams ready`);

  if (!keep) {
    await Report.deleteMany({});
    console.log('[seed] cleared existing reports');
  }

  const year = new Date().getFullYear();
  let counter = (await Report.countDocuments()) + 1;

  for (const [category, lat, lng, description, status, hoursAgo] of SEED_REPORTS) {
    const reportedAt = new Date(Date.now() - hoursAgo * 3600 * 1000);
    const slug = category.toLowerCase().replace(/\s+/g, '-');
    const filename = `mock-${slug}-${counter}.svg`;
    const photoUrl = makePhoto(filename, category);

    const aiClassification = await classifyImage(`${slug}_${counter}.jpg`);
    aiClassification.category = category; // seed photos are "obvious" to the mock AI
    const risk = scoreReport({ latitude: lat, longitude: lng, aiClassification });

    const timeline = [{ stage: 'Reported', timestamp: reportedAt }];
    let assignedWorker = null;
    let cleanedAt = null;
    if (status !== 'pending') {
      const team = teams[counter % teams.length];
      assignedWorker = team._id;
      timeline.push({
        stage: 'Assigned',
        timestamp: new Date(reportedAt.getTime() + 20 * 60000),
        team: team.name,
      });
      timeline.push({ stage: 'In Progress', timestamp: new Date(reportedAt.getTime() + 45 * 60000) });
    }
    if (status === 'resolved') {
      cleanedAt = new Date(reportedAt.getTime() + 3 * 3600 * 1000);
      timeline.push({ stage: 'Resolved', timestamp: cleanedAt });
    }

    await Report.create({
      clientId: `seed-${counter}`,
      trackingId: `RPT-${year}-${String(counter).padStart(4, '0')}`,
      location: { type: 'Point', coordinates: [lng, lat] },
      ward: risk.ward,
      photoUrl,
      reportedAt,
      status,
      category,
      description,
      aiClassification,
      riskScore: risk.riskScore,
      riskFactors: risk.factors,
      riskContext: {
        windSpeedKmh: risk.windSpeedKmh,
        windDirection: risk.windDirection,
        currentAqi: risk.currentAqi,
        aqiTrend7day: risk.aqiTrend7day,
      },
      predictedDelayImpact: predictDelayImpact(risk.riskScore),
      ...estimateResolution(category, risk.riskScore),
      timeline,
      assignedWorker,
      cleanedAt,
    });
    counter += 1;
  }

  console.log(`[seed] inserted ${SEED_REPORTS.length} mock reports`);
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
