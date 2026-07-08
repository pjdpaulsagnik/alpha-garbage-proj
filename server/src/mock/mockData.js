// Central mock data source. Every value here mimics the shape of the real
// API/service it stands in for (weather API, AQI feed, traffic feed, team
// roster), so swapping in live sources later is a data-source change only.

// Ward centroids around north Kolkata (near the spec's 22.71, 88.37 anchor).
const WARDS = [
  { ward: 'Ward 2',  lat: 22.7402, lng: 88.3611, baselineAqi: 204, trafficDensity: 0.55, aqiTrend7d: [188, 195, 201, 198, 207, 210, 204] },
  { ward: 'Ward 3',  lat: 22.7281, lng: 88.3903, baselineAqi: 152, trafficDensity: 0.42, aqiTrend7d: [149, 151, 148, 155, 150, 153, 152] },
  { ward: 'Ward 5',  lat: 22.7194, lng: 88.3488, baselineAqi: 168, trafficDensity: 0.68, aqiTrend7d: [160, 158, 163, 170, 166, 171, 168] },
  { ward: 'Ward 7',  lat: 22.7108, lng: 88.3746, baselineAqi: 187, trafficDensity: 0.74, aqiTrend7d: [172, 180, 175, 190, 187, 195, 187] },
  { ward: 'Ward 9',  lat: 22.7013, lng: 88.4021, baselineAqi: 141, trafficDensity: 0.35, aqiTrend7d: [144, 140, 139, 143, 138, 142, 141] },
  { ward: 'Ward 12', lat: 22.6902, lng: 88.3654, baselineAqi: 119, trafficDensity: 0.28, aqiTrend7d: [131, 128, 126, 122, 121, 118, 119] },
  { ward: 'Ward 15', lat: 22.6811, lng: 88.3892, baselineAqi: 176, trafficDensity: 0.61, aqiTrend7d: [165, 169, 172, 170, 178, 181, 176] },
  { ward: 'Ward 18', lat: 22.6725, lng: 88.3507, baselineAqi: 133, trafficDensity: 0.47, aqiTrend7d: [136, 134, 131, 135, 130, 132, 133] },
];

const WIND_DIRECTIONS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

// Mock weather feed. Varies slowly with time so repeated dashboard refreshes
// show believable drift. Replace with a real weather API call later.
function getCurrentWeather() {
  const hour = new Date().getHours();
  const windSpeedKmh = Math.round(8 + 7 * Math.abs(Math.sin(hour / 3.8)) + (hour % 3));
  return {
    windSpeedKmh,
    windDirection: WIND_DIRECTIONS[Math.floor(hour / 3) % WIND_DIRECTIONS.length],
    temperatureC: Math.round(27 + 6 * Math.sin(((hour - 6) / 24) * Math.PI * 2)),
    humidityPct: 68,
    inversionLikely: hour < 9 || hour > 19,
  };
}

function findNearestWard(lat, lng) {
  let best = WARDS[0];
  let bestDist = Infinity;
  for (const w of WARDS) {
    const d = (w.lat - lat) ** 2 + (w.lng - lng) ** 2;
    if (d < bestDist) {
      bestDist = d;
      best = w;
    }
  }
  return best;
}

function getWard(name) {
  return WARDS.find((w) => w.ward === name) || null;
}

// Municipal team roster (mock — replace with an HR/roster system later).
const TEAM_ROSTER = [
  { name: 'Ward 7 Rapid Response',       phone: '033-2551-0107', status: 'Available' },
  { name: 'Central Sanitation Unit',     phone: '033-2551-0119', status: 'Busy' },
  { name: 'Industrial Compliance Team',  phone: '033-2551-0142', status: 'Available' },
  { name: 'North Zone Dust Control',     phone: '033-2551-0156', status: 'Available' },
  { name: 'Traffic Emission Squad',      phone: '033-2551-0163', status: 'Busy' },
];

module.exports = { WARDS, getCurrentWeather, findNearestWard, getWard, TEAM_ROSTER };
