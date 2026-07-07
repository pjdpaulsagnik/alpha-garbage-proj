const API = '/api';
const INDIA_CENTER = [78.9629, 22.5937];

let currentReportId = null;
let workersCache = [];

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
  center: INDIA_CENTER,
  zoom: 4.2,
});

map.addControl(new maplibregl.NavigationControl(), 'top-right');

map.on('load', () => {
  map.addSource('reports-heat', {
    type: 'geojson',
    data: { type: 'FeatureCollection', features: [] },
  });

  map.addLayer({
    id: 'reports-heatmap',
    type: 'heatmap',
    source: 'reports-heat',
    maxzoom: 15,
    paint: {
      'heatmap-weight': ['get', 'weight'],
      'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 0, 1, 12, 3],
      'heatmap-radius': ['interpolate', ['linear'], ['zoom'], 0, 8, 12, 30],
      'heatmap-opacity': 0.85,
      'heatmap-color': [
        'interpolate',
        ['linear'],
        ['heatmap-density'],
        0, 'rgba(0,0,0,0)',
        0.2, '#3288bd',
        0.4, '#66c2a5',
        0.6, '#fee08b',
        0.8, '#f46d43',
        1, '#d53e4f',
      ],
    },
  });

  map.addLayer({
    id: 'reports-points',
    type: 'circle',
    source: 'reports-heat',
    minzoom: 11,
    paint: {
      'circle-radius': 6,
      'circle-color': '#d53e4f',
      'circle-stroke-width': 1,
      'circle-stroke-color': '#fff',
    },
  });

  map.on('click', 'reports-points', async (e) => {
    const [lng, lat] = e.features[0].geometry.coordinates;
    const nearby = await api(`/reports/near?lat=${lat}&lng=${lng}&radiusMeters=50`);
    if (nearby[0]) openModal(nearby[0]);
  });

  map.on('click', (e) => {
    const features = map.queryRenderedFeatures(e.point, { layers: ['reports-points'] });
    if (features.length) return;
    const heatFeatures = map.queryRenderedFeatures(e.point, { layers: ['reports-heatmap'] });
    if (heatFeatures.length) {
      map.easeTo({ center: e.lngLat, zoom: Math.max(map.getZoom() + 2, 12) });
    }
  });

  refreshAll();
});

async function api(path, opts) {
  const res = await fetch(`${API}${path}`, opts);
  if (!res.ok) throw new Error(`API ${path} failed: ${res.status}`);
  return res.json();
}

async function refreshAll() {
  await Promise.all([refreshHeatmap(), refreshLists(), refreshAnalytics(), refreshWorkers()]);
}

async function refreshHeatmap() {
  const geojson = await api('/heatmap?status=pending');
  const source = map.getSource('reports-heat');
  if (source) source.setData(geojson);
}

function fmtDate(iso) {
  return new Date(iso).toLocaleString();
}

function reportCard(report) {
  const div = document.createElement('div');
  div.className = 'report-card';
  div.innerHTML = `
    <img src="${report.photoUrl}" loading="lazy" />
    <div class="meta">
      <div>${fmtDate(report.reportedAt)}</div>
      <div>${report.latitude.toFixed(4)}, ${report.longitude.toFixed(4)}</div>
      <div>${report.assignedWorker ? 'Worker: ' + report.assignedWorker.name : 'Unassigned'}</div>
    </div>
  `;
  div.addEventListener('click', () => {
    map.flyTo({ center: [report.longitude, report.latitude], zoom: 14 });
    openModal(report);
  });
  return div;
}

async function refreshLists() {
  const [pending, cleaned] = await Promise.all([
    api('/reports?status=pending'),
    api('/reports?status=cleaned'),
  ]);

  const pendingList = document.getElementById('pending-list');
  pendingList.innerHTML = '';
  pending.forEach((r) => pendingList.appendChild(reportCard(r)));

  const cleanedList = document.getElementById('cleaned-list');
  cleanedList.innerHTML = '';
  cleaned.forEach((r) => cleanedList.appendChild(reportCard(r)));
}

async function refreshAnalytics() {
  const summary = await api('/analytics/summary');
  const statRow = document.getElementById('analytics-summary');
  statRow.innerHTML = `
    <div class="stat"><div class="value">${summary.total}</div><div class="label">Total</div></div>
    <div class="stat"><div class="value">${summary.pending}</div><div class="label">Pending</div></div>
    <div class="stat"><div class="value">${summary.cleaned}</div><div class="label">Cleaned</div></div>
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
    bar.title = `${t.date}: ${t.reported} reported, ${t.cleaned} cleaned`;
    trendChart.appendChild(bar);
  });
}

async function refreshWorkers() {
  workersCache = await api('/workers');
  const select = document.getElementById('modal-worker');
  select.innerHTML = '<option value="">— Unassigned —</option>';
  workersCache.forEach((w) => {
    const opt = document.createElement('option');
    opt.value = w._id;
    opt.textContent = w.name;
    select.appendChild(opt);
  });
}

function openModal(report) {
  currentReportId = report.id;
  document.getElementById('modal-photo').src = report.photoUrl;
  document.getElementById('modal-coords').textContent = `${report.latitude.toFixed(6)}, ${report.longitude.toFixed(6)}`;
  document.getElementById('modal-time').textContent = fmtDate(report.reportedAt);
  document.getElementById('modal-status').textContent = report.status;
  document.getElementById('modal-worker').value = report.assignedWorker?._id || report.assignedWorker || '';
  document.getElementById('modal-cleaned-btn').textContent =
    report.status === 'cleaned' ? 'Reopen as Pending' : 'Mark Cleaned';
  document.getElementById('report-modal').classList.remove('hidden');
}

function closeModal() {
  document.getElementById('report-modal').classList.add('hidden');
  currentReportId = null;
}

document.getElementById('modal-close').addEventListener('click', closeModal);
document.getElementById('report-modal').addEventListener('click', (e) => {
  if (e.target.id === 'report-modal') closeModal();
});

document.getElementById('modal-assign-btn').addEventListener('click', async () => {
  const workerId = document.getElementById('modal-worker').value;
  await api(`/reports/${currentReportId}/assign`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ workerId: workerId || null }),
  });
  await refreshLists();
});

document.getElementById('modal-cleaned-btn').addEventListener('click', async () => {
  const isCleaned = document.getElementById('modal-status').textContent === 'cleaned';
  await api(`/reports/${currentReportId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: isCleaned ? 'pending' : 'cleaned' }),
  });
  closeModal();
  await Promise.all([refreshLists(), refreshHeatmap(), refreshAnalytics()]);
});

document.querySelectorAll('.tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach((t) => t.classList.remove('active'));
    document.querySelectorAll('.panel').forEach((p) => p.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById(`panel-${tab.dataset.tab}`).classList.add('active');
  });
});
