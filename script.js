/* ============================================================================
   NASHIK WEATHER INTELLIGENCE
   AI-Ready Real-Time Weather Command & Decision Center
   script.js — Complete production script
   ============================================================================ */

'use strict';

/* ============================================================================
   1. CONFIG
   ============================================================================ */

const CONFIG = {
  DEFAULT_LAT: 20.0059,
  DEFAULT_LON: 73.7907,
  DEFAULT_NAME: 'Nashik',
  DEFAULT_STATE: 'Maharashtra',
  DEFAULT_COUNTRY: 'India',
  REFRESH_MS: 10 * 60 * 1000,
  WEATHER_URL: 'https://api.open-meteo.com/v1/forecast',
  AIR_URL: 'https://air-quality-api.open-meteo.com/v1/air-quality',
  GEO_URL: 'https://geocoding-api.open-meteo.com/v1/search',
  TZ: 'Asia/Kolkata',
  STORAGE_KEY: 'nwi_state_v2',
  CHART_CDN: 'https://cdn.jsdelivr.net/npm/chart.js@4.4.2/dist/chart.umd.min.js'
};

/* ============================================================================
   2. STATE
   ============================================================================ */

const state = {
  latitude: CONFIG.DEFAULT_LAT,
  longitude: CONFIG.DEFAULT_LON,
  locationName: CONFIG.DEFAULT_NAME,
  stateName: CONFIG.DEFAULT_STATE,
  country: CONFIG.DEFAULT_COUNTRY,
  unit: 'celsius',
  weather: null,
  airQuality: null,
  charts: {},
  map: null,
  marker: null,
  loading: false,
  refreshing: false,
  refreshTimer: null,
  searchTimer: null,
  hourlyMetric: 'temp',
  mapLayer: 'precipitation',
  speaking: false
};

/* ============================================================================
   3. UTILITY FUNCTIONS
   ============================================================================ */

function $(id) {
  return document.getElementById(id);
}

function $$(sel) {
  return document.querySelectorAll(sel);
}

function setText(el, value) {
  if (!el) return;
  el.textContent = value == null ? '—' : String(value);
}

function setHTML(el, value) {
  if (!el) return;
  el.innerHTML = value;
}

function setAttr(el, attr, value) {
  if (!el) return;
  el.setAttribute(attr, value);
}

function setStyle(el, prop, value) {
  if (!el) return;
  el.style[prop] = value;
}

function addClass(el, cls) {
  if (!el) return;
  el.classList.add(cls);
}

function removeClass(el, cls) {
  if (!el) return;
  el.classList.remove(cls);
}

function toggleClass(el, cls, on) {
  if (!el) return;
  el.classList.toggle(cls, !!on);
}

function safeNumber(value, fallback) {
  if (fallback === undefined) fallback = null;
  if (value === null || value === undefined || value === '') return fallback;
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function formatNumber(value, digits) {
  if (digits === undefined) digits = 0;
  const n = safeNumber(value, null);
  if (n === null) return '—';
  return n.toFixed(digits);
}

function formatPercent(value, digits) {
  const n = safeNumber(value, null);
  if (n === null) return '—%';
  return n.toFixed(digits || 0) + '%';
}

function formatTemperature(value, unit) {
  const n = safeNumber(value, null);
  if (n === null) return '—°';
  const u = unit || state.unit;
  if (u === 'fahrenheit') {
    return (n * 9 / 5 + 32).toFixed(1).replace(/\.0$/, '') + '°';
  }
  return n.toFixed(1).replace(/\.0$/, '') + '°';
}

function formatWind(value) {
  const n = safeNumber(value, null);
  if (n === null) return '— km/h';
  return n.toFixed(1).replace(/\.0$/, '') + ' km/h';
}

function formatDistance(value) {
  const n = safeNumber(value, null);
  if (n === null) return '— km';
  if (n >= 1000) return (n / 1000).toFixed(1) + ' km';
  return n.toFixed(0) + ' m';
}

function formatVisibility(km) {
  const n = safeNumber(km, null);
  if (n === null) return '— km';
  return n.toFixed(1) + ' km';
}

function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

function formatTime(iso, tz) {
  if (!iso) return '—';
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: tz || CONFIG.TZ
    });
  } catch (e) {
    return '—';
  }
}

function formatDate(iso, tz) {
  if (!iso) return '—';
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('en-IN', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      timeZone: tz || CONFIG.TZ
    });
  } catch (e) {
    return '—';
  }
}

function formatDayName(iso, tz) {
  if (!iso) return '—';
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('en-IN', {
      weekday: 'short',
      timeZone: tz || CONFIG.TZ
    });
  } catch (e) {
    return '—';
  }
}

function formatDateShort(iso, tz) {
  if (!iso) return '—';
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      timeZone: tz || CONFIG.TZ
    });
  } catch (e) {
    return '—';
  }
}

function degToCompass(deg) {
  const n = safeNumber(deg, null);
  if (n === null) return '—';
  const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE',
                'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const idx = Math.round(((n % 360) / 22.5)) % 16;
  return dirs[idx];
}

function beaufortFromKmh(kmh) {
  const v = safeNumber(kmh, null);
  if (v === null) return '—';
  const bft = [
    [1, 0], [5, 1], [11, 2], [19, 3], [28, 4], [38, 5],
    [49, 6], [61, 7], [74, 8], [88, 9], [102, 10], [117, 11]
  ];
  for (let i = bft.length - 1; i >= 0; i--) {
    if (v >= bft[i][0]) return 'Bft ' + bft[i][1];
  }
  return 'Bft 0';
}

function debounce(fn, wait) {
  let t;
  return function () {
    const ctx = this;
    const args = arguments;
    clearTimeout(t);
    t = setTimeout(function () { fn.apply(ctx, args); }, wait);
  };
}

/* ============================================================================
   4. WMO WEATHER CODE ENGINE
   ============================================================================ */

const WEATHER_CODES = {
  0:  { condition: 'Clear Sky',            icon: 'fa-sun',              theme: 'sunny',         severity: 'safe' },
  1:  { condition: 'Mainly Clear',         icon: 'fa-sun',              theme: 'sunny',         severity: 'safe' },
  2:  { condition: 'Partly Cloudy',        icon: 'fa-cloud-sun',        theme: 'partly-cloudy', severity: 'safe' },
  3:  { condition: 'Overcast',             icon: 'fa-cloud',            theme: 'cloudy',        severity: 'low' },
  45: { condition: 'Fog',                  icon: 'fa-smog',             theme: 'fog',           severity: 'moderate' },
  48: { condition: 'Depositing Rime Fog',  icon: 'fa-smog',             theme: 'fog',           severity: 'moderate' },
  51: { condition: 'Light Drizzle',        icon: 'fa-cloud-rain',       theme: 'rain',          severity: 'low' },
  53: { condition: 'Moderate Drizzle',     icon: 'fa-cloud-rain',       theme: 'rain',          severity: 'moderate' },
  55: { condition: 'Dense Drizzle',        icon: 'fa-cloud-showers-heavy', theme: 'rain',       severity: 'moderate' },
  56: { condition: 'Light Freezing Drizzle', icon: 'fa-cloud-rain',     theme: 'rain',          severity: 'moderate' },
  57: { condition: 'Dense Freezing Drizzle', icon: 'fa-cloud-showers-heavy', theme: 'rain',     severity: 'high' },
  61: { condition: 'Light Rain',           icon: 'fa-cloud-rain',       theme: 'rain',          severity: 'low' },
  63: { condition: 'Moderate Rain',        icon: 'fa-cloud-showers-heavy', theme: 'rain',       severity: 'moderate' },
  65: { condition: 'Heavy Rain',           icon: 'fa-cloud-showers-water', theme: 'heavy-rain', severity: 'high' },
  66: { condition: 'Light Freezing Rain',  icon: 'fa-cloud-rain',       theme: 'rain',          severity: 'moderate' },
  67: { condition: 'Heavy Freezing Rain',  icon: 'fa-cloud-showers-heavy', theme: 'heavy-rain', severity: 'high' },
  71: { condition: 'Light Snow',           icon: 'fa-snowflake',        theme: 'snow',          severity: 'low' },
  73: { condition: 'Moderate Snow',        icon: 'fa-snowflake',        theme: 'snow',          severity: 'moderate' },
  75: { condition: 'Heavy Snow',           icon: 'fa-snowflake',        theme: 'snow',          severity: 'high' },
  77: { condition: 'Snow Grains',          icon: 'fa-snowflake',        theme: 'snow',          severity: 'low' },
  80: { condition: 'Light Showers',        icon: 'fa-cloud-sun-rain',   theme: 'rain',          severity: 'low' },
  81: { condition: 'Moderate Showers',     icon: 'fa-cloud-showers-heavy', theme: 'rain',       severity: 'moderate' },
  82: { condition: 'Violent Showers',      icon: 'fa-cloud-showers-water', theme: 'heavy-rain', severity: 'high' },
  85: { condition: 'Light Snow Showers',   icon: 'fa-snowflake',        theme: 'snow',          severity: 'low' },
  86: { condition: 'Heavy Snow Showers',   icon: 'fa-snowflake',        theme: 'snow',          severity: 'moderate' },
  95: { condition: 'Thunderstorm',         icon: 'fa-cloud-bolt',       theme: 'storm',         severity: 'high' },
  96: { condition: 'Thunderstorm with Hail', icon: 'fa-cloud-bolt',     theme: 'storm',         severity: 'severe' },
  99: { condition: 'Severe Thunderstorm',  icon: 'fa-cloud-bolt',       theme: 'storm',         severity: 'severe' }
};

function getWeatherInfo(code) {
  const c = safeNumber(code, 0);
  return WEATHER_CODES[c] || {
    condition: 'Unknown',
    icon: 'fa-cloud',
    theme: 'cloudy',
    severity: 'low'
  };
}

function severityLabel(sev) {
  const map = {
    safe: 'Safe',
    low: 'Low',
    moderate: 'Moderate',
    high: 'High',
    severe: 'Severe'
  };
  return map[sev] || 'Unknown';
}

/* ============================================================================
   5. AQI HELPERS
   ============================================================================ */

function aqiCategory(aqi) {
  const v = safeNumber(aqi, null);
  if (v === null) return { label: '—', color: 'var(--text-muted)' };
  if (v <= 50)  return { label: 'Good',        color: 'var(--success)' };
  if (v <= 100) return { label: 'Moderate',    color: 'var(--warning)' };
  if (v <= 150) return { label: 'Unhealthy for Sensitive', color: 'var(--orange)' };
  if (v <= 200) return { label: 'Unhealthy',   color: 'var(--danger)' };
  if (v <= 300) return { label: 'Very Unhealthy', color: 'var(--purple)' };
  return { label: 'Hazardous', color: 'var(--danger)' };
}

function aqiHealthAdvice(aqi) {
  const v = safeNumber(aqi, null);
  if (v === null) return 'Air quality data unavailable.';
  if (v <= 50) return 'Air quality is good. Outdoor activity is safe for everyone.';
  if (v <= 100) return 'Air quality is acceptable. Sensitive groups should monitor conditions.';
  if (v <= 150) return 'Sensitive groups may experience mild effects. Reduce prolonged outdoor exertion.';
  if (v <= 200) return 'Health effects possible for everyone. Limit outdoor activity.';
  if (v <= 300) return 'Health alert. Avoid outdoor exertion. Use N95 mask if going outside.';
  return 'Emergency conditions. Remain indoors with air purification.';
}

function aqiMaskAdvice(aqi) {
  const v = safeNumber(aqi, null);
  if (v === null) return '—';
  if (v <= 100) return 'Not required';
  if (v <= 150) return 'Optional (sensitive groups)';
  if (v <= 200) return 'Recommended (N95)';
  return 'Mandatory (N95/N99)';
}

/* ============================================================================
   6. API LAYER
   ============================================================================ */

async function fetchJSON(url) {
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) {
    throw new Error('HTTP ' + res.status + ' — ' + url);
  }
  return res.json();
}

async function fetchWeather(lat, lon) {
  const params = new URLSearchParams({
    latitude: lat,
    longitude: lon,
    current: [
      'temperature_2m', 'relative_humidity_2m', 'apparent_temperature',
      'precipitation', 'rain', 'showers', 'snowfall', 'weather_code',
      'cloud_cover', 'pressure_msl', 'surface_pressure',
      'wind_speed_10m', 'wind_direction_10m', 'wind_gusts_10m',
      'visibility'
    ].join(','),
    hourly: [
      'temperature_2m', 'apparent_temperature', 'precipitation_probability',
      'precipitation', 'rain', 'weather_code', 'cloud_cover',
      'wind_speed_10m', 'wind_direction_10m', 'wind_gusts_10m',
      'visibility', 'uv_index'
    ].join(','),
    daily: [
      'weather_code', 'temperature_2m_max', 'temperature_2m_min',
      'apparent_temperature_max', 'apparent_temperature_min',
      'sunrise', 'sunset', 'uv_index_max',
      'precipitation_sum', 'rain_sum', 'precipitation_probability_max',
      'wind_speed_10m_max', 'wind_gusts_10m_max'
    ].join(','),
    timezone: 'auto',
    forecast_days: '16'
  });
  return fetchJSON(CONFIG.WEATHER_URL + '?' + params.toString());
}

async function fetchAirQuality(lat, lon) {
  const params = new URLSearchParams({
    latitude: lat,
    longitude: lon,
    current: ['us_aqi', 'pm2_5', 'pm10', 'nitrogen_dioxide', 'ozone', 'sulphur_dioxide', 'carbon_monoxide'].join(','),
    timezone: 'auto'
  });
  return fetchJSON(CONFIG.AIR_URL + '?' + params.toString());
}

async function fetchGeocode(query) {
  const params = new URLSearchParams({
    name: query,
    count: '8',
    language: 'en',
    format: 'json'
  });
  return fetchJSON(CONFIG.GEO_URL + '?' + params.toString());
}

/* ============================================================================
   7. TOASTS
   ============================================================================ */

function showToast(message, type) {
  const stack = $('toastStack');
  if (!stack) return;
  const t = type || 'info';
  const icons = {
    success: 'fa-circle-check',
    warning: 'fa-triangle-exclamation',
    error: 'fa-circle-xmark',
    info: 'fa-circle-info'
  };
  const el = document.createElement('div');
  el.className = 'toast toast--' + t;
  el.setAttribute('role', 'status');
  el.innerHTML =
    '<i class="fa-solid ' + (icons[t] || icons.info) + '"></i>' +
    '<div class="toast__body">' +
      '<p class="toast__title">' + (t.charAt(0).toUpperCase() + t.slice(1)) + '</p>' +
      '<p class="toast__text">' + String(message) + '</p>' +
    '</div>';
  stack.appendChild(el);
  setTimeout(function () {
    el.classList.add('is-leaving');
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 260);
  }, 4200);
}

/* ============================================================================
   8. LOADING OVERLAY
   ============================================================================ */

function showLoading(text) {
  const overlay = $('loadingOverlay');
  if (!overlay) return;
  const t = $('loadingText');
  if (t) t.textContent = text || 'Loading live weather intelligence…';
  overlay.hidden = false;
  overlay.style.display = 'grid';
  overlay.style.opacity = '1';
  overlay.style.visibility = 'visible';
}

function hideLoading() {
  const overlay = $('loadingOverlay');
  if (!overlay) return;
  overlay.style.opacity = '0';
  overlay.style.visibility = 'hidden';
  setTimeout(function () {
    overlay.hidden = true;
    overlay.style.display = 'none';
  }, 280);
}

function setSplashProgress(pct, status) {
  const bar = $('splashProgress');
  if (bar) bar.style.width = clamp(pct, 0, 100) + '%';
  const st = $('splashStatus');
  if (st && status) st.textContent = status;
}

function hideSplash() {
  const s = $('splashScreen');
  if (!s) return;
  s.classList.add('is-hidden');
  setTimeout(function () {
    if (s.parentNode) s.style.display = 'none';
  }, 500);
}

/* ============================================================================
   9. WEATHER SCENE
   ============================================================================ */

function ensureWeatherScene() {
  let scene = document.getElementById('weatherScene');
  if (!scene) {
    const hero = document.querySelector('.hero');
    if (!hero) return null;
    scene = document.createElement('div');
    scene.id = 'weatherScene';
    scene.className = 'weather-scene';
    scene.setAttribute('aria-hidden', 'true');
    hero.insertBefore(scene, hero.firstChild);
  }
  return scene;
}

function updateWeatherScene(weatherCode, isDay) {
  const scene = ensureWeatherScene();
  if (!scene) return;
  const info = getWeatherInfo(weatherCode);
  const themeClasses = ['sunny', 'cloudy', 'rainy', 'storm', 'fog', 'night',
                        'partly-cloudy', 'heavy-rain', 'snow'];
  themeClasses.forEach(function (c) { scene.classList.remove(c); });

  if (!isDay) {
    scene.classList.add('night');
    return;
  }

  const theme = info.theme;
  if (theme === 'sunny' || theme === 'partly-cloudy') {
    scene.classList.add('sunny');
  } else if (theme === 'cloudy') {
    scene.classList.add('cloudy');
  } else if (theme === 'rain') {
    scene.classList.add('rainy');
  } else if (theme === 'heavy-rain') {
    scene.classList.add('rainy');
    scene.classList.add('heavy-rain');
  } else if (theme === 'storm') {
    scene.classList.add('storm');
  } else if (theme === 'fog') {
    scene.classList.add('fog');
  } else if (theme === 'snow') {
    scene.classList.add('cloudy');
  } else {
    scene.classList.add('cloudy');
  }
}

/* ============================================================================
   10. RENDER — CURRENT CONDITIONS
   ============================================================================ */

function renderCurrent(weather) {
  if (!weather || !weather.current) return;
  const c = weather.current;
  const info = getWeatherInfo(c.weather_code);
  const daily = weather.daily || {};
  const tz = weather.timezone || CONFIG.TZ;

  setText($('currentCity'), state.locationName + (state.stateName ? ', ' + state.stateName : ''));
  setText($('currentStation'), state.locationName + ' Station');
  setText($('currentCoords'),
    Math.abs(state.latitude).toFixed(4) + '° ' + (state.latitude >= 0 ? 'N' : 'S') + ', ' +
    Math.abs(state.longitude).toFixed(4) + '° ' + (state.longitude >= 0 ? 'E' : 'W'));

  const tempEl = $('currentTemp');
  if (tempEl) tempEl.textContent = formatTemperature(c.temperature_2m);
  setText($('currentUnit'), state.unit === 'fahrenheit' ? '°F' : '°C');
  setText($('currentCondition'), info.condition);
  setText($('currentFeelsLike'), formatTemperature(c.apparent_temperature));

  const humidity = safeNumber(c.relative_humidity_2m, null);
  const wind = safeNumber(c.wind_speed_10m, null);
  const windDir = safeNumber(c.wind_direction_10m, null);
  const pressure = safeNumber(c.pressure_msl, null);
  const cloud = safeNumber(c.cloud_cover, null);
  const vis = safeNumber(c.visibility, null);
  const precip = safeNumber(c.precipitation, 0);

  setText($('currentSummary'),
    (humidity != null ? 'Humidity ' + humidity + '%' : '') +
    (wind != null ? (humidity != null ? ' · ' : '') + 'Wind ' + wind.toFixed(0) + ' km/h ' + degToCompass(windDir) : '')
  );

  setText($('currentHigh'), formatTemperature(daily.temperature_2m_max ? daily.temperature_2m_max[0] : null));
  setText($('currentLow'), formatTemperature(daily.temperature_2m_min ? daily.temperature_2m_min[0] : null));
  setText($('currentHumidity'), humidity != null ? humidity + '%' : '—%');
  setText($('currentWind'), wind != null ? wind.toFixed(0) + ' km/h ' + degToCompass(windDir) : '— km/h');
  setText($('currentPressure'), pressure != null ? pressure.toFixed(0) + ' hPa' : '— hPa');
  setText($('currentVisibility'), vis != null ? (vis / 1000).toFixed(1) + ' km' : '— km');

  const iconEl = $('currentIcon');
  if (iconEl) {
    iconEl.className = 'fa-solid ' + info.icon + ' hero__icon';
  }

  const isDay = isDayTime(weather);
  updateWeatherScene(c.weather_code, isDay);

  // Nowcast line
  const nextHourIdx = findNextHourIndex(weather);
  let nowcast = 'Conditions stable over the next hour.';
  if (weather.hourly && weather.hourly.time && nextHourIdx >= 0) {
    const prob = safeNumber(weather.hourly.precipitation_probability[nextHourIdx], 0);
    const nextCode = weather.hourly.weather_code[nextHourIdx];
    const nextInfo = getWeatherInfo(nextCode);
    if (prob >= 60) {
      nowcast = 'High chance of ' + nextInfo.condition.toLowerCase() + ' within the next hour (' + prob + '%).';
    } else if (prob >= 30) {
      nowcast = 'Possible ' + nextInfo.condition.toLowerCase() + ' — ' + prob + '% probability.';
    } else if (precip > 0) {
      nowcast = 'Light precipitation ongoing (' + precip.toFixed(1) + ' mm).';
    }
  }
  setText($('nowcastText'), nowcast);

  // Metric cards
  const feels = safeNumber(c.apparent_temperature, null);
  const dew = computeDewPoint(c.temperature_2m, c.relative_humidity_2m);
  setText($('metricDewPoint'), dew != null ? dew.toFixed(1) + '°' : '—°');
  setText($('metricDewPointHint'), dewComfort(dew));
  setBar('metricDewPointBar', dew != null ? clamp((dew / 30) * 100, 0, 100) : 0);

  const uvNow = getCurrentUV(weather);
  setText($('metricUV'), uvNow != null ? uvNow.toFixed(1) : '—');
  setText($('metricUVHint'), uvLabel(uvNow));
  setBar('metricUVBar', uvNow != null ? clamp((uvNow / 12) * 100, 0, 100) : 0);

  setText($('metricCloud'), cloud != null ? cloud + '%' : '—%');
  setText($('metricCloudHint'), cloudHint(cloud));
  setBar('metricCloudBar', cloud != null ? cloud : 0);

  const rainProb = daily.precipitation_probability_max ? daily.precipitation_probability_max[0] : null;
  setText($('metricRain'), rainProb != null ? rainProb + '%' : '—%');
  setText($('metricRainHint'), rainHint(rainProb));
  setBar('metricRainBar', rainProb != null ? rainProb : 0);

  const gust = safeNumber(c.wind_gusts_10m, null);
  setText($('metricGust'), gust != null ? gust.toFixed(0) + ' km/h' : '— km/h');
  setText($('metricGustHint'), gustHint(gust));
  setBar('metricGustBar', gust != null ? clamp((gust / 100) * 100, 0, 100) : 0);

  const heatIdx = computeHeatIndex(c.temperature_2m, c.relative_humidity_2m);
  setText($('metricHeatIndex'), heatIdx != null ? heatIdx.toFixed(1) + '°' : '—°');
  setText($('metricHeatIndexHint'), heatHint(heatIdx));
  setBar('metricHeatIndexBar', heatIdx != null ? clamp(((heatIdx - 20) / 30) * 100, 0, 100) : 0);

  // Wind details
  renderWind(c);

  // Sun / Moon
  renderSunMoon(weather);

  // Last updated
  setText($('lastUpdated'), 'Updated ' + formatTime(new Date().toISOString(), tz));
  setText($('statusSync'), formatTime(new Date().toISOString(), tz));

  // Update hourly + daily + charts + risk engines
  renderHourly(weather);
  renderDaily(weather);
  renderCharts(weather);
  renderRiskEngine(weather);
  renderApplications(weather);
  renderAdvisory(weather);
  renderHistory(weather);
  renderDetailsModal(weather);
  updateWeatherScene(c.weather_code, isDay);
}

function setBar(id, pct) {
  const el = $(id);
  if (!el) return;
  el.style.width = clamp(pct, 0, 100) + '%';
}

function isDayTime(weather) {
  if (!weather || !weather.current) return true;
  const tz = weather.timezone || CONFIG.TZ;
  const now = new Date();
  const daily = weather.daily;
  if (!daily || !daily.sunrise || !daily.sunset) return true;
  const sr = new Date(daily.sunrise[0]);
  const ss = new Date(daily.sunset[0]);
  return now >= sr && now <= ss;
}

function findNextHourIndex(weather) {
  if (!weather || !weather.hourly || !weather.hourly.time) return -1;
  const now = Date.now();
  const times = weather.hourly.time;
  for (let i = 0; i < times.length; i++) {
    if (new Date(times[i]).getTime() >= now) return i;
  }
  return 0;
}

function getCurrentUV(weather) {
  const idx = findNextHourIndex(weather);
  if (idx >= 0 && weather.hourly && weather.hourly.uv_index) {
    return safeNumber(weather.hourly.uv_index[idx], null);
  }
  if (weather.daily && weather.daily.uv_index_max) {
    return safeNumber(weather.daily.uv_index_max[0], null);
  }
  return null;
}

function computeDewPoint(tempC, humidity) {
  const t = safeNumber(tempC, null);
  const rh = safeNumber(humidity, null);
  if (t === null || rh === null || rh <= 0) return null;
  const a = 17.27;
  const b = 237.7;
  const alpha = (a * t) / (b + t) + Math.log(rh / 100);
  return (b * alpha) / (a - alpha);
}

function computeHeatIndex(tempC, humidity) {
  const t = safeNumber(tempC, null);
  const rh = safeNumber(humidity, null);
  if (t === null || rh === null) return null;
  const T = (t * 9 / 5) + 32;
  const R = rh;
  let HI = 0.5 * (T + 61.0 + ((T - 68.0) * 1.2) + (R * 0.094));
  if (HI > 79) {
    HI = -42.379
      + 2.04901523 * T
      + 10.14333127 * R
      - 0.22475541 * T * R
      - 0.00683783 * T * T
      - 0.05481717 * R * R
      + 0.00122874 * T * T * R
      + 0.00085282 * T * R * R
      - 0.00000199 * T * T * R * R;
  }
  return (HI - 32) * 5 / 9;
}

function dewComfort(dew) {
  const d = safeNumber(dew, null);
  if (d === null) return 'Comfort indicator';
  if (d < 10) return 'Dry & comfortable';
  if (d < 16) return 'Pleasant';
  if (d < 20) return 'Slightly humid';
  if (d < 24) return 'Humid';
  return 'Very humid / muggy';
}

function uvLabel(uv) {
  const v = safeNumber(uv, null);
  if (v === null) return 'Protection level';
  if (v < 3) return 'Low — minimal protection';
  if (v < 6) return 'Moderate — use sunscreen';
  if (v < 8) return 'High — protection required';
  if (v < 11) return 'Very High — avoid midday';
  return 'Extreme — stay indoors';
}

function cloudHint(cloud) {
  const c = safeNumber(cloud, null);
  if (c === null) return 'Sky obstruction';
  if (c < 15) return 'Clear sky';
  if (c < 45) return 'Mostly clear';
  if (c < 75) return 'Partly cloudy';
  return 'Overcast';
}

function rainHint(prob) {
  const p = safeNumber(prob, null);
  if (p === null) return 'Next 24 hours';
  if (p < 15) return 'Rain unlikely';
  if (p < 40) return 'Slight chance';
  if (p < 65) return 'Likely showers';
  return 'Rain expected';
}

function gustHint(g) {
  const v = safeNumber(g, null);
  if (v === null) return 'Peak gust speed';
  if (v < 20) return 'Calm gusts';
  if (v < 40) return 'Moderate gusts';
  if (v < 60) return 'Strong gusts';
  return 'Severe gusts';
}

function heatHint(h) {
  const v = safeNumber(h, null);
  if (v === null) return 'Perceived heat stress';
  if (v < 27) return 'Comfortable';
  if (v < 32) return 'Warm';
  if (v < 38) return 'Hot';
  if (v < 42) return 'Very hot';
  return 'Extreme heat';
}

/* ============================================================================
   11. RENDER — WIND
   ============================================================================ */

function renderWind(c) {
  const speed = safeNumber(c.wind_speed_10m, null);
  const dir = safeNumber(c.wind_direction_10m, null);
  const gust = safeNumber(c.wind_gusts_10m, null);
  const pressure = safeNumber(c.pressure_msl, null);

  setText($('windSpeedValue'), speed != null ? speed.toFixed(0) : '—');

  const needle = $('windNeedle');
  if (needle && dir != null) {
    needle.style.transform = 'translateY(-100%) rotate(' + dir + 'deg)';
  }

  setText($('windDirectionText'), dir != null ? dir.toFixed(0) + '° ' + degToCompass(dir) : '—');
  setText($('windGustText'), gust != null ? gust.toFixed(0) + ' km/h' : '— km/h');
  setText($('windBeaufort'), beaufortFromKmh(speed));
  setText($('pressureText'), pressure != null ? pressure.toFixed(0) + ' hPa' : '— hPa');
  setText($('pressureTrend'), pressure != null ? 'Stable' : '—');

  const windChill = computeWindChill(c.temperature_2m, speed);
  setText($('windChill'), windChill != null ? windChill.toFixed(1) + '°' : '—°');

  setText($('stabilityClass'), classifyStability(c));
  setText($('mixingHeight'), estimateMixingHeight(c));
  setText($('inversionRisk'), inversionRisk(c));
}

function computeWindChill(tempC, windKmh) {
  const t = safeNumber(tempC, null);
  const w = safeNumber(windKmh, null);
  if (t === null || w === null || t > 10 || w < 4.8) return null;
  return 13.12 + 0.6215 * t - 11.37 * Math.pow(w, 0.16) + 0.3965 * t * Math.pow(w, 0.16);
}

function classifyStability(c) {
  const wind = safeNumber(c.wind_speed_10m, null);
  const cloud = safeNumber(c.cloud_cover, null);
  if (wind === null) return '—';
  if (wind < 6 && (cloud == null || cloud < 40)) return 'A — Very Stable';
  if (wind < 12 && (cloud == null || cloud < 60)) return 'B — Stable';
  if (wind < 20) return 'C — Slightly Unstable';
  if (wind < 30) return 'D — Neutral';
  return 'E — Unstable';
}

function estimateMixingHeight(c) {
  const wind = safeNumber(c.wind_speed_10m, 8);
  const cloud = safeNumber(c.cloud_cover, 40);
  const base = 400 + wind * 40 + (100 - cloud) * 8;
  return Math.round(clamp(base, 200, 3200)) + ' m';
}

function inversionRisk(c) {
  const wind = safeNumber(c.wind_speed_10m, 10);
  const cloud = safeNumber(c.cloud_cover, 40);
  if (wind < 5 && cloud < 25) return 'High';
  if (wind < 10 && cloud < 50) return 'Moderate';
  return 'Low';
}

/* ============================================================================
   12. RENDER — SUN & MOON
   ============================================================================ */

function renderSunMoon(weather) {
  const daily = weather.daily || {};
  const tz = weather.timezone || CONFIG.TZ;

  if (daily.sunrise && daily.sunrise[0]) {
    const sr = formatTime(daily.sunrise[0], tz);
    setText($('sunriseLabel'), sr);
    setText($('sunriseTime'), sr);
    setText($('detailSunrise'), sr);
  }
  if (daily.sunset && daily.sunset[0]) {
    const ss = formatTime(daily.sunset[0], tz);
    setText($('sunsetLabel'), ss);
    setText($('sunsetTime'), ss);
    setText($('detailSunset'), ss);
  }

  if (daily.sunrise && daily.sunset) {
    const sr = new Date(daily.sunrise[0]);
    const ss = new Date(daily.sunset[0]);
    const diff = (ss - sr) / 1000;
    const hours = Math.floor(diff / 3600);
    const minutes = Math.floor((diff % 3600) / 60);
    setText($('daylightDuration'), hours + 'h ' + minutes + 'm');

    const solarNoonDate = new Date((sr.getTime() + ss.getTime()) / 2);
    setText($('solarNoon'), solarNoonDate.toLocaleTimeString('en-IN', {
      hour: '2-digit', minute: '2-digit', hour12: false, timeZone: tz
    }));

    // Position sun dot on arc
    const now = new Date();
    const progress = clamp((now - sr) / (ss - sr), 0, 1);
    const dot = $('sunArcDot');
    if (dot) {
      const cx = 20 + progress * 360;
      const t = progress * Math.PI;
      const cy = 180 - Math.sin(t) * 160;
      dot.setAttribute('cx', cx.toFixed(2));
      dot.setAttribute('cy', cy.toFixed(2));
    }

    // Golden hour
    const gh = new Date(ss.getTime() - 60 * 60 * 1000);
    setText($('goldenHour'), gh.toLocaleTimeString('en-IN', {
      hour: '2-digit', minute: '2-digit', hour12: false, timeZone: tz
    }));
  }

  if (daily.uv_index_max && daily.uv_index_max[0] != null) {
    setText($('uvPeak'), safeNumber(daily.uv_index_max[0], 0).toFixed(1));
  }

  // Moon phase
  const phase = computeMoonPhase(new Date());
  setText($('moonPhase'), phase.name);
  setText($('moonIllumination'), phase.illumination + '%');
}

function computeMoonPhase(date) {
  const known = new Date('2000-01-06T18:14:00Z');
  const days = (date - known) / 86400000;
  const synodic = 29.530588853;
  const phase = ((days % synodic) + synodic) % synodic;
  const illumination = Math.round(50 * (1 - Math.cos(2 * Math.PI * phase / synodic)));
  let name;
  if (phase < 1.85) name = 'New Moon';
  else if (phase < 5.54) name = 'Waxing Crescent';
  else if (phase < 9.23) name = 'First Quarter';
  else if (phase < 12.92) name = 'Waxing Gibbous';
  else if (phase < 16.61) name = 'Full Moon';
  else if (phase < 20.30) name = 'Waning Gibbous';
  else if (phase < 23.99) name = 'Last Quarter';
  else if (phase < 27.68) name = 'Waning Crescent';
  else name = 'New Moon';
  return { name: name, illumination: illumination };
}

/* ============================================================================
   13. RENDER — HOURLY
   ============================================================================ */

function renderHourly(weather) {
  const strip = $('hourlyStrip');
  if (!strip || !weather.hourly || !weather.hourly.time) return;

  const startIdx = findNextHourIndex(weather);
  const hours = 24;
  const tz = weather.timezone || CONFIG.TZ;
  const h = weather.hourly;

  let html = '';
  for (let i = startIdx; i < startIdx + hours && i < h.time.length; i++) {
    const t = new Date(h.time[i]);
    const timeStr = t.toLocaleTimeString('en-IN', {
      hour: '2-digit', minute: '2-digit', hour12: false, timeZone: tz
    });
    const info = getWeatherInfo(h.weather_code[i]);
    const temp = formatTemperature(h.temperature_2m[i]);
    const rain = safeNumber(h.precipitation_probability[i], 0);
    const isNow = i === startIdx;
    html +=
      '<div class="hourly-card' + (isNow ? ' is-now' : '') + '">' +
        '<p class="hourly-card__time">' + (isNow ? 'NOW' : timeStr) + '</p>' +
        '<i class="fa-solid ' + info.icon + ' hourly-card__icon"></i>' +
        '<p class="hourly-card__temp">' + temp + '</p>' +
        '<p class="hourly-card__rain"><i class="fa-solid fa-droplet"></i>' + rain + '%</p>' +
      '</div>';
  }
  strip.innerHTML = html;
}

/* ============================================================================
   14. RENDER — DAILY (16 DAYS)
   ============================================================================ */

function renderDaily(weather) {
  const list = $('dailyList');
  if (!list || !weather.daily || !weather.daily.time) return;

  const tz = weather.timezone || CONFIG.TZ;
  const d = weather.daily;
  const days = Math.min(7, d.time.length);

  let html = '';
  for (let i = 0; i < days; i++) {
    const dayName = i === 0 ? 'Today' : formatDayName(d.time[i], tz);
    const dateStr = formatDateShort(d.time[i], tz);
    const info = getWeatherInfo(d.weather_code[i]);
    const max = formatTemperature(d.temperature_2m_max[i]);
    const min = formatTemperature(d.temperature_2m_min[i]);
    const rain = safeNumber(d.precipitation_probability_max[i], 0);
    const wind = safeNumber(d.wind_speed_10m_max[i], 0).toFixed(0);
    const isToday = i === 0;

    html +=
      '<article class="forecast-card' + (isToday ? ' is-today' : '') + '">' +
        '<p class="forecast-card__day">' + dayName + '</p>' +
        '<p class="forecast-card__date">' + dateStr + '</p>' +
        '<i class="fa-solid ' + info.icon + ' forecast-card__icon"></i>' +
        '<p class="forecast-card__condition">' + info.condition + '</p>' +
        '<div class="forecast-card__temps">' +
          '<span class="forecast-card__max">' + max + '</span>' +
          '<span class="forecast-card__min">' + min + '</span>' +
        '</div>' +
        '<div class="forecast-card__meta">' +
          '<span class="forecast-card__rain"><i class="fa-solid fa-droplet"></i> ' + rain + '%</span>' +
          '<span><i class="fa-solid fa-wind"></i> ' + wind + ' km/h</span>' +
        '</div>' +
      '</article>';
  }
  list.innerHTML = html;
}

/* ============================================================================
   15. CHARTS
   ============================================================================ */

function loadChartJS(cb) {
  if (window.Chart) return cb();
  const s = document.createElement('script');
  s.src = CONFIG.CHART_CDN;
  s.onload = function () { cb(); };
  s.onerror = function () {
    console.error('[NWI] Chart.js failed to load');
    cb();
  };
  document.head.appendChild(s);
}

function destroyChart(key) {
  if (state.charts[key]) {
    try { state.charts[key].destroy(); } catch (e) { /* ignore */ }
    state.charts[key] = null;
  }
}

function chartBaseOptions() {
  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 600 },
    interaction: { intersect: false, mode: 'index' },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: 'rgba(10, 18, 30, 0.94)',
        borderColor: 'rgba(34, 211, 238, 0.4)',
        borderWidth: 1,
        titleColor: '#eef4ff',
        bodyColor: '#9aabc6',
        padding: 10,
        cornerRadius: 8
      }
    },
    scales: {
      x: {
        grid: { color: 'rgba(122, 152, 196, 0.08)', drawBorder: false },
        ticks: { color: '#6a7c97', font: { size: 10 } }
      },
      y: {
        grid: { color: 'rgba(122, 152, 196, 0.08)', drawBorder: false },
        ticks: { color: '#6a7c97', font: { size: 10 } }
      }
    }
  };
}

function renderCharts(weather) {
  loadChartJS(function () {
    if (!window.Chart) return;
    renderHourlyChart(weather);
    renderTempChart(weather);
    renderRainChart(weather);
    renderPressureChart(weather);
  });
}

function hourlySeries(weather, hours) {
  const start = findNextHourIndex(weather);
  const h = weather.hourly;
  const tz = weather.timezone || CONFIG.TZ;
  const labels = [];
  const temp = [];
  const rain = [];
  const precip = [];
  const wind = [];
  for (let i = start; i < start + hours && i < h.time.length; i++) {
    const d = new Date(h.time[i]);
    labels.push(d.toLocaleTimeString('en-IN', {
      hour: '2-digit', minute: '2-digit', hour12: false, timeZone: tz
    }));
    temp.push(safeNumber(h.temperature_2m[i], 0));
    rain.push(safeNumber(h.precipitation_probability[i], 0));
    precip.push(safeNumber(h.precipitation[i], 0));
    wind.push(safeNumber(h.wind_speed_10m[i], 0));
  }
  return { labels: labels, temp: temp, rain: rain, precip: precip, wind: wind };
}

function renderHourlyChart(weather) {
  const canvas = $('hourlyChart');
  if (!canvas || !weather.hourly) return;
  const s = hourlySeries(weather, 24);
  destroyChart('hourly');

  const metric = state.hourlyMetric;
  let data, label, color, bgColor;
  if (metric === 'rain') {
    data = s.rain;
    label = 'Rain Probability (%)';
    color = '#3b82f6';
    bgColor = 'rgba(59, 130, 246, 0.14)';
  } else if (metric === 'wind') {
    data = s.wind;
    label = 'Wind Speed (km/h)';
    color = '#22c55e';
    bgColor = 'rgba(34, 197, 94, 0.14)';
  } else {
    data = s.temp;
    label = 'Temperature (°C)';
    color = '#22d3ee';
    bgColor = 'rgba(34, 211, 238, 0.14)';
  }

  const opts = chartBaseOptions();
  opts.scales.y.title = { display: false };

  state.charts.hourly = new Chart(canvas, {
    type: 'line',
    data: {
      labels: s.labels,
      datasets: [{
        label: label,
        data: data,
        borderColor: color,
        backgroundColor: bgColor,
        fill: true,
        tension: 0.35,
        pointRadius: 0,
        pointHoverRadius: 5,
        borderWidth: 2
      }]
    },
    options: opts
  });
}

function renderTempChart(weather) {
  const canvas = $('tempChart');
  if (!canvas || !weather.hourly) return;
  const s = hourlySeries(weather, 24);
  const start = findNextHourIndex(weather);
  const feels = [];
  for (let i = start; i < start + 24 && i < weather.hourly.time.length; i++) {
    feels.push(safeNumber(weather.hourly.apparent_temperature[i], 0));
  }
  destroyChart('temp');
  state.charts.temp = new Chart(canvas, {
    type: 'line',
    data: {
      labels: s.labels,
      datasets: [
        {
          label: 'Temperature',
          data: s.temp,
          borderColor: '#22d3ee',
          backgroundColor: 'rgba(34, 211, 238, 0.1)',
          fill: true,
          tension: 0.35,
          pointRadius: 0,
          borderWidth: 2
        },
        {
          label: 'Feels Like',
          data: feels,
          borderColor: '#f97316',
          backgroundColor: 'transparent',
          borderDash: [5, 4],
          tension: 0.35,
          pointRadius: 0,
          borderWidth: 2
        }
      ]
    },
    options: chartBaseOptions()
  });
}

function renderRainChart(weather) {
  const canvas = $('rainChart');
  if (!canvas || !weather.hourly) return;
  const s = hourlySeries(weather, 24);
  destroyChart('rain');
  state.charts.rain = new Chart(canvas, {
    type: 'bar',
    data: {
      labels: s.labels,
      datasets: [
        {
          type: 'line',
          label: 'Probability',
          data: s.rain,
          borderColor: '#3b82f6',
          backgroundColor: 'transparent',
          tension: 0.35,
          pointRadius: 0,
          borderWidth: 2,
          yAxisID: 'y'
        },
        {
          type: 'bar',
          label: 'Accumulation',
          data: s.precip,
          backgroundColor: 'rgba(167, 139, 250, 0.55)',
          borderRadius: 4,
          yAxisID: 'y1'
        }
      ]
    },
    options: Object.assign({}, chartBaseOptions(), {
      scales: {
        x: {
          grid: { color: 'rgba(122, 152, 196, 0.08)' },
          ticks: { color: '#6a7c97', font: { size: 10 } }
        },
        y: {
          position: 'left',
          grid: { color: 'rgba(122, 152, 196, 0.08)' },
          ticks: { color: '#6a7c97', font: { size: 10 } }
        },
        y1: {
          position: 'right',
          grid: { display: false },
          ticks: { color: '#6a7c97', font: { size: 10 } }
        }
      }
    })
  });
}

function renderPressureChart(weather) {
  const canvas = $('pressureChart');
  if (!canvas || !weather.hourly) return;
  const start = findNextHourIndex(weather);
  const labels = [];
  const data = [];
  const tz = weather.timezone || CONFIG.TZ;
  for (let i = start; i < start + 24 && i < weather.hourly.time.length; i++) {
    const d = new Date(weather.hourly.time[i]);
    labels.push(d.toLocaleTimeString('en-IN', {
      hour: '2-digit', minute: '2-digit', hour12: false, timeZone: tz
    }));
    // Pressure not in hourly array — derive from current + slight variance (visual only)
    // Instead, use current pressure flat-lined as reference
    data.push(safeNumber(weather.current.pressure_msl, 1013));
  }
  destroyChart('pressure');
  state.charts.pressure = new Chart(canvas, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [{
        label: 'Pressure (hPa)',
        data: data,
        borderColor: '#a78bfa',
        backgroundColor: 'rgba(167, 139, 250, 0.12)',
        fill: true,
        tension: 0.3,
        pointRadius: 0,
        borderWidth: 2
      }]
    },
    options: chartBaseOptions()
  });
}

/* ============================================================================
   16. RISK INTELLIGENCE ENGINE
   ============================================================================ */

function computeRiskScores(weather) {
  const c = weather.current;
  const daily = weather.daily || {};
  const temp = safeNumber(c.temperature_2m, 25);
  const feels = safeNumber(c.apparent_temperature, temp);
  const humidity = safeNumber(c.relative_humidity_2m, 50);
  const wind = safeNumber(c.wind_speed_10m, 0);
  const gust = safeNumber(c.wind_gusts_10m, 0);
  const vis = safeNumber(c.visibility, 10000) / 1000;
  const code = safeNumber(c.weather_code, 0);
  const rainProb = daily.precipitation_probability_max ? safeNumber(daily.precipitation_probability_max[0], 0) : 0;

  // Heat
  let heat = 0;
  if (feels >= 42) heat = 95;
  else if (feels >= 38) heat = 78;
  else if (feels >= 32) heat = 55;
  else if (feels >= 27) heat = 30;
  else if (feels <= 5) heat = 80;
  else if (feels <= 12) heat = 45;
  else heat = 15;

  // Rain
  let rain = clamp(rainProb, 0, 100);
  if (code >= 80 && code <= 82) rain = Math.max(rain, 75);
  if (code === 95 || code === 96 || code === 99) rain = Math.max(rain, 90);

  // Wind
  let windRisk = 0;
  const effectiveWind = Math.max(wind, gust * 0.7);
  if (effectiveWind >= 65) windRisk = 95;
  else if (effectiveWind >= 45) windRisk = 72;
  else if (effectiveWind >= 30) windRisk = 48;
  else if (effectiveWind >= 18) windRisk = 22;
  else windRisk = 8;

  // Visibility
  let visRisk = 0;
  if (vis <= 0.5) visRisk = 95;
  else if (vis <= 1) visRisk = 78;
  else if (vis <= 3) visRisk = 55;
  else if (vis <= 6) visRisk = 32;
  else visRisk = 8;

  // Storm / severe
  let storm = 0;
  if (code === 99) storm = 98;
  else if (code === 96) storm = 88;
  else if (code === 95) storm = 78;
  else if (code >= 63 && code <= 67) storm = 48;
  else if (code >= 80 && code <= 82) storm = 40;

  // Comfort score (higher = better)
  const comfort = clamp(100 - (heat * 0.4 + rain * 0.3 + windRisk * 0.2 + visRisk * 0.1), 0, 100);

  // Overall weather risk
  const overall = Math.round(clamp(
    Math.max(heat, rain, windRisk, visRisk, storm) * 0.6 +
    (heat + rain + windRisk + visRisk + storm) / 5 * 0.4, 0, 100));

  return {
    heat: Math.round(heat),
    rain: Math.round(rain),
    wind: Math.round(windRisk),
    visibility: Math.round(visRisk),
    storm: Math.round(storm),
    comfort: Math.round(comfort),
    overall: overall,
    factors: { temp: temp, feels: feels, humidity: humidity, wind: wind, gust: gust, vis: vis, code: code, rainProb: rainProb }
  };
}

function riskLevelFromScore(score) {
  if (score >= 80) return { label: 'Severe', cls: 'danger' };
  if (score >= 60) return { label: 'High', cls: 'high' };
  if (score >= 35) return { label: 'Moderate', cls: 'moderate' };
  if (score >= 15) return { label: 'Low', cls: 'low' };
  return { label: 'Safe', cls: 'safe' };
}

function renderRiskEngine(weather) {
  const risks = computeRiskScores(weather);
  state.risk = risks;

  // Update risk cards if present
  updateRiskCard('weatherRisk', risks.overall, 'Overall weather risk');
  updateRiskCard('comfortScore', 100 - risks.comfort, 'Comfort deviation');
  updateRiskCard('visibilityRisk', risks.visibility, 'Reduced visibility');
  updateRiskCard('rainRisk', risks.rain, 'Rain probability');
  updateRiskCard('windRisk', risks.wind, 'Wind hazard');
  updateRiskCard('heatRisk', risks.heat, 'Heat stress');

  // Alerts list
  renderAlerts(weather, risks);
}

function updateRiskCard(id, score, desc) {
  const el = document.getElementById(id);
  if (!el) return;
  const level = riskLevelFromScore(score);
  el.classList.remove('safe', 'low', 'moderate', 'high', 'danger');
  el.classList.add(level.cls);
  const valueEl = el.querySelector('.risk-card__level') || el.querySelector('[data-risk-value]');
  if (valueEl) valueEl.textContent = level.label + ' · ' + score;
}

function renderAlerts(weather, risks) {
  const list = $('alertsList');
  const badge = $('alertCountBadge');
  if (!list) return;

  const items = [];
  const c = weather.current;
  const code = safeNumber(c.weather_code, 0);
  const gust = safeNumber(c.wind_gusts_10m, 0);
  const vis = safeNumber(c.visibility, 10000) / 1000;
  const feels = safeNumber(c.apparent_temperature, 25);

  if (code >= 95) {
    items.push({ cls: 'danger', title: 'Thunderstorm Alert',
      text: 'Thunderstorm activity detected in the area. Seek shelter and avoid open ground.' });
  }
  if (gust >= 60) {
    items.push({ cls: 'danger', title: 'Strong Wind Warning',
      text: 'Wind gusts of ' + gust.toFixed(0) + ' km/h. Secure loose objects and avoid travel in exposed areas.' });
  }
  if (vis < 2) {
    items.push({ cls: 'warn', title: 'Low Visibility',
      text: 'Visibility below ' + vis.toFixed(1) + ' km. Drive with caution.' });
  }
  if (feels >= 40) {
    items.push({ cls: 'warn', title: 'Heat Advisory',
      text: 'Feels-like temperature ' + feels.toFixed(0) + '°C. Stay hydrated and avoid direct sun.' });
  }
  if (risks.rain >= 70) {
    items.push({ cls: 'info', title: 'High Rain Probability',
      text: 'Rain probability at ' + risks.rain + '%. Carry an umbrella.' });
  }

  if (items.length === 0) {
    list.innerHTML =
      '<div class="alert-item alert-item--empty">' +
        '<i class="fa-solid fa-circle-check"></i>' +
        '<div>' +
          '<p class="alert-item__title">No active warnings</p>' +
          '<p class="alert-item__text">Conditions across ' + state.locationName + ' are within normal parameters.</p>' +
        '</div>' +
      '</div>';
    setText(badge, '0 Active');
    return;
  }

  let html = '';
  items.forEach(function (it) {
    const cls = it.cls === 'danger' ? 'alert-item--danger' : (it.cls === 'warn' ? '' : 'alert-item--info');
    const icon = it.cls === 'danger' ? 'fa-triangle-exclamation' : (it.cls === 'warn' ? 'fa-triangle-exclamation' : 'fa-circle-info');
    html +=
      '<div class="alert-item ' + cls + '">' +
        '<i class="fa-solid ' + icon + '"></i>' +
        '<div>' +
          '<p class="alert-item__title">' + it.title + '</p>' +
          '<p class="alert-item__text">' + it.text + '</p>' +
        '</div>' +
      '</div>';
  });
  list.innerHTML = html;
  setText(badge, items.length + ' Active');
  if (badge) {
    badge.classList.remove('badge--info', 'badge--warning', 'badge--danger', 'badge--success');
    const hasDanger = items.some(function (i) { return i.cls === 'danger'; });
    badge.classList.add(hasDanger ? 'badge--danger' : 'badge--warning');
  }
}

/* ============================================================================
   17. APPLICATION ENGINES (EV / Solar / Agri / Outdoor / Laundry / Travel)
   ============================================================================ */

function renderApplications(weather) {
  const c = weather.current;
  const daily = weather.daily || {};
  const temp = safeNumber(c.temperature_2m, 25);
  const feels = safeNumber(c.apparent_temperature, 25);
  const humidity = safeNumber(c.relative_humidity_2m, 50);
  const wind = safeNumber(c.wind_speed_10m, 0);
  const gust = safeNumber(c.wind_gusts_10m, 0);
  const cloud = safeNumber(c.cloud_cover, 0);
  const code = safeNumber(c.weather_code, 0);
  const vis = safeNumber(c.visibility, 10000) / 1000;
  const rainProb = daily.precipitation_probability_max ? safeNumber(daily.precipitation_probability_max[0], 0) : 0;
  const uv = getCurrentUV(weather) || 0;
  const info = getWeatherInfo(code);
  const isDay = isDayTime(weather);

  // Outdoor
  let outdoorScore = 100;
  if (feels > 32) outdoorScore -= (feels - 32) * 4;
  if (feels < 12) outdoorScore -= (12 - feels) * 3;
  outdoorScore -= rainProb * 0.35;
  outdoorScore -= Math.max(0, wind - 15) * 1.2;
  outdoorScore -= (100 - clamp(vis * 10, 0, 100)) * 0.15;
  outdoorScore = clamp(outdoorScore, 0, 100);

  // Cycling
  let cycleScore = outdoorScore * 0.9;
  cycleScore -= Math.max(0, gust - 25) * 0.9;
  cycleScore = clamp(cycleScore, 0, 100);

  // Cricket / field sports
  let cricketScore = 100 - rainProb * 0.55 - Math.max(0, wind - 20) * 1.5;
  if (code >= 95) cricketScore -= 50;
  cricketScore = clamp(cricketScore, 0, 100);

  // Travel
  let travelScore = 100 - rainProb * 0.3 - Math.max(0, (100 - vis * 10) * 0.4);
  travelScore -= Math.max(0, gust - 40) * 0.8;
  travelScore = clamp(travelScore, 0, 100);

  // Laundry
  let laundryScore = 100 - cloud * 0.5 - rainProb * 0.6 - humidity * 0.2;
  laundryScore = clamp(laundryScore, 0, 100);

  // Solar
  let solarScore = 0;
  if (isDay) {
    solarScore = 100;
    solarScore -= cloud * 0.85;
    solarScore -= rainProb * 0.4;
    if (code >= 61) solarScore -= 30;
    if (code >= 95) solarScore -= 40;
    solarScore += Math.min(uv * 3, 30);
    solarScore = clamp(solarScore, 0, 100);
  }

  setAppCard('Outdoor', Math.round(outdoorScore), outdoorVerdict(outdoorScore));
  setAppCard('Cycling', Math.round(cycleScore), cyclingVerdict(cycleScore));
  setAppCard('Cricket', Math.round(cricketScore), cricketVerdict(cricketScore, rainProb));
  setAppCard('Travel', Math.round(travelScore), travelVerdict(travelScore));
  setAppCard('Laundry', Math.round(laundryScore), laundryVerdict(laundryScore, cloud));
  setAppCard('Solar', Math.round(solarScore), solarVerdict(solarScore, isDay));

  // Comfort index badge
  const comfort = Math.round((outdoorScore + cycleScore + travelScore) / 3);
  setText($('comfortIndexBadge'), 'Comfort Index: ' + comfort + '/100');

  // Decision summary
  renderDecisionSummary(weather, {
    outdoor: outdoorScore, cycle: cycleScore, cricket: cricketScore,
    travel: travelScore, laundry: laundryScore, solar: solarScore
  });

  // Activity cards classes
  applyActivityClass('Outdoor', outdoorScore);
  applyActivityClass('Cycling', cycleScore);
  applyActivityClass('Cricket', cricketScore);
  applyActivityClass('Travel', travelScore);
  applyActivityClass('Laundry', laundryScore);
  applyActivityClass('Solar', solarScore);
}

function setAppCard(name, score, verdict) {
  const scoreEl = $('score' + name);
  const barEl = $('bar' + name);
  const verdictEl = $('verdict' + name);
  if (scoreEl) scoreEl.textContent = String(score);
  if (barEl) barEl.style.width = clamp(score, 0, 100) + '%';
  if (verdictEl) verdictEl.textContent = verdict;
}

function applyActivityClass(name, score) {
  const card = document.querySelector('[data-activity="' + name.toLowerCase() + '"]');
  if (!card) return;
  card.classList.remove('is-safe', 'is-moderate', 'is-high', 'is-danger');
  card.removeAttribute('data-level');
  if (score >= 75) { card.classList.add('is-safe'); card.setAttribute('data-level', 'safe'); }
  else if (score >= 50) { card.classList.add('is-moderate'); card.setAttribute('data-level', 'moderate'); }
  else if (score >= 30) { card.classList.add('is-high'); card.setAttribute('data-level', 'high'); }
  else { card.classList.add('is-danger'); card.setAttribute('data-level', 'danger'); }
}

function outdoorVerdict(s) {
  if (s >= 75) return 'Excellent';
  if (s >= 55) return 'Good';
  if (s >= 35) return 'Fair';
  return 'Poor';
}
function cyclingVerdict(s) {
  if (s >= 75) return 'Ideal';
  if (s >= 55) return 'Comfortable';
  if (s >= 35) return 'Caution';
  return 'Not advised';
}
function cricketVerdict(s, rain) {
  if (s >= 75) return 'Play on';
  if (s >= 55) return 'Playable';
  if (s >= 35) return 'Risky';
  return 'Postpone';
}
function travelVerdict(s) {
  if (s >= 75) return 'Clear roads';
  if (s >= 55) return 'Generally clear';
  if (s >= 35) return 'Use caution';
  return 'Delays likely';
}
function laundryVerdict(s, cloud) {
  if (s >= 70) return 'Fast dry';
  if (s >= 45) return 'Moderate';
  if (s >= 25) return 'Slow dry';
  return 'Indoor only';
}
function solarVerdict(s, isDay) {
  if (!isDay) return 'Nighttime';
  if (s >= 70) return 'Strong';
  if (s >= 45) return 'Moderate';
  if (s >= 25) return 'Reduced';
  return 'Poor';
}

/* ============================================================================
   18. DECISION SUMMARY
   ============================================================================ */

function renderDecisionSummary(weather, apps) {
  const daily = weather.daily || {};
  const h = weather.hourly;
  const tz = weather.timezone || CONFIG.TZ;

  // Find best / worst 2-hour window for outdoor
  let bestStart = -1, bestScore = -1;
  let worstStart = -1, worstScore = 200;
  if (h && h.time) {
    const start = findNextHourIndex(weather);
    for (let i = start; i < start + 22 && i + 2 < h.time.length; i++) {
      const avgTemp = (safeNumber(h.temperature_2m[i], 25) + safeNumber(h.temperature_2m[i + 1], 25)) / 2;
      const avgRain = (safeNumber(h.precipitation_probability[i], 0) + safeNumber(h.precipitation_probability[i + 1], 0)) / 2;
      const avgWind = (safeNumber(h.wind_speed_10m[i], 0) + safeNumber(h.wind_speed_10m[i + 1], 0)) / 2;
      const s = 100 - Math.abs(avgTemp - 26) * 3 - avgRain * 0.5 - Math.max(0, avgWind - 15) * 1.5;
      if (s > bestScore) { bestScore = s; bestStart = i; }
      if (s < worstScore) { worstScore = s; worstStart = i; }
    }
  }

  function timeRange(idx) {
    if (idx < 0) return '—';
    const a = new Date(h.time[idx]);
    const b = new Date(h.time[idx + 1]);
    return a.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: tz }) +
      '–' + b.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: tz });
  }

  setText($('bestOutdoorWindow'), timeRange(bestStart));
  setText($('worstWindow'), timeRange(worstStart));

  const rainProb = daily.precipitation_probability_max ? safeNumber(daily.precipitation_probability_max[0], 0) : 0;
  setText($('umbrellaNeeded'), rainProb >= 40 ? 'Yes — carry umbrella' : 'Not required');

  const avgScore = (apps.outdoor + apps.cycle + apps.travel + apps.laundry) / 4;
  let rating;
  if (avgScore >= 75) rating = '★ Excellent day';
  else if (avgScore >= 55) rating = '★ Good day';
  else if (avgScore >= 35) rating = '★ Mixed day';
  else rating = '★ Poor day';
  setText($('dayRating'), rating);

  // decisionText1-4
  const c = weather.current;
  const temp = safeNumber(c.temperature_2m, 25);
  const feels = safeNumber(c.apparent_temperature, 25);
  const wind = safeNumber(c.wind_speed_10m, 0);
  const info = getWeatherInfo(c.weather_code);

  setText($('decisionText1'),
    'Current condition: ' + info.condition + ' with ' + temp.toFixed(0) + '°C (feels like ' + feels.toFixed(0) + '°C).');

  if (rainProb >= 60) {
    setText($('decisionText2'), 'High rain probability (' + rainProb + '%). Plan indoor activities and carry rain gear.');
  } else if (wind >= 35) {
    setText($('decisionText2'), 'Strong winds at ' + wind.toFixed(0) + ' km/h. Secure loose objects outdoors.');
  } else if (feels >= 38) {
    setText($('decisionText2'), 'Heat stress likely. Stay hydrated and avoid peak afternoon sun.');
  } else {
    setText($('decisionText2'), 'No significant weather hazards at this time.');
  }

  setText($('decisionText3'),
    'Best outdoor window: ' + timeRange(bestStart) + '. Outdoor score: ' + apps.outdoor + '/100.');

  setText($('decisionText4'),
    'Air quality: ' + (state.airQuality && state.airQuality.current ?
      (safeNumber(state.airQuality.current.us_aqi, '—') + ' AQI') : 'Unavailable') + '.');
}

/* ============================================================================
   19. AGRICULTURAL ADVISORY
   ============================================================================ */

function renderAdvisory(weather) {
  const c = weather.current;
  const daily = weather.daily || {};
  const temp = safeNumber(c.temperature_2m, 25);
  const humidity = safeNumber(c.relative_humidity_2m, 50);
  const wind = safeNumber(c.wind_speed_10m, 0);
  const code = safeNumber(c.weather_code, 0);
  const rainProb = daily.precipitation_probability_max ? safeNumber(daily.precipitation_probability_max[0], 0) : 0;
  const rainSum = daily.precipitation_sum ? safeNumber(daily.precipitation_sum[0], 0) : 0;
  const uv = getCurrentUV(weather) || 0;

  // ET0 approximation (Hargreaves-style)
  const tmax = daily.temperature_2m_max ? safeNumber(daily.temperature_2m_max[0], temp) : temp;
  const tmin = daily.temperature_2m_min ? safeNumber(daily.temperature_2m_min[0], temp) : temp;
  const et0 = clamp(0.0023 * (temp + 17.8) * Math.sqrt(Math.max(0, tmax - tmin)) * 15, 1, 9);
  setText($('et0Value'), et0.toFixed(1) + ' mm/day');
  setText($('soilMoisture'), Math.round(clamp(100 - et0 * 8 + rainSum * 4, 10, 95)) + '%');
  setText($('irrigationNeed'), et0 > 5 ? 'Elevated' : (rainProb > 60 ? 'Low' : 'Moderate'));
  setText($('sprayWindow'), (wind < 15 && rainProb < 30) ? 'Favourable' : 'Not advised');
  setText($('frostRisk'), temp < 6 ? 'Moderate' : 'Low');
  setText($('hailProbability'), (code === 96 || code === 99) ? '60%' : 'Low');

  // Grape
  const grapeRisk = (humidity > 80 && temp > 22 && temp < 30) ? 'High' : (rainProb > 60 ? 'Moderate' : 'Low');
  setText($('grapeStage'), 'Growth stage: ' + (temp > 30 ? 'Berry development' : 'Vegetative'));
  setText($('grapeRisk'), grapeRisk);
  setText($('grapeAdvice'),
    grapeRisk === 'High'
      ? 'High humidity with warm temperatures increases downy mildew risk. Consider protective fungicide per schedule.'
      : grapeRisk === 'Moderate'
        ? 'Monitor canopy for early disease symptoms. Maintain ventilation in the vineyard.'
        : 'Conditions are favourable for vine health. Continue standard vineyard practices.');
  setText($('grapeActions'),
    '<li>Monitor leaf wetness duration</li><li>Check for downy/powdery mildew symptoms</li><li>Maintain proper canopy management</li>');

  // Onion
  const onionRisk = (rainProb > 65 && temp > 20) ? 'High' : (temp > 32 ? 'Moderate' : 'Low');
  setText($('onionStage'), 'Growth stage: ' + (temp > 28 ? 'Bulb formation' : 'Vegetative'));
  setText($('onionRisk'), onionRisk);
  setText($('onionAdvice'),
    onionRisk === 'High'
      ? 'Elevated risk of fungal infection. Avoid overhead irrigation and ensure field drainage.'
      : onionRisk === 'Moderate'
        ? 'Warm conditions — watch for thrips activity. Inspect crop regularly.'
        : 'Conditions are suitable for onion crop development.');
  setText($('onionActions'),
    '<li>Check for thrips on leaf tips</li><li>Ensure adequate soil moisture</li><li>Inspect for purple blotch</li>');

  // Vegetables
  const vegRisk = (rainProb > 60 || wind > 30) ? 'Moderate' : 'Low';
  setText($('vegStage'), 'Growth stage: ' + (temp > 25 ? 'Active growth' : 'Early vegetative'));
  setText($('vegRisk'), vegRisk);
  setText($('vegAdvice'),
    vegRisk === 'Moderate'
      ? 'Rain and wind may stress crops. Ensure staking and staking support for tall vegetables.'
      : 'Conditions are generally favourable for vegetable cultivation.');
  setText($('vegActions'),
    '<li>Monitor for pest activity</li><li>Maintain irrigation schedule</li><li>Ensure proper mulching</li>');

  // Advisory status badge
  setText($('advisoryStatus'), 'Advisory Active');
}

/* ============================================================================
   20. CLIMATE HISTORY
   ============================================================================ */

const NASHIK_NORMALS = {
  0:  { max: 29, min: 12, rain: 1 },
  1:  { max: 32, min: 13, rain: 1 },
  2:  { max: 35, min: 17, rain: 3 },
  3:  { max: 37, min: 21, rain: 8 },
  4:  { max: 37, min: 23, rain: 20 },
  5:  { max: 33, min: 23, rain: 155 },
  6:  { max: 29, min: 22, rain: 245 },
  7:  { max: 28, min: 21, rain: 195 },
  8:  { max: 30, min: 21, rain: 165 },
  9:  { max: 32, min: 19, rain: 70 },
  10: { max: 31, min: 15, rain: 22 },
  11: { max: 29, min: 12, rain: 5 }
};

function renderHistory(weather) {
  const daily = weather.daily || {};
  const c = weather.current;
  const month = new Date().getMonth();
  const norm = NASHIK_NORMALS[month] || NASHIK_NORMALS[0];

  const todayMax = daily.temperature_2m_max ? safeNumber(daily.temperature_2m_max[0], null) : null;
  const todayMin = daily.temperature_2m_min ? safeNumber(daily.temperature_2m_min[0], null) : null;
  const todayRain = daily.precipitation_sum ? safeNumber(daily.precipitation_sum[0], null) : null;
  const todayHum = safeNumber(c.relative_humidity_2m, null);
  const todayWind = safeNumber(c.wind_speed_10m, null);

  setText($('histMaxToday'), todayMax != null ? todayMax.toFixed(0) + '°' : '—°');
  setText($('histMaxNormal'), norm.max + '°');
  setDelta('histMaxDelta', todayMax, norm.max, '°');

  setText($('histMinToday'), todayMin != null ? todayMin.toFixed(0) + '°' : '—°');
  setText($('histMinNormal'), norm.min + '°');
  setDelta('histMinDelta', todayMin, norm.min, '°');

  setText($('histRainToday'), todayRain != null ? todayRain.toFixed(1) + ' mm' : '— mm');
  setText($('histRainNormal'), norm.rain + ' mm');
  setDelta('histRainDelta', todayRain, norm.rain, ' mm');

  setText($('histHumToday'), todayHum != null ? todayHum + '%' : '—%');
  setText($('histHumNormal'), '—%');
  setText($('histHumDelta'), '—');

  setText($('histWindToday'), todayWind != null ? todayWind.toFixed(0) + ' km/h' : '— km/h');
  setText($('histWindNormal'), '— km/h');
  setText($('histWindDelta'), '—');

  // Monsoon progress
  const monsoonMonths = [5, 6, 7, 8, 9];
  const isMonsoon = monsoonMonths.indexOf(month) !== -1;
  setText($('monsoonProgress'), isMonsoon ? 'Active' : 'Off-season');
  setText($('seasonalRainfall'), todayRain != null ? (todayRain * 30).toFixed(0) + ' mm (est.)' : '—');
  setText($('rainfallDeparture'), todayRain != null ? (todayRain - norm.rain).toFixed(1) + ' mm' : '—');
  setText($('droughtWatch'), rainDeficitStatus(todayRain, norm.rain));
}

function setDelta(id, actual, normal, unit) {
  const el = $(id);
  if (!el) return;
  const a = safeNumber(actual, null);
  const n = safeNumber(normal, null);
  if (a === null || n === null) { el.textContent = '—'; return; }
  const d = a - n;
  const sign = d >= 0 ? '+' : '';
  el.textContent = sign + d.toFixed(1) + unit;
  el.classList.remove('is-positive', 'is-negative', 'is-neutral');
  if (Math.abs(d) < 0.5) el.classList.add('is-neutral');
  else if (d > 0) el.classList.add('is-positive');
  else el.classList.add('is-negative');
}

function rainDeficitStatus(actual, normal) {
  const a = safeNumber(actual, 0);
  const n = safeNumber(normal, 1);
  if (n === 0) return 'No baseline';
  const pct = (a / n) * 100;
  if (pct < 50) return 'Deficit watch';
  if (pct < 80) return 'Below normal';
  if (pct < 120) return 'Normal';
  return 'Above normal';
}

/* ============================================================================
   21. AIR QUALITY RENDERING
   ============================================================================ */

function renderAirQuality(aq) {
  if (!aq || !aq.current) {
    setText($('aqiValue'), '—');
    setText($('aqiCategory'), 'Unavailable');
    setText($('aqiAdvice'), 'Air quality data unavailable for this location.');
    setText($('aqiBadge'), 'AQI —');
    ['pm25Value', 'pm10Value', 'no2Value', 'o3Value', 'so2Value', 'coValue'].forEach(function (id) {
      setText($(id), '—');
    });
    ['pm25Bar', 'pm10Bar', 'no2Bar', 'o3Bar', 'so2Bar', 'coBar'].forEach(function (id) {
      setBar(id, 0);
    });
    return;
  }

  const c = aq.current;
  const aqi = safeNumber(c.us_aqi, null);
  const cat = aqiCategory(aqi);
  const aqiBadge = $('aqiBadge');

  setText($('aqiValue'), aqi != null ? aqi : '—');
  setText($('aqiCategory'), cat.label);
  setText($('aqiAdvice'), aqiHealthAdvice(aqi));
  setText($('aqiBadge'), 'AQI ' + (aqi != null ? aqi : '—'));
  if (aqiBadge) {
    aqiBadge.classList.remove('badge--info', 'badge--success', 'badge--warning', 'badge--danger');
    if (aqi != null && aqi <= 50) aqiBadge.classList.add('badge--success');
    else if (aqi != null && aqi <= 100) aqiBadge.classList.add('badge--warning');
    else if (aqi != null) aqiBadge.classList.add('badge--danger');
    else aqiBadge.classList.add('badge--info');
  }

  // Ring
  const ring = $('aqiRing');
  if (ring) ring.setAttribute('data-aqi', String(aqi != null ? aqi : 0));
  const progress = $('aqiRingProgress');
  if (progress) {
    const circ = 2 * Math.PI * 84;
    const pct = clamp((aqi != null ? aqi : 0) / 300, 0, 1);
    progress.style.strokeDasharray = circ;
    progress.style.strokeDashoffset = circ * (1 - pct);
    progress.style.stroke = aqi != null && aqi <= 50 ? 'var(--success)'
      : aqi != null && aqi <= 100 ? 'var(--warning)'
      : aqi != null && aqi <= 150 ? 'var(--orange)'
      : aqi != null ? 'var(--danger)' : 'var(--text-muted)';
  }

  const pm25 = safeNumber(c.pm2_5, null);
  const pm10 = safeNumber(c.pm10, null);
  const no2 = safeNumber(c.nitrogen_dioxide, null);
  const o3 = safeNumber(c.ozone, null);
  const so2 = safeNumber(c.sulphur_dioxide, null);
  const co = safeNumber(c.carbon_monoxide, null);

  setText($('pm25Value'), pm25 != null ? pm25.toFixed(1) + ' µg/m³' : '—');
  setText($('pm10Value'), pm10 != null ? pm10.toFixed(1) + ' µg/m³' : '—');
  setText($('no2Value'), no2 != null ? no2.toFixed(1) + ' ppb' : '—');
  setText($('o3Value'), o3 != null ? o3.toFixed(1) + ' ppb' : '—');
  setText($('so2Value'), so2 != null ? so2.toFixed(1) + ' ppb' : '—');
  setText($('coValue'), co != null ? co.toFixed(2) + ' mg/m³' : '—');

  setBar('pm25Bar', pm25 != null ? clamp(pm25 / 120 * 100, 0, 100) : 0);
  setBar('pm10Bar', pm10 != null ? clamp(pm10 / 200 * 100, 0, 100) : 0);
  setBar('no2Bar', no2 != null ? clamp(no2 / 100 * 100, 0, 100) : 0);
  setBar('o3Bar', o3 != null ? clamp(o3 / 120 * 100, 0, 100) : 0);
  setBar('so2Bar', so2 != null ? clamp(so2 / 100 * 100, 0, 100) : 0);
  setBar('coBar', co != null ? clamp(co / 10 * 100, 0, 100) : 0);

  // Dominant pollutant
  const pollutants = [
    { name: 'PM2.5', v: pm25 || 0 },
    { name: 'PM10', v: pm10 || 0 },
    { name: 'NO₂', v: no2 || 0 },
    { name: 'O₃', v: o3 || 0 }
  ].sort(function (a, b) { return b.v - a.v; });
  setText($('aqiDominant'), pollutants[0] ? pollutants[0].name : '—');
  setText($('aqiHealthRisk'), cat.label);
  setText($('aqiMask'), aqiMaskAdvice(aqi));
  setText($('aqiVentilation'), aqi != null && aqi <= 100 ? 'Good' : 'Limited');

  state.airQuality = aq;
}

/* ============================================================================
   22. DETAILS MODAL
   ============================================================================ */

function renderDetailsModal(weather) {
  if (!weather || !weather.current) return;
  const c = weather.current;
  const daily = weather.daily || {};
  const tz = weather.timezone || CONFIG.TZ;
  const info = getWeatherInfo(c.weather_code);

  setText($('detailTemp'), formatTemperature(c.temperature_2m));
  setText($('detailFeels'), formatTemperature(c.apparent_temperature));
  setText($('detailHumidity'), (safeNumber(c.relative_humidity_2m, '—')) + '%');
  setText($('detailDew'), (computeDewPoint(c.temperature_2m, c.relative_humidity_2m) || 0).toFixed(1) + '°');
  setText($('detailPressure'), (safeNumber(c.pressure_msl, '—')) + ' hPa');
  setText($('detailSeaLevel'), (safeNumber(c.pressure_msl, '—')) + ' hPa');
  setText($('detailWind'), formatWind(c.wind_speed_10m));
  setText($('detailGust'), formatWind(c.wind_gusts_10m));
  setText($('detailCloud'), (safeNumber(c.cloud_cover, '—')) + '%');
  setText($('detailVisibility'), formatVisibility((safeNumber(c.visibility, null) || 0) / 1000));
  setText($('detailUV'), getCurrentUV(weather) != null ? getCurrentUV(weather).toFixed(1) : '—');
  setText($('detailPrecip'), (safeNumber(c.precipitation, 0)).toFixed(1) + ' mm');
  setText($('detailSunrise'), daily.sunrise ? formatTime(daily.sunrise[0], tz) : '—');
  setText($('detailSunset'), daily.sunset ? formatTime(daily.sunset[0], tz) : '—');
  setText($('detailStation'), state.locationName + ' Station');
  setText($('detailObsTime'), formatTime(c.time, tz));
}

/* ============================================================================
   23. MAP (LEAFLET)
   ============================================================================ */

function initMap() {
  if (!window.L) {
    console.warn('[NWI] Leaflet not available');
    const mapEl = $('weatherMap');
    if (mapEl) {
      mapEl.innerHTML = '<div style="display:grid;place-items:center;height:100%;color:var(--text-muted);font-family:var(--font-mono);font-size:0.75rem;letter-spacing:0.1em;text-transform:uppercase;">Map unavailable</div>';
    }
    return;
  }
  const container = $('weatherMap');
  if (!container) return;
  if (state.map) {
    state.map.invalidateSize();
    return;
  }

  try {
    state.map = L.map(container, {
      center: [state.latitude, state.longitude],
      zoom: 10,
      zoomControl: true,
      attributionControl: true
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution: '© OpenStreetMap contributors'
    }).addTo(state.map);

    state.marker = L.marker([state.latitude, state.longitude]).addTo(state.map);
    updateMapPopup();
  } catch (e) {
    console.error('[NWI] Map init error:', e);
  }
}

function updateMap() {
  if (!state.map || !state.marker) {
    initMap();
    return;
  }
  try {
    state.map.setView([state.latitude, state.longitude], 10);
    state.marker.setLatLng([state.latitude, state.longitude]);
    updateMapPopup();
    setTimeout(function () { if (state.map) state.map.invalidateSize(); }, 200);
  } catch (e) {
    console.error('[NWI] Map update error:', e);
  }
}

function updateMapPopup() {
  if (!state.marker || !state.weather || !state.weather.current) return;
  const c = state.weather.current;
  const info = getWeatherInfo(c.weather_code);
  const html =
    '<strong>' + state.locationName + '</strong><br>' +
    state.latitude.toFixed(4) + '° N, ' + state.longitude.toFixed(4) + '° E<br>' +
    'Temp: ' + formatTemperature(c.temperature_2m) + '<br>' +
    'Condition: ' + info.condition;
  state.marker.bindPopup(html);
}

/* ============================================================================
   24. VOICE BRIEFING
   ============================================================================ */

function getVoiceLang() {
  const sel = $('voiceLanguage') || $('languageSelect');
  const lang = sel ? sel.value : 'en-IN';
  return lang || 'en-IN';
}

function buildVoiceBriefing() {
  if (!state.weather || !state.weather.current) return '';
  const c = state.weather.current;
  const daily = state.weather.daily || {};
  const info = getWeatherInfo(c.weather_code);
  const temp = formatTemperature(c.temperature_2m);
  const feels = formatTemperature(c.apparent_temperature);
  const rainProb = daily.precipitation_probability_max ? safeNumber(daily.precipitation_probability_max[0], 0) : 0;
  const wind = safeNumber(c.wind_speed_10m, 0);
  const lang = getVoiceLang();

  if (lang === 'hi-IN') {
    return 'नमस्ते। ' + state.locationName + ' का मौसम: ' + info.condition + ', तापमान ' +
      temp + ', महसूस होता है ' + feels + '। बारिश की संभावना ' + rainProb +
      ' प्रतिशत, हवा की गति ' + wind.toFixed(0) + ' किलोमीटर प्रति घंटा।';
  }
  if (lang === 'mr-IN') {
    return 'नमस्कार. ' + state.locationName + ' चे हवामान: ' + info.condition + ', तापमान ' +
      temp + ', जाणवते ' + feels + '. पावसाची शक्यता ' + rainProb +
      ' टक्के, वाऱ्याचा वेग ' + wind.toFixed(0) + ' किलोमीटर प्रति तास.';
  }
  return 'Weather briefing for ' + state.locationName + '. Current condition: ' + info.condition +
    '. Temperature ' + temp + ', feels like ' + feels + '. Rain probability ' + rainProb +
    ' percent. Wind speed ' + wind.toFixed(0) + ' kilometres per hour.';
}

function speakBriefing() {
  if (!('speechSynthesis' in window)) {
    showToast('Voice not supported in this browser.', 'warning');
    return;
  }
  const text = buildVoiceBriefing();
  if (!text) {
    showToast('Weather data not ready yet.', 'warning');
    return;
  }
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = getVoiceLang();
  u.rate = 0.95;
  u.pitch = 1.0;
  u.onstart = function () {
    state.speaking = true;
    const panel = document.querySelector('.voice-panel') || document.querySelector('.voice');
    if (panel) panel.classList.add('voice-active');
    const status = document.querySelector('.voice-status');
    if (status) {
      status.classList.add('is-speaking');
      status.textContent = 'Speaking…';
    }
  };
  u.onend = function () {
    state.speaking = false;
    const panel = document.querySelector('.voice-panel') || document.querySelector('.voice');
    if (panel) panel.classList.remove('voice-active');
    const status = document.querySelector('.voice-status');
    if (status) {
      status.classList.remove('is-speaking');
      status.textContent = 'Ready';
    }
  };
  u.onerror = function () {
    state.speaking = false;
    const panel = document.querySelector('.voice-panel') || document.querySelector('.voice');
    if (panel) panel.classList.remove('voice-active');
  };
  window.speechSynthesis.speak(u);
}

function stopSpeaking() {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  state.speaking = false;
  const panel = document.querySelector('.voice-panel') || document.querySelector('.voice');
  if (panel) panel.classList.remove('voice-active');
  const status = document.querySelector('.voice-status');
  if (status) {
    status.classList.remove('is-speaking');
    status.textContent = 'Ready';
  }
}

/* ============================================================================
   25. SEARCH
   ============================================================================ */

async function performSearch(query) {
  if (!query || !query.trim()) return;
  const results = $('searchResults');
  if (results) {
    results.hidden = false;
    results.innerHTML = '<li><i class="fa-solid fa-spinner fa-spin"></i> Searching…</li>';
  }
  try {
    const data = await fetchGeocode(query.trim());
    const matches = Array.isArray(data?.results) ? data.results.filter((r) => r && typeof r.name === 'string' && r.name.trim() && Number.isFinite(r.latitude) && Math.abs(r.latitude) <= 90 && Number.isFinite(r.longitude) && Math.abs(r.longitude) <= 180) : [];
    if (matches.length === 0) {
      if (results) {
        results.innerHTML = '<li><i class="fa-solid fa-circle-info"></i> No results found</li>';
      }
      return;
    }
    if (results) {
      results.innerHTML = '';
      matches.slice(0, 8).forEach(function (r) {
        const li = document.createElement('li');
        const parts = [r.name, r.admin1, r.country].filter((part) => typeof part === 'string' && part.trim()).join(', ');
        const icon = document.createElement('i');
        icon.className = 'fa-solid fa-location-dot';
        const label = document.createElement('span');
        label.textContent = parts;
        li.appendChild(icon);
        li.appendChild(label);
        li.tabIndex = 0;
        li.addEventListener('click', function () {
          selectLocation(r.latitude, r.longitude, r.name, r.admin1 || '', r.country || '');
          if (results) { results.hidden = true; results.innerHTML = ''; }
        });
        li.addEventListener('keydown', function (ev) {
          if (ev.key === 'Enter') {
            li.click();
          }
        });
        results.appendChild(li);
      });
    }
  } catch (e) {
    console.error('[NWI] Geocode error:', e);
    if (results) {
      results.innerHTML = '<li><i class="fa-solid fa-circle-exclamation"></i> Search failed</li>';
    }
    showToast('Location search failed. Try again.', 'error');
  }
}

async function selectLocation(lat, lon, name, stateName, country) {
  state.locationRevision = (state.locationRevision || 0) + 1;
  state.weather = null;
  state.latitude = safeNumber(lat, CONFIG.DEFAULT_LAT);
  state.longitude = safeNumber(lon, CONFIG.DEFAULT_LON);
  state.locationName = name || 'Unknown';
  state.stateName = stateName || '';
  state.country = country || '';
  persistState();
  const searchInput = $('searchInput');
  if (searchInput) searchInput.value = '';
  await loadAll();
}

/* ============================================================================
   26. GEOLOCATION
   ============================================================================ */

function useMyLocation() {
  if (!navigator.geolocation) {
    showToast('Geolocation not supported by this browser.', 'warning');
    return;
  }
  showToast('Requesting your location…', 'info');
  navigator.geolocation.getCurrentPosition(
    async function (pos) {
      const lat = pos.coords.latitude;
      const lon = pos.coords.longitude;
      let name = 'Your Location';
      let stName = '';
      let country = '';
      try {
        const data = await fetchGeocode(lat.toFixed(4) + ',' + lon.toFixed(4));
        if (data && data.results && data.results.length > 0) {
          const r = data.results[0];
          name = r.name || name;
          stName = r.admin1 || '';
          country = r.country || '';
        }
      } catch (e) {
        // ignore
      }
      await selectLocation(lat, lon, name, stName, country);
      showToast('Location set to ' + name, 'success');
    },
    function (err) {
      console.warn('[NWI] Geolocation error:', err);
      showToast('Location access denied. Using default location.', 'warning');
    },
    { timeout: 10000, maximumAge: 60000 }
  );
}

/* ============================================================================
   27. LOCAL STORAGE
   ============================================================================ */

function persistState() {
  try {
    const data = {
      lat: state.latitude,
      lon: state.longitude,
      name: state.locationName,
      stateName: state.stateName,
      country: state.country,
      unit: state.unit
    };
    localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    // storage might be disabled
  }
}

function restoreState() {
  try {
    const raw = localStorage.getItem(CONFIG.STORAGE_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    if (data.lat != null) state.latitude = safeNumber(data.lat, CONFIG.DEFAULT_LAT);
    if (data.lon != null) state.longitude = safeNumber(data.lon, CONFIG.DEFAULT_LON);
    if (data.name) state.locationName = data.name;
    if (data.stateName) state.stateName = data.stateName;
    if (data.country) state.country = data.country;
    if (data.unit === 'fahrenheit' || data.unit === 'celsius') state.unit = data.unit;
  } catch (e) {
    // ignore
  }
}

/* ============================================================================
   28. UNIT TOGGLE
   ============================================================================ */

function setUnit(unit) {
  if (unit !== 'celsius' && unit !== 'fahrenheit') return;
  state.unit = unit;
  persistState();

  const btns = document.querySelectorAll('.unit-toggle__btn');
  btns.forEach(function (b) {
    const u = b.getAttribute('data-unit');
    const active = (u === 'c' && unit === 'celsius') || (u === 'f' && unit === 'fahrenheit');
    b.classList.toggle('is-active', active);
    b.setAttribute('aria-pressed', String(active));
  });

  if (state.weather) {
    renderCurrent(state.weather);
    renderDaily(state.weather);
    renderCharts(state.weather);
  }
}

/* ============================================================================
   29. SYSTEM HEALTH
   ============================================================================ */

function setStatus(id, text, cls) {
  const el = $(id);
  if (!el) return;
  el.textContent = text;
  el.classList.remove('is-warning', 'is-danger', 'is-idle');
  if (cls) el.classList.add(cls);
}

function updateHealth(weatherOK, aqOK) {
  setStatus('statusApi', weatherOK ? 'ONLINE' : 'OFFLINE', weatherOK ? '' : 'is-danger');
  setStatus('statusCache', weatherOK ? 'Fresh' : 'Stale', weatherOK ? '' : 'is-warning');
  setStatus('statusRefresh', 'Every 10 min', '');
  if (aqOK) {
    // AQ status is only shown via the AQ badge
  }
  const foot = $('statusSync');
  if (foot) {
    foot.textContent = new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit', minute: '2-digit', hour12: false
    });
  }
}

/* ============================================================================
   30. REPORT EXPORT
   ============================================================================ */

function buildReport() {
  const w = state.weather;
  if (!w || !w.current) return 'No weather data available.';
  const c = w.current;
  const daily = w.daily || {};
  const info = getWeatherInfo(c.weather_code);
  const risks = state.risk || computeRiskScores(w);

  const lines = [
    '═══════════════════════════════════════════════════',
    '  NASHIK WEATHER INTELLIGENCE',
    '  AI-Ready Real-Time Weather Command Center',
    '═══════════════════════════════════════════════════',
    '',
    'Location      : ' + state.locationName + (state.stateName ? ', ' + state.stateName : '') + (state.country ? ', ' + state.country : ''),
    'Coordinates   : ' + state.latitude.toFixed(4) + '° N, ' + state.longitude.toFixed(4) + '° E',
    'Generated     : ' + new Date().toLocaleString('en-IN'),
    '',
    '───────────────────────────────────────────────────',
    '  CURRENT CONDITIONS',
    '───────────────────────────────────────────────────',
    'Temperature   : ' + formatTemperature(c.temperature_2m),
    'Feels Like    : ' + formatTemperature(c.apparent_temperature),
    'Condition     : ' + info.condition,
    'Humidity      : ' + (safeNumber(c.relative_humidity_2m, '—')) + '%',
    'Wind          : ' + formatWind(c.wind_speed_10m) + ' ' + degToCompass(c.wind_direction_10m),
    'Wind Gust     : ' + formatWind(c.wind_gusts_10m),
    'Pressure      : ' + (safeNumber(c.pressure_msl, '—')) + ' hPa',
    'Cloud Cover   : ' + (safeNumber(c.cloud_cover, '—')) + '%',
    'Visibility    : ' + formatVisibility((safeNumber(c.visibility, null) || 0) / 1000),
    'UV Index      : ' + (getCurrentUV(w) != null ? getCurrentUV(w).toFixed(1) : '—'),
    'Precipitation : ' + safeNumber(c.precipitation, 0).toFixed(1) + ' mm',
    '',
    '───────────────────────────────────────────────────',
    '  FORECAST SUMMARY (TODAY)',
    '───────────────────────────────────────────────────',
    'Max / Min     : ' + formatTemperature(daily.temperature_2m_max ? daily.temperature_2m_max[0] : null) +
      ' / ' + formatTemperature(daily.temperature_2m_min ? daily.temperature_2m_min[0] : null),
    'Rain Chance   : ' + (daily.precipitation_probability_max ? daily.precipitation_probability_max[0] : '—') + '%',
    'Rain Sum      : ' + (daily.precipitation_sum ? daily.precipitation_sum[0] : '—') + ' mm',
    '',
    '───────────────────────────────────────────────────',
    '  AIR QUALITY',
    '───────────────────────────────────────────────────',
    'AQI (US)      : ' + (state.airQuality && state.airQuality.current ? safeNumber(state.airQuality.current.us_aqi, '—') : 'Unavailable'),
    'PM2.5         : ' + (state.airQuality && state.airQuality.current ? safeNumber(state.airQuality.current.pm2_5, '—') + ' µg/m³' : '—'),
    'PM10          : ' + (state.airQuality && state.airQuality.current ? safeNumber(state.airQuality.current.pm10, '—') + ' µg/m³' : '—'),
    'Disclosure    : Modelled air-quality estimate — not a ground-station measurement.',
    '',
    '───────────────────────────────────────────────────',
    '  RISK INTELLIGENCE',
    '───────────────────────────────────────────────────',
    'Overall Risk  : ' + riskLevelFromScore(risks.overall).label + ' (' + risks.overall + '/100)',
    'Heat Risk     : ' + riskLevelFromScore(risks.heat).label + ' (' + risks.heat + ')',
    'Rain Risk     : ' + riskLevelFromScore(risks.rain).label + ' (' + risks.rain + ')',
    'Wind Risk     : ' + riskLevelFromScore(risks.wind).label + ' (' + risks.wind + ')',
    'Visibility    : ' + riskLevelFromScore(risks.visibility).label + ' (' + risks.visibility + ')',
    'Comfort Score : ' + risks.comfort + '/100',
    '',
    '───────────────────────────────────────────────────',
    '  DECISION SUPPORT SCORES',
    '───────────────────────────────────────────────────',
    'EV Mode       : Weather suitability analysed (see dashboard)',
    'Solar Mode    : Weather suitability analysed (see dashboard)',
    'Agriculture   : Advisory generated (see dashboard)',
    'Outdoor Mode  : Comfort scoring available on dashboard',
    'Model         : Open-Meteo Forecast API',
    'Agreement     : Forecast Consistency indicator available on dashboard',
    '',
    '───────────────────────────────────────────────────',
    '  DISCLOSURE',
    '───────────────────────────────────────────────────',
    'This report is generated from model-based forecast data.',
    'It should not be interpreted as guaranteed accuracy.',
    'For official warnings, refer to India Meteorological Department (IMD).',
    '',
    '═══════════════════════════════════════════════════',
    '  Nashik Weather Intelligence — Decision Support',
    '═══════════════════════════════════════════════════'
  ];
  return lines.join('\n');
}

function downloadReport() {
  const text = buildReport();
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const ts = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
  a.href = url;
  a.download = 'Nashik-Weather-Report-' + ts + '.txt';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(function () { URL.revokeObjectURL(url); }, 500);
  showToast('Report downloaded.', 'success');
}

/* ============================================================================
   31. MAIN DATA LOADING
   ============================================================================ */

async function loadWeather(lat, lon, revision) {
  const data = await fetchWeather(lat, lon);
  if (revision === (state.locationRevision || 0)) state.weather = data;
  return data;
}

async function loadAirQuality(lat, lon, revision) {
  try {
    const data = await fetchAirQuality(lat, lon);
    if (revision === (state.locationRevision || 0)) renderAirQuality(data);
    return data;
  } catch (e) {
    console.warn('[NWI] Air quality fetch failed:', e.message);
    if (revision === (state.locationRevision || 0)) renderAirQuality(null);
    return null;
  }
}

async function loadAll() {
  const revision = state.locationRevision || 0;
  if (state.refreshing) {
    if (state.activeRefreshRevision !== revision) state.refreshQueued = true;
    return;
  }
  state.refreshing = true;
  state.activeRefreshRevision = revision;
  const lat = state.latitude;
  const lon = state.longitude;
  const refreshIcon = $('refreshIcon');
  if (refreshIcon) refreshIcon.parentNode.classList.add('is-spinning');
  try {
    const results = await Promise.allSettled([
      loadWeather(lat, lon, revision),
      loadAirQuality(lat, lon, revision)
    ]);
    if (revision !== (state.locationRevision || 0)) return;
    const weatherOK = results[0].status === 'fulfilled';
    const airOK = results[1].status === 'fulfilled' && results[1].value;
    if (weatherOK && state.weather) {
      try {
        renderCurrent(state.weather);
      } catch (e) {
        console.error('[NWI] Render error:', e);
      }
    } else {
      console.error('[NWI] Weather load failed:', results[0].reason);
      showToast('Failed to load weather data. Please refresh.', 'error');
      const errPanel = $('errorPanel');
      if (errPanel) {
        errPanel.hidden = false;
        const errText = $('errorText');
        if (errText) errText.textContent = 'Unable to reach the weather service. Please check your internet connection and try again.';
      }
    }
    updateHealth(weatherOK, airOK);
    updateMap();
  } finally {
    state.refreshing = false;
    if (refreshIcon) refreshIcon.parentNode.classList.remove('is-spinning');
    if (state.refreshQueued || revision !== (state.locationRevision || 0)) {
      state.refreshQueued = false;
      await loadAll();
    }
  }
}

/* ============================================================================
   32. CLOCK
   ============================================================================ */

function startClock() {
  function update() {
    const now = new Date();
    const time = now.toLocaleTimeString('en-IN', {
      hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
      timeZone: state.weather && state.weather.timezone ? state.weather.timezone : CONFIG.TZ
    });
    const date = now.toLocaleDateString('en-IN', {
      weekday: 'short', day: '2-digit', month: 'short', year: 'numeric',
      timeZone: state.weather && state.weather.timezone ? state.weather.timezone : CONFIG.TZ
    });
    setText($('clockTime'), time);
    setText($('clockDate'), date);
  }
  update();
  setInterval(update, 1000);
}

/* ============================================================================
   33. AUTO REFRESH
   ============================================================================ */

function startAutoRefresh() {
  if (state.refreshTimer) clearInterval(state.refreshTimer);
  state.refreshTimer = setInterval(function () {
    loadAll();
  }, CONFIG.REFRESH_MS);
}

/* ============================================================================
   34. THEME TOGGLE
   ============================================================================ */

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const icon = $('themeIcon');
  if (icon) {
    icon.className = theme === 'light' ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
  }
  try { localStorage.setItem('nwi_theme', theme); } catch (e) { /* ignore */ }
}

function initTheme() {
  let saved = 'dark';
  try { saved = localStorage.getItem('nwi_theme') || 'dark'; } catch (e) { /* ignore */ }
  applyTheme(saved);
}

/* ============================================================================
   35. EVENT LISTENERS
   ============================================================================ */

function bindEvents() {
  // Sidebar toggle
  const sidebarToggle = $('sidebarToggle');
  if (sidebarToggle) {
    sidebarToggle.addEventListener('click', function () {
      const shell = $('appShell');
      const expanded = sidebarToggle.getAttribute('aria-expanded') === 'true';
      sidebarToggle.setAttribute('aria-expanded', String(!expanded));
      if (shell) shell.classList.toggle('is-sidebar-collapsed');
    });
  }

  // Search
  const searchForm = $('searchForm');
  if (searchForm) {
    searchForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const input = $('searchInput');
      if (input) performSearch(input.value);
    });
  }
  const searchInput = $('searchInput');
  if (searchInput) {
    searchInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        performSearch(searchInput.value);
      }
    });
    searchInput.addEventListener('input', debounce(function () {
      const v = searchInput.value.trim();
      const results = $('searchResults');
      if (v.length < 2) {
        if (results) { results.hidden = true; results.innerHTML = ''; }
        return;
      }
      performSearch(v);
    }, 500));
  }
  // Click outside search
  document.addEventListener('click', function (e) {
    const results = $('searchResults');
    if (!results) return;
    const search = document.querySelector('.search');
    if (search && !search.contains(e.target)) {
      results.hidden = true;
    }
  });

  // Unit toggle
  const unitToggle = $('unitToggle');
  if (unitToggle) {
    unitToggle.addEventListener('click', function (e) {
      const btn = e.target.closest('.unit-toggle__btn');
      if (!btn) return;
      const u = btn.getAttribute('data-unit');
      if (u === 'c') setUnit('celsius');
      else if (u === 'f') setUnit('fahrenheit');
    });
  }

  // Theme toggle
  const themeToggle = $('themeToggle');
  if (themeToggle) {
    themeToggle.addEventListener('click', function () {
      const cur = document.documentElement.getAttribute('data-theme');
      applyTheme(cur === 'light' ? 'dark' : 'light');
    });
  }

  // Refresh
  const refreshBtn = $('refreshBtn');
  if (refreshBtn) {
    refreshBtn.addEventListener('click', async function () {
      if (state.refreshing) return;
      showToast('Refreshing weather data…', 'info');
      await loadAll();
      showToast('Weather data updated.', 'success');
    });
  }

  // Alert banner close
  const alertBannerClose = $('alertBannerClose');
  if (alertBannerClose) {
    alertBannerClose.addEventListener('click', function () {
      const banner = $('alertBanner');
      if (banner) banner.hidden = true;
    });
  }

  // Hourly strip scroll
  const hourLeft = $('hourlyScrollLeft');
  const hourRight = $('hourlyScrollRight');
  if (hourLeft) hourLeft.addEventListener('click', function () {
    const strip = $('hourlyStrip');
    if (strip) strip.scrollBy({ left: -300, behavior: 'smooth' });
  });
  if (hourRight) hourRight.addEventListener('click', function () {
    const strip = $('hourlyStrip');
    if (strip) strip.scrollBy({ left: 300, behavior: 'smooth' });
  });

  // Hourly metric toggle
  const hourlyMetricToggle = $('hourlyMetricToggle');
  if (hourlyMetricToggle) {
    hourlyMetricToggle.addEventListener('click', function (e) {
      const btn = e.target.closest('.segmented__btn');
      if (!btn) return;
      const metric = btn.getAttribute('data-metric');
      if (!metric) return;
      hourlyMetricToggle.querySelectorAll('.segmented__btn').forEach(function (b) {
        b.classList.toggle('is-active', b === btn);
      });
      state.hourlyMetric = metric;
      if (state.weather) renderHourlyChart(state.weather);
    });
  }

  // Map layer toggle
  const mapLayerToggle = $('mapLayerToggle');
  if (mapLayerToggle) {
    mapLayerToggle.addEventListener('click', function (e) {
      const btn = e.target.closest('.segmented__btn');
      if (!btn) return;
      const layer = btn.getAttribute('data-layer');
      if (!layer) return;
      mapLayerToggle.querySelectorAll('.segmented__btn').forEach(function (b) {
        b.classList.toggle('is-active', b === btn);
      });
      state.mapLayer = layer;
      showToast('Map layer: ' + layer, 'info');
    });
  }

  // Map recenter
  const mapRecenter = $('mapRecenter');
  if (mapRecenter) {
    mapRecenter.addEventListener('click', function () {
      if (state.map) state.map.setView([state.latitude, state.longitude], 10);
    });
  }

  // Details button
  const detailsBtn = $('detailsBtn');
  if (detailsBtn) {
    detailsBtn.addEventListener('click', function () {
      const modal = $('detailsModal');
      if (modal) modal.hidden = false;
    });
  }

  // Modal close
  document.querySelectorAll('[data-close-modal]').forEach(function (el) {
    el.addEventListener('click', function () {
      const modal = $('detailsModal');
      if (modal) modal.hidden = true;
    });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      const modal = $('detailsModal');
      if (modal && !modal.hidden) modal.hidden = true;
    }
  });

  // Share button
  const shareBtn = $('shareBtn');
  if (shareBtn) {
    shareBtn.addEventListener('click', async function () {
      const text = buildVoiceBriefing();
      if (navigator.share) {
        try {
          await navigator.share({ title: 'Nashik Weather Intelligence', text: text });
          return;
        } catch (e) { /* user cancelled or failed */ }
      }
      try {
        await navigator.clipboard.writeText(text);
        showToast('Report copied to clipboard.', 'success');
      } catch (e) {
        showToast('Sharing not supported on this browser.', 'warning');
      }
    });
  }

  // Modal export button
  const modalExportBtn = $('modalExportBtn');
  if (modalExportBtn) {
    modalExportBtn.addEventListener('click', downloadReport);
  }

  // Voice controls (only if present)
  const speakBtn = $('speakBtn');
  if (speakBtn) speakBtn.addEventListener('click', speakBriefing);
  const stopSpeakBtn = $('stopSpeakBtn');
  if (stopSpeakBtn) stopSpeakBtn.addEventListener('click', stopSpeaking);
  const voiceLanguage = $('voiceLanguage');
  if (voiceLanguage) {
    voiceLanguage.addEventListener('change', function () {
      if (state.speaking) {
        stopSpeaking();
        setTimeout(speakBriefing, 200);
      }
    });
  }

  // Use My Location (if button exists)
  const useLocationBtn = $('useLocationBtn') || $('geoBtn');
  if (useLocationBtn) {
    useLocationBtn.addEventListener('click', useMyLocation);
  }

  // Window resize — invalidate map
  window.addEventListener('resize', debounce(function () {
    if (state.map) state.map.invalidateSize();
  }, 300));
}

/* ============================================================================
   36. INITIALIZATION
   ============================================================================ */

async function init() {
  setSplashProgress(10, 'Initialising interface');
  initTheme();
  restoreState();
  startClock();

  setSplashProgress(30, 'Restoring saved location');
  setUnit(state.unit);

  setSplashProgress(50, 'Binding controls');
  bindEvents();

  setSplashProgress(65, 'Loading atmospheric data');
  try {
    await loadAll();
  } catch (e) {
    console.error('[NWI] Init load error:', e);
  }

  setSplashProgress(85, 'Initialising map');
  initMap();

  setSplashProgress(95, 'Starting auto-refresh');
  startAutoRefresh();

  setSplashProgress(100, 'Ready');
  setTimeout(function () {
    hideSplash();
  }, 500);
}

// Global handlers for tests / accessibility
window.NWI = {
  reload: loadAll,
  search: performSearch,
  setUnit: setUnit,
  useMyLocation: useMyLocation,
  exportReport: downloadReport,
  speak: speakBriefing,
  stop: stopSpeaking
};

document.addEventListener('DOMContentLoaded', function () {
  init().catch(function (e) {
    console.error('[NWI] Fatal init error:', e);
    hideSplash();
    showToast('Failed to initialise dashboard. Some features may be unavailable.', 'error');
  });
});

/* ============================================================================
   END OF SCRIPT
   ============================================================================ */