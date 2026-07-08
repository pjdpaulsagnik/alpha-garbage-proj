// Ward Risk Score engine. Combines AI severity + weather + historical AQI
// trend + traffic into a single explainable 0–100 score with a per-factor
// breakdown. Weather/AQI/traffic inputs come from the mock feeds in
// src/mock/mockData.js; swap those for live APIs without touching this file.

const { getCurrentWeather, findNearestWard, getWard, WARDS } = require('../mock/mockData');

const SEVERITY_POINTS = { High: 30, Medium: 19, Low: 9 };

// Max points per factor (sums to 100):
//   AI severity 30, weather 25, historical AQI trend 25, traffic 20.
function scoreReport({ latitude, longitude, ward: wardName, aiClassification }) {
  const ward = (wardName && getWard(wardName)) || findNearestWard(latitude, longitude);
  const weather = getCurrentWeather();

  const severity = aiClassification?.severityEstimate || 'Medium';
  const confidence = aiClassification?.confidence ?? 0.8;
  const aiSeverityWeight = Math.round(SEVERITY_POINTS[severity] * (0.7 + 0.3 * confidence));

  // Low wind + thermal inversion traps pollutants → higher impact.
  const windFactor = Math.max(0, 1 - weather.windSpeedKmh / 25);
  const weatherImpact = Math.round(25 * (0.55 * windFactor + (weather.inversionLikely ? 0.45 : 0.1)));

  const trend = ward.aqiTrend7d;
  const currentAqi = trend[trend.length - 1];
  const aqiLevel = Math.min(1, currentAqi / 300);
  const aqiSlope = Math.max(0, (trend[trend.length - 1] - trend[0]) / 40);
  const historicalAqiTrend = Math.round(25 * Math.min(1, 0.7 * aqiLevel + 0.3 * aqiSlope));

  const trafficDensity = Math.round(20 * ward.trafficDensity);

  const riskScore = Math.min(100, aiSeverityWeight + weatherImpact + historicalAqiTrend + trafficDensity);

  return {
    ward: ward.ward,
    riskScore,
    factors: {
      ai_severity_weight: aiSeverityWeight,
      weather_impact: weatherImpact,
      historical_aqi_trend: historicalAqiTrend,
      traffic_density: trafficDensity,
    },
    windSpeedKmh: weather.windSpeedKmh,
    windDirection: weather.windDirection,
    currentAqi,
    aqiTrend7day: trend,
  };
}

function riskBand(score) {
  if (score >= 75) return 'red';
  if (score >= 55) return 'orange';
  if (score >= 35) return 'yellow';
  return 'green';
}

// "What happens if nobody responds" — the prescriptive half of the pitch.
function predictDelayImpact(riskScore) {
  const hours = riskScore >= 75 ? 6 : riskScore >= 55 ? 8 : riskScore >= 35 ? 12 : 24;
  return { hours, aqiIncrease: Math.max(5, Math.round(riskScore * 0.55)) };
}

const RESOLUTION_HOURS = {
  Smoke: 2,
  'Garbage Burning': 2,
  'Industrial Emission': 6,
  Dust: 3,
  'Vehicle Emission': 1,
  Other: 4,
};

function estimateResolution(category, riskScore) {
  return {
    estimatedResolutionHours: RESOLUTION_HOURS[category] ?? 3,
    expectedAqiImprovement: Math.max(5, Math.round(riskScore / 3)),
  };
}

// Ward health = inverse of pollution pressure (AQI level + open incident load).
function wardHealthScore(ward, openReportCount) {
  const aqiPenalty = Math.min(70, Math.round((ward.baselineAqi / 300) * 70));
  const incidentPenalty = Math.min(25, openReportCount * 5);
  const score = Math.max(5, 100 - aqiPenalty - incidentPenalty);
  const slope = ward.aqiTrend7d[ward.aqiTrend7d.length - 1] - ward.aqiTrend7d[0];
  const trend = slope > 4 ? 'declining' : slope < -4 ? 'improving' : 'stable';
  return { score, trend };
}

function cityHealth(openCountsByWard) {
  const wards = WARDS.map((w) => {
    const { score, trend } = wardHealthScore(w, openCountsByWard[w.ward] || 0);
    return { ward: w.ward, score, trend, currentAqi: w.aqiTrend7d[w.aqiTrend7d.length - 1] };
  }).sort((a, b) => a.score - b.score);

  const cityScore = Math.round(wards.reduce((s, w) => s + w.score, 0) / wards.length);
  const declining = wards.filter((w) => w.trend === 'declining').length;
  const improving = wards.filter((w) => w.trend === 'improving').length;
  const cityTrend = declining > improving ? 'declining' : improving > declining ? 'improving' : 'stable';

  // Mock 30-day history anchored to today's score (replace with stored series later).
  const history30day = Array.from({ length: 30 }, (_, i) =>
    Math.max(5, Math.min(100, Math.round(cityScore + 6 * Math.sin(i / 4.5) + (29 - i) * 0.18))),
  );

  return { cityHealthScore: cityScore, trend: cityTrend, wards, history30day };
}

module.exports = { scoreReport, riskBand, predictDelayImpact, estimateResolution, cityHealth };
