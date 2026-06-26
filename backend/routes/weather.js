/**
 * AgriChain — Weather Integration Routes (BMKG)
 */

const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const fetch = require('node-fetch');
const { authenticate } = require('../middleware/auth');

const CACHE_TTL_HOURS = 6;
const BMKG_BASE = process.env.BMKG_BASE_URL || 'https://api.bmkg.go.id/publik/prakiraan-cuaca';

// BMKG province codes mapping
const PROVINCE_CODES = {
  'Jawa Barat': '32',
  'Jawa Tengah': '33',
  'Jawa Timur': '35',
  'DKI Jakarta': '31',
  'DI Yogyakarta': '34',
  'Banten': '36',
  'Bali': '51',
  'Sumatera Utara': '12',
  'Sumatera Selatan': '16',
  'Kalimantan Timur': '64',
  'Sulawesi Selatan': '73',
};

// Mock weather data (fallback when BMKG API unavailable)
function getMockWeather(province, district) {
  const conditions = ['Cerah', 'Berawan', 'Hujan Ringan', 'Hujan Lebat', 'Cerah Berawan'];
  const warnings = {
    'Hujan Lebat': { type: 'PUSO_RISK', message: 'Risiko genangan tinggi — pertimbangkan percepatan panen', level: 'HIGH' },
    'Hujan Ringan': { type: 'MONITOR', message: 'Pantau kelembapan lahan', level: 'MEDIUM' },
  };

  const days = [];
  for (let i = 0; i < 7; i++) {
    const date = new Date();
    date.setDate(date.getDate() + i);
    const condition = conditions[Math.floor(Math.random() * conditions.length)];
    const tempBase = province?.includes('Jawa') ? 26 : 28;
    
    days.push({
      date: date.toISOString().split('T')[0],
      condition,
      temp_min: tempBase - 3 + Math.floor(Math.random() * 3),
      temp_max: tempBase + 2 + Math.floor(Math.random() * 4),
      humidity: 70 + Math.floor(Math.random() * 25),
      rainfall_mm: condition.includes('Hujan') ? (condition.includes('Lebat') ? 30 + Math.random()*20 : 5 + Math.random()*10) : 0,
      wind_speed_kmh: 5 + Math.floor(Math.random() * 20),
      warning: warnings[condition] || null
    });
  }

  return {
    province, district,
    source: 'BMKG Mock (Demo)',
    forecast: days,
    summary: {
      avg_temp: days.reduce((a,d) => a + d.temp_max, 0) / days.length,
      total_rainfall: days.reduce((a,d) => a + d.rainfall_mm, 0),
      puso_risk: days.some(d => d.condition === 'Hujan Lebat'),
      recommendation: days.filter(d => d.rainfall_mm > 20).length >= 3
        ? '⚠️ Curah hujan tinggi 3+ hari ke depan. Segera rencanakan jadwal panen.'
        : days.filter(d => d.condition === 'Cerah').length >= 5
        ? '☀️ Cuaca ideal untuk panen. Kondisi sangat baik untuk 5 hari ke depan.'
        : '🌤️ Cuaca normal. Pantau perkembangan setiap hari.'
    }
  };
}

module.exports = (db) => {
  // GET /api/weather?province=...&district=...
  router.get('/', authenticate, async (req, res) => {
    const { province, district, lat, lng } = req.query;
    const locationKey = `${province||''}:${district||''}:${lat||''}:${lng||''}`;

    // Check cache
    const cached = db.prepare(
      'SELECT * FROM weather_cache WHERE location_key = ? AND expires_at > datetime("now")'
    ).get(locationKey);

    if (cached) {
      return res.json({ ...JSON.parse(cached.data), cached: true, cached_at: cached.cached_at });
    }

    // Try BMKG API
    let weatherData;
    try {
      const provinceCode = PROVINCE_CODES[province] || '32';
      const bmkgUrl = `${BMKG_BASE}?adm1=${provinceCode}`;
      const response = await fetch(bmkgUrl, { timeout: 5000 });
      
      if (response.ok) {
        const bmkgData = await response.json();
        // Transform BMKG response format
        weatherData = transformBMKGData(bmkgData, province, district);
      } else {
        throw new Error('BMKG API returned non-OK status');
      }
    } catch (err) {
      // Fallback to mock data
      console.log(`[Weather] BMKG API unavailable (${err.message}), using mock data`);
      weatherData = getMockWeather(province, district);
    }

    // Cache result
    const expiresAt = new Date(Date.now() + CACHE_TTL_HOURS * 3600000).toISOString();
    const existingCache = db.prepare('SELECT id FROM weather_cache WHERE location_key = ?').get(locationKey);
    
    if (existingCache) {
      db.prepare(`
        UPDATE weather_cache SET data = ?, cached_at = datetime('now'), expires_at = ? WHERE location_key = ?
      `).run(JSON.stringify(weatherData), expiresAt, locationKey);
    } else {
      db.prepare(`
        INSERT INTO weather_cache (id, location_key, province, district, latitude, longitude, data, expires_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(uuidv4(), locationKey, province||null, district||null, lat||null, lng||null, JSON.stringify(weatherData), expiresAt);
    }

    res.json({ ...weatherData, cached: false });
  });

  // GET /api/weather/harvest-impact — Weather impact on specific harvests
  router.get('/harvest-impact', authenticate, async (req, res) => {
    const harvests = db.prepare(`
      SELECT h.id, h.commodity, h.estimated_harvest_date, h.estimated_volume_ton,
             h.latitude, h.longitude, f.province, f.district
      FROM harvests h JOIN farms f ON h.farm_id = f.id
      WHERE h.status IN ('GROWING', 'READY') AND h.latitude IS NOT NULL
    `).all();

    const impacts = harvests.map(h => {
      const daysToHarvest = Math.max(0, Math.round(
        (new Date(h.estimated_harvest_date) - new Date()) / 86400000
      ));
      // Mock risk assessment
      const risk = Math.random();
      return {
        harvest_id: h.id,
        commodity: h.commodity,
        province: h.province,
        district: h.district,
        days_to_harvest: daysToHarvest,
        weather_risk: risk > 0.7 ? 'HIGH' : risk > 0.4 ? 'MEDIUM' : 'LOW',
        adjusted_harvest_date: daysToHarvest <= 7 && risk > 0.7
          ? new Date(new Date(h.estimated_harvest_date).getTime() - 2*86400000).toISOString().split('T')[0]
          : h.estimated_harvest_date,
        recommendation: risk > 0.7
          ? `⚠️ Potensi hujan lebat mendekati jadwal panen. Pertimbangkan percepatan 2-3 hari.`
          : risk > 0.4
          ? `🌤️ Cuaca cukup kondusif. Pantau prakiraan 48 jam ke depan.`
          : `✅ Cuaca sangat baik untuk periode panen yang direncanakan.`
      };
    });

    res.json(impacts);
  });

  function transformBMKGData(bmkgRaw, province, district) {
    // BMKG API response transformation (simplified)
    try {
      const forecast = (bmkgRaw.data?.[0]?.cuaca || []).flat().slice(0, 7).map(item => ({
        date: item.local_datetime?.split(' ')[0] || new Date().toISOString().split('T')[0],
        condition: item.weather_desc || 'Berawan',
        temp_min: item.t || 26,
        temp_max: (item.t || 26) + 4,
        humidity: item.hu || 80,
        rainfall_mm: item.weather >= 60 ? 15 : 0,
        wind_speed_kmh: item.ws || 10,
        warning: null
      }));
      return { province, district, source: 'BMKG Official', forecast, summary: {} };
    } catch {
      return getMockWeather(province, district);
    }
  }

  return router;
};
