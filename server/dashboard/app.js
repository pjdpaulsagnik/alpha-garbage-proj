const API = '/api';
const CITY_CENTER = [88.3746, 22.7108]; // north Kolkata demo area
const REFRESH_MS = 12000;

const BAND_COLORS = { green: '#4caf50', yellow: '#f5c542', orange: '#f4762c', red: '#d5303e' };
const STATUS_LABELS = { pending: 'Pending', in_progress: 'In Progress', resolved: 'Resolved' };
const FACTOR_LABELS = {
  ai_severity_weight: ['AI severity', 30],
  weather_impact: ['Weather impact', 25],
  historical_aqi_trend: ['AQI trend', 25],
  traffic_density: ['Traffic density', 20],
};

let currentReport = null;
let allReports = [];
let priorityReports = [];
let selectedReportId = null;
let markers = [];
let wardMarkers = [];

const map = new maplibregl.Map({
  container: 'map',
  style: {
    version: 8,
    sources: {
      osm: {
        type: 'raster',
        tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
        tileSize: 256,
        attribution: '© OpenStreetMap contributors',
      },
    },
    layers: [{ id: 'osm', type: 'raster', source: 'osm' }],
  },
  center: CITY_CENTER,
  zoom: 12,
});

map.addControl(new maplibregl.NavigationControl(), 'top-right');
map.on('load', refreshAll);
setInterval(refreshAll, REFRESH_MS);

async function api(path, opts) {
  const res = await fetch(`${API}${path}`, opts);
  if (!res.ok) throw new Error(`API ${path} failed: ${res.status}`);
  return res.json();
}

async function refreshAll() {
  await Promise.all([
    refreshPriority(),
    refreshReports(),
    refreshHealth(),
    refreshAnalytics(),
    refreshWorkers(),
  ]);
  renderMap();
}

// ---------- helpers ----------

function fmtDate(iso) {
  return new Date(iso).toLocaleString();
}

function minutesAgoLabel(mins) {
  if (mins < 60) return `${mins} min ago`;
  const h = Math.floor(mins / 60);
  return `${h}h ${mins % 60}m ago`;
}

function bandColor(report) {
  return BAND_COLORS[report.riskBand] || BAND_COLORS.green;
}

// ---------- Feature 6: city health ----------

async function refreshHealth() {
  const health = await api('/analytics/health');
  const scoreEl = document.getElementById('city-health-score');
  scoreEl.textContent = health.cityHealthScore;
  scoreEl.style.color =
    health.cityHealthScore >= 70 ? BAND_COLORS.green : health.cityHealthScore >= 45 ? BAND_COLORS.yellow : BAND_COLORS.red;

  const arrow = health.trend === 'improving' ? '↑ improving' : health.trend === 'declining' ? '↓ declining' : '→ stable';
  const trendEl = document.getElementById('city-health-trend');
  trendEl.textContent = arrow;
  trendEl.className = `health-trend ${health.trend}`;

  // 30-day sparkline
  const hist = document.getElementById('health-history');
  hist.innerHTML = '';
  const min = Math.min(...health.history30day);
  const max = Math.max(...health.history30day, min + 1);
  health.history30day.forEach((v) => {
    const bar = document.createElement('div');
    bar.className = 'spark-bar';
    bar.style.height = `${10 + ((v - min) / (max - min)) * 90}%`;
    hist.appendChild(bar);
  });

  // per-ward mini cards, worst first (API pre-sorts)
  const cards = document.getElementById('ward-cards');
  cards.innerHTML = '';
  health.wards.forEach((w) => {
    const div = document.createElement('div');
    div.className = 'ward-card';
    const color = w.score >= 70 ? BAND_COLORS.green : w.score >= 45 ? BAND_COLORS.yellow : BAND_COLORS.red;
    const arrowSym = w.trend === 'improving' ? '↑' : w.trend === 'declining' ? '↓' : '→';
    div.innerHTML = `<div class="ward-score" style="color:${color}">${w.score}</div><div class="ward-name">${w.ward} ${arrowSym}</div>`;
    div.title = `${w.ward}: health ${w.score} (${w.trend}), AQI ${w.currentAqi}`;
    div.addEventListener('click', () => {
      document.querySelector('[data-tab="reports"]').click();
      document.getElementById('filter-ward').value = w.ward;
      refreshReports();
    });
    cards.appendChild(div);
  });

  // keep ward filter options in sync
  const wardSelect = document.getElementById('filter-ward');
  if (wardSelect.options.length <= 1) {
    health.wards
      .map((w) => w.ward)
      .sort()
      .forEach((name) => {
        const opt = document.createElement('option');
        opt.value = name;
        opt.textContent = name;
        wardSelect.appendChild(opt);
      });
  }
}

// ---------- Feature 4: priority list ----------

async function refreshPriority() {
  priorityReports = await api('/reports/priority');
  const list = document.getElementById('priority-list');
  list.innerHTML = '';
  if (!priorityReports.length) {
    list.innerHTML = '<p class="empty">No active reports. City is breathing easy.</p>';
    return;
  }
  priorityReports.forEach((r) => list.appendChild(priorityCard(r)));
}

function priorityCard(r) {
  const div = document.createElement('div');
  div.className = `report-card priority-card${r.priorityRank === 1 ? ' top-priority' : ''}${r.id === selectedReportId ? ' selected' : ''}`;
  div.innerHTML = `
    <div class="rank-badge" style="background:${bandColor(r)}">#${r.priorityRank}</div>
    <div class="meta">
      <div class="card-line1">
        <strong>${r.ward}</strong> · ${r.category}
        <span class="chip" style="background:${bandColor(r)}">${r.riskScore}</span>
      </div>
      <div>${minutesAgoLabel(r.reportedMinutesAgo)} · ${STATUS_LABELS[r.status]}</div>
      <div class="delay-line">+${r.predictedDelayImpact.aqiIncrease} AQI expected in ${r.predictedDelayImpact.hours}h if unaddressed</div>
    </div>
  `;
  if (r.priorityRank === 1) {
    const flag = document.createElement('div');
    flag.className = 'top-flag';
    flag.textContent = 'TOP PRIORITY';
    div.prepend(flag);
  }
  div.addEventListener('click', () => selectReport(r));
  return div;
}

// ---------- Feature 5: filterable reports ----------

function currentFilters() {
  const params = new URLSearchParams();
  const status = document.getElementById('filter-status').value;
  const ward = document.getElementById('filter-ward').value;
  const category = document.getElementById('filter-category').value;
  const from = document.getElementById('filter-from').value;
  const to = document.getElementById('filter-to').value;
  if (status !== 'all') params.set('status', status);
  if (ward !== 'all') params.set('ward', ward);
  if (category !== 'all') params.set('category', category);
  if (from) params.set('from', from);
  if (to) params.set('to', `${to}T23:59:59`);
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

async function refreshReports() {
  allReports = await api(`/reports${currentFilters()}`);
  const list = document.getElementById('reports-list');
  list.innerHTML = '';
  allReports.forEach((r) => {
    const div = document.createElement('div');
    div.className = `report-card${r.id === selectedReportId ? ' selected' : ''}`;
    div.innerHTML = `
      <img src="${r.photoUrl}" loading="lazy" />
      <div class="meta">
        <div class="card-line1"><strong>${r.ward || '—'}</strong> · ${r.category}
          <span class="chip" style="background:${bandColor(r)}">${r.riskScore}</span></div>
        <div>${fmtDate(r.reportedAt)}</div>
        <div>${STATUS_LABELS[r.status]}${r.assignedWorker ? ' · ' + (r.assignedWorker.name || '') : ''}</div>
      </div>
    `;
    div.addEventListener('click', () => selectReport(r));
    list.appendChild(div);
  });
}

['filter-status', 'filter-ward', 'filter-category', 'filter-from', 'filter-to'].forEach((id) => {
  document.getElementById(id).addEventListener('change', () => {
    refreshReports().then(renderMap);
  });
});

// ---------- map ----------

function renderMap() {
  markers.forEach((m) => m.remove());
  markers = [];
  wardMarkers.forEach((m) => m.remove());
  wardMarkers = [];

  // ward risk overlays: aggregate max risk of open reports per ward
  const wardAgg = {};
  for (const r of priorityReports) {
    if (!r.ward) continue;
    if (!wardAgg[r.ward] || r.riskScore > wardAgg[r.ward].riskScore) wardAgg[r.ward] = r;
  }
  Object.values(wardAgg).forEach((r) => {
    const el = document.createElement('div');
    el.className = 'ward-overlay';
    el.style.background = bandColor(r);
    wardMarkers.push(new maplibregl.Marker({ element: el }).setLngLat([r.longitude, r.latitude]).addTo(map));
  });

  // individual report pins (respect list filters on the reports tab)
  const active = document.querySelector('.tab.active').dataset.tab;
  const source = active === 'reports' ? allReports : priorityReports;
  source.forEach((r) => {
    const el = document.createElement('div');
    el.className = `map-pin${r.id === selectedReportId ? ' selected' : ''}`;
    el.style.background = bandColor(r);
    el.title = `${r.ward} · ${r.category} · risk ${r.riskScore}`;
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      selectReport(r);
    });
    markers.push(new maplibregl.Marker({ element: el }).setLngLat([r.longitude, r.latitude]).addTo(map));
  });
}

// map ↔ list sync
function selectReport(report) {
  selectedReportId = report.id;
  map.flyTo({ center: [report.longitude, report.latitude], zoom: 14 });
  document.querySelectorAll('.report-card').forEach((c) => c.classList.remove('selected'));
  renderMap();
  openModal(report);
}

// ---------- analytics tab ----------

async function refreshAnalytics() {
  const summary = await api('/analytics/summary');
  const statRow = document.getElementById('analytics-summary');
  statRow.innerHTML = `
    <div class="stat"><div class="value">${summary.total}</div><div class="label">Total</div></div>
    <div class="stat"><div class="value">${summary.pending}</div><div class="label">Pending</div></div>
    <div class="stat"><div class="value">${summary.inProgress}</div><div class="label">In Progress</div></div>
    <div class="stat"><div class="value">${summary.resolved}</div><div class="label">Resolved</div></div>
  `;

  const hotspots = await api('/heatmap/hotspots');
  const hotspotList = document.getElementById('hotspot-list');
  hotspotList.innerHTML = '';
  hotspots.slice(0, 10).forEach((h) => {
    const div = document.createElement('div');
    div.className = 'report-card';
    div.innerHTML = `<div class="meta"><div><strong>${h.count}</strong> reports</div><div>${h.latitude.toFixed(4)}, ${h.longitude.toFixed(4)}</div></div>`;
    div.addEventListener('click', () => map.flyTo({ center: [h.longitude, h.latitude], zoom: 13 }));
    hotspotList.appendChild(div);
  });

  const trendChart = document.getElementById('trend-chart');
  trendChart.innerHTML = '';
  const max = Math.max(1, ...summary.trend.map((t) => t.reported));
  summary.trend.forEach((t) => {
    const bar = document.createElement('div');
    bar.className = 'trend-bar';
    bar.style.height = `${(t.reported / max) * 100}%`;
    bar.title = `${t.date}: ${t.reported} reported, ${t.cleaned} resolved`;
    trendChart.appendChild(bar);
  });
}

// ---------- teams ----------

async function refreshWorkers() {
  const workers = await api('/workers');
  const select = document.getElementById('modal-worker');
  const prev = select.value;
  select.innerHTML = '<option value="">— Unassigned —</option>';
  workers.forEach((w) => {
    const opt = document.createElement('option');
    opt.value = w._id;
    opt.textContent = `${w.name}${w.status ? ` (${w.status})` : ''}`;
    select.appendChild(opt);
  });
  select.value = prev;
}

// ---------- modal (Features 2, 3, 7) ----------

function openModal(report) {
  currentReport = report;
  document.getElementById('modal-photo').src = report.photoUrl;
  document.getElementById('modal-category').textContent = report.category;

  const ai = report.aiClassification;
  const aiBadge = document.getElementById('modal-ai-badge');
  if (ai && ai.category) {
    aiBadge.classList.remove('hidden');
    aiBadge.textContent = `AI: ${ai.category} · ${Math.round((ai.confidence || 0) * 100)}%`;
    aiBadge.title = ai.notes || '';
  } else {
    aiBadge.classList.add('hidden');
  }

  const riskEl = document.getElementById('modal-risk');
  riskEl.textContent = `Risk ${report.riskScore}`;
  riskEl.style.background = bandColor(report);

  document.getElementById('modal-description').textContent = report.description || '';
  document.getElementById('modal-tracking').textContent = report.trackingId || '—';
  document.getElementById('modal-ward').textContent = report.ward || '—';
  document.getElementById('modal-coords').textContent = `${report.latitude.toFixed(6)}, ${report.longitude.toFixed(6)}`;
  document.getElementById('modal-time').textContent = fmtDate(report.reportedAt);
  document.getElementById('modal-status').textContent = STATUS_LABELS[report.status];
  document.getElementById('modal-delay-impact').textContent = report.predictedDelayImpact
    ? `+${report.predictedDelayImpact.aqiIncrease} AQI in ${report.predictedDelayImpact.hours}h if unaddressed`
    : '—';
  document.getElementById('modal-est-resolution').textContent =
    `~${report.estimatedResolutionHours}h · −${report.expectedAqiImprovement} AQI expected on resolution`;

  // risk breakdown bars
  document.getElementById('breakdown-total').textContent = `${report.riskScore}/100`;
  const bars = document.getElementById('breakdown-bars');
  bars.innerHTML = '';
  Object.entries(FACTOR_LABELS).forEach(([key, [label, maxPts]]) => {
    const val = report.riskFactors?.[key] ?? 0;
    const row = document.createElement('div');
    row.className = 'factor-row';
    row.innerHTML = `
      <span class="factor-label">${label}</span>
      <div class="factor-track"><div class="factor-fill" style="width:${(val / maxPts) * 100}%;background:${bandColor(report)}"></div></div>
      <span class="factor-val">${val}/${maxPts}</span>
    `;
    bars.appendChild(row);
  });
  const ctx = report.riskContext;
  document.getElementById('breakdown-context').textContent = ctx
    ? `Wind ${ctx.windSpeedKmh} km/h ${ctx.windDirection} · Current AQI ${ctx.currentAqi} · 7-day trend ${ctx.aqiTrend7day?.join(' → ')}`
    : '';

  // timeline stepper
  const stages = ['Reported', 'Assigned', 'In Progress', 'Resolved'];
  const tl = document.getElementById('modal-timeline');
  tl.innerHTML = '';
  stages.forEach((stage) => {
    const entry = (report.timeline || []).find((t) => t.stage === stage);
    const step = document.createElement('div');
    step.className = `tl-step${entry ? ' done' : ''}`;
    step.innerHTML = `
      <div class="tl-dot"></div>
      <div class="tl-info">
        <div class="tl-stage">${stage}${entry?.team ? ` · ${entry.team}` : ''}</div>
        <div class="tl-time">${entry ? fmtDate(entry.timestamp) : stage === 'Resolved' ? `est. +${report.estimatedResolutionHours}h` : 'pending'}</div>
      </div>
    `;
    tl.appendChild(step);
  });

  document.getElementById('modal-worker').value =
    report.assignedWorker?._id || report.assignedWorker || '';
  document.getElementById('modal-cleaned-btn').textContent =
    report.status === 'resolved' ? 'Reopen as Pending' : 'Mark Resolved';

  const note = document.getElementById('modal-impact-note');
  if (report.status === 'resolved') {
    note.classList.remove('hidden');
    note.textContent = `Resolved — estimated −${report.expectedAqiImprovement} AQI points in ${report.ward}.`;
  } else {
    note.classList.add('hidden');
  }

  document.getElementById('report-modal').classList.remove('hidden');
}

function closeModal() {
  document.getElementById('report-modal').classList.add('hidden');
  currentReport = null;
}

document.getElementById('modal-close').addEventListener('click', closeModal);
document.getElementById('report-modal').addEventListener('click', (e) => {
  if (e.target.id === 'report-modal') closeModal();
});

document.getElementById('modal-assign-btn').addEventListener('click', async () => {
  if (!currentReport) return;
  const workerId = document.getElementById('modal-worker').value;
  const updated = await api(`/reports/${currentReport.id}/assign`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ workerId: workerId || null }),
  });
  await refreshAll();
  openModal(updated);
});

document.getElementById('modal-cleaned-btn').addEventListener('click', async () => {
  if (!currentReport) return;
  const next = currentReport.status === 'resolved' ? 'pending' : 'resolved';
  const updated = await api(`/reports/${currentReport.id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: next }),
  });
  await refreshAll();
  openModal(updated);
});

// ---------- Feature 8: daily summary report ----------

document.getElementById('daily-report-btn').addEventListener('click', async () => {
  const s = await api('/analytics/daily-summary');
  const win = window.open('', '_blank');
  const wardRows = s.worstWards
    .map((w, i) => `<tr><td>${i + 1}</td><td>${w.ward}</td><td>${w.reports}</td><td>${w.avgRisk}</td></tr>`)
    .join('');
  const catRows = Object.entries(s.byCategory)
    .map(([c, n]) => `<tr><td>${c}</td><td>${n}</td></tr>`)
    .join('');
  win.document.write(`<!doctype html><html><head><title>AirSeen Daily Summary — ${s.reportDate}</title>
  <style>
    body { font-family: Georgia, serif; max-width: 720px; margin: 40px auto; color: #222; }
    h1 { border-bottom: 3px solid #0f2b1f; padding-bottom: 8px; }
    .kpis { display: flex; gap: 16px; margin: 24px 0; }
    .kpi { flex: 1; border: 1px solid #ccc; border-radius: 8px; padding: 14px; text-align: center; }
    .kpi .v { font-size: 30px; font-weight: bold; }
    .kpi .l { font-size: 12px; color: #666; }
    table { width: 100%; border-collapse: collapse; margin: 12px 0 28px; }
    th, td { border: 1px solid #ccc; padding: 6px 10px; text-align: left; font-size: 14px; }
    th { background: #f0f0f0; }
    .footer { margin-top: 40px; font-size: 12px; color: #888; }
    @media print { .no-print { display: none; } }
  </style></head><body>
  <h1>AirSeen Daily Summary — ${s.reportDate}</h1>
  <div class="kpis">
    <div class="kpi"><div class="v">${s.totalReports}</div><div class="l">Reports today</div></div>
    <div class="kpi"><div class="v">${s.avgResponseTimeMinutes ?? '—'}</div><div class="l">Avg response (min)</div></div>
    <div class="kpi"><div class="v">${s.resolved}</div><div class="l">Resolved</div></div>
    <div class="kpi"><div class="v">${s.pending}</div><div class="l">Open</div></div>
    <div class="kpi"><div class="v">${s.cityHealthScore}</div><div class="l">City health (${s.cityHealthScoreTrend})</div></div>
  </div>
  <h2>Worst-performing wards</h2>
  <table><tr><th>#</th><th>Ward</th><th>Reports</th><th>Avg risk</th></tr>${wardRows || '<tr><td colspan="4">No reports today</td></tr>'}</table>
  <h2>Reports by category</h2>
  <table><tr><th>Category</th><th>Count</th></tr>${catRows || '<tr><td colspan="2">No reports today</td></tr>'}</table>
  <p class="footer">Generated by AirSeen municipal command center. Data sources: citizen reports, AI vision classification, ward AQI monitors.</p>
  <button class="no-print" onclick="window.print()">Print / Save as PDF</button>
  </body></html>`);
  win.document.close();
});

// ---------- tabs ----------

document.querySelectorAll('.tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach((t) => t.classList.remove('active'));
    document.querySelectorAll('.panel').forEach((p) => p.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById(`panel-${tab.dataset.tab}`).classList.add('active');
    renderMap();
  });
});
