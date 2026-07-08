// Vision classification service. Currently a mock that mimics a Gemini Vision
// response; swap `classifyImage` internals for a real Gemini call later —
// callers only depend on the returned shape.

const CATEGORIES = [
  { category: 'Smoke',               weight: 22, severity: 'High',   notes: 'Dense dark smoke consistent with open burning' },
  { category: 'Garbage Burning',     weight: 24, severity: 'High',   notes: 'Visible waste pile with active combustion and smoke plume' },
  { category: 'Industrial Emission', weight: 16, severity: 'High',   notes: 'Stack emission with sustained dark discharge' },
  { category: 'Dust',                weight: 18, severity: 'Medium', notes: 'Suspended particulate cloud, likely construction or unpaved surface' },
  { category: 'Vehicle Emission',    weight: 14, severity: 'Medium', notes: 'Exhaust plume from heavy vehicle, black smoke visible' },
  { category: 'Other',               weight: 6,  severity: 'Low',    notes: 'Pollution source visible but category ambiguous' },
];

// Deterministic hash so the same photo always classifies the same way —
// keeps demos repeatable while still looking varied across uploads.
function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function pickWeighted(seed) {
  // Filename hints win over the weighted pick (useful for demo test images
  // named e.g. "smoke_ward7.jpg").
  const total = CATEGORIES.reduce((s, c) => s + c.weight, 0);
  let roll = seed % total;
  for (const c of CATEGORIES) {
    roll -= c.weight;
    if (roll < 0) return c;
  }
  return CATEGORIES[0];
}

function matchByFilename(photoPath) {
  const lower = photoPath.toLowerCase();
  if (lower.includes('smoke')) return CATEGORIES[0];
  if (lower.includes('garbage') || lower.includes('burn')) return CATEGORIES[1];
  if (lower.includes('industr') || lower.includes('factory')) return CATEGORIES[2];
  if (lower.includes('dust') || lower.includes('construct')) return CATEGORIES[3];
  if (lower.includes('vehicle') || lower.includes('traffic') || lower.includes('exhaust')) return CATEGORIES[4];
  return null;
}

async function classifyImage(photoPath) {
  const seed = hashString(photoPath || String(Date.now()));
  const picked = matchByFilename(photoPath || '') || pickWeighted(seed);
  const confidence = Math.round(78 + (seed % 19)) / 100; // 0.78 – 0.96

  return {
    category: picked.category,
    confidence,
    severityEstimate: picked.severity,
    notes: picked.notes,
  };
}

module.exports = { classifyImage, CATEGORIES };
