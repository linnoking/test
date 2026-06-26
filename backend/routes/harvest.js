/**
 * AgriChain — Harvest & Price Forecast Routes
 */

const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { authenticate, authorize } = require('../middleware/auth');

module.exports = (db) => {
  // GET /api/harvest — all active harvests (heatmap data)
  router.get('/', authenticate, (req, res) => {
    const { status, commodity, province } = req.query;
    let query = `
      SELECT h.*, u.full_name as farmer_name, f.name as farm_name, f.area_ha
      FROM harvests h
      JOIN users u ON h.farmer_id = u.id
      JOIN farms f ON h.farm_id = f.id
      WHERE 1=1
    `;
    const params = [];
    
    if (req.user.role === 'petani') {
      query += ' AND h.farmer_id = ?'; params.push(req.user.id);
    }
    if (status) { query += ' AND h.status = ?'; params.push(status); }
    if (commodity) { query += ' AND h.commodity = ?'; params.push(commodity); }
    if (province) { query += ' AND f.province = ?'; params.push(province); }
    
    query += ' ORDER BY h.created_at DESC';
    const harvests = db.prepare(query).all(...params);
    res.json(harvests);
  });

  // POST /api/harvest
  router.post('/', authenticate, authorize('petani', 'admin'), (req, res) => {
    const { farm_id, commodity, plant_date, estimated_volume_ton, notes } = req.body;
    if (!farm_id || !commodity || !plant_date) {
      return res.status(400).json({ error: 'farm_id, commodity, plant_date wajib diisi.' });
    }

    const farm = db.prepare('SELECT * FROM farms WHERE id = ?').get(farm_id);
    if (!farm) return res.status(404).json({ error: 'Lahan tidak ditemukan.' });
    if (req.user.role === 'petani' && farm.farmer_id !== req.user.id) {
      return res.status(403).json({ error: 'Anda tidak memiliki akses ke lahan ini.' });
    }

    // Estimate harvest date based on commodity
    const harvestDays = {
      'Padi': 105, 'Jagung': 90, 'Cabai Merah': 90, 'Apel': 180,
      'Bawang Merah': 70, 'Tomat': 70, 'Kentang': 100, 'default': 90
    };
    const days = harvestDays[commodity] || harvestDays['default'];
    const plantDate = new Date(plant_date);
    const harvestDate = new Date(plantDate.getTime() + days * 86400000).toISOString().split('T')[0];
    
    // Estimate volume based on area and commodity yield
    const yieldPerHa = { 'Padi': 5.5, 'Jagung': 4.5, 'Cabai Merah': 8, 'Apel': 15, 'Bawang Merah': 8, 'Tomat': 20, 'Kentang': 20 };
    const estVolume = estimated_volume_ton || (farm.area_ha * (yieldPerHa[commodity] || 5));

    const id = uuidv4();
    db.prepare(`
      INSERT INTO harvests (id, farm_id, farmer_id, commodity, plant_date, estimated_harvest_date, estimated_volume_ton, status, notes, latitude, longitude)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'GROWING', ?, ?, ?)
    `).run(id, farm_id, farm.farmer_id, commodity, plant_date, harvestDate, estVolume, notes||null, farm.latitude, farm.longitude);

    res.status(201).json(db.prepare('SELECT * FROM harvests WHERE id = ?').get(id));
  });

  // PUT /api/harvest/:id — update status, actual volume, etc.
  router.put('/:id', authenticate, authorize('petani', 'admin'), (req, res) => {
    const harvest = db.prepare('SELECT * FROM harvests WHERE id = ?').get(req.params.id);
    if (!harvest) return res.status(404).json({ error: 'Data panen tidak ditemukan.' });
    if (req.user.role === 'petani' && harvest.farmer_id !== req.user.id) {
      return res.status(403).json({ error: 'Akses ditolak.' });
    }

    const { status, actual_volume_ton, actual_harvest_date, quality_grade, notes } = req.body;
    db.prepare(`
      UPDATE harvests SET 
        status = COALESCE(?, status),
        actual_volume_ton = COALESCE(?, actual_volume_ton),
        actual_harvest_date = COALESCE(?, actual_harvest_date),
        quality_grade = COALESCE(?, quality_grade),
        notes = COALESCE(?, notes),
        updated_at = datetime('now')
      WHERE id = ?
    `).run(status||null, actual_volume_ton||null, actual_harvest_date||null, quality_grade||null, notes||null, req.params.id);

    res.json(db.prepare('SELECT * FROM harvests WHERE id = ?').get(req.params.id));
  });

  // GET /api/harvest/forecast/price — Price prediction with exponential smoothing
  router.get('/forecast/price', authenticate, (req, res) => {
    const { commodity, weeks = 4 } = req.query;
    if (!commodity) return res.status(400).json({ error: 'Parameter commodity diperlukan.' });

    const history = db.prepare(`
      SELECT price_per_kg, recorded_date FROM price_history
      WHERE commodity = ?
      ORDER BY recorded_date DESC
      LIMIT 56
    `).all(commodity);

    if (history.length === 0) {
      return res.status(404).json({ error: `Data harga untuk ${commodity} tidak ditemukan.` });
    }

    const prices = history.reverse().map(h => h.price_per_kg);
    const dates = history.map(h => h.recorded_date);

    // Exponential smoothing (α=0.3)
    const alpha = 0.3;
    let smoothed = prices[0];
    const smoothedSeries = [smoothed];
    for (let i = 1; i < prices.length; i++) {
      smoothed = alpha * prices[i] + (1 - alpha) * smoothed;
      smoothedSeries.push(Math.round(smoothed));
    }

    // Forecast next N weeks
    const forecast = [];
    let lastSmoothed = smoothed;
    // Compute trend from last 7 days
    const recentPrices = prices.slice(-7);
    const trend = (recentPrices[recentPrices.length-1] - recentPrices[0]) / 7;

    for (let w = 1; w <= parseInt(weeks); w++) {
      const forecastDate = new Date();
      forecastDate.setDate(forecastDate.getDate() + w * 7);
      const forecastPrice = Math.round(lastSmoothed + trend * w * 7);
      forecast.push({
        date: forecastDate.toISOString().split('T')[0],
        week: w,
        predicted_price: Math.max(forecastPrice, 100),
        confidence: Math.max(0.9 - w * 0.08, 0.5)
      });
    }

    const currentPrice = prices[prices.length - 1];
    const avgPrice = Math.round(prices.reduce((a,b) => a+b, 0) / prices.length);
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);

    res.json({
      commodity,
      history: { dates, prices, smoothed: smoothedSeries },
      forecast,
      stats: { current: currentPrice, average: avgPrice, min: minPrice, max: maxPrice },
      trend_direction: trend > 50 ? 'naik' : trend < -50 ? 'turun' : 'stabil'
    });
  });

  // GET /api/harvest/heatmap — Aggregated harvest data for map
  router.get('/heatmap/data', authenticate, (req, res) => {
    const points = db.prepare(`
      SELECT 
        h.latitude, h.longitude, h.commodity, h.estimated_volume_ton,
        h.status, h.estimated_harvest_date, f.area_ha, f.province, f.district,
        u.full_name as farmer_name
      FROM harvests h
      JOIN farms f ON h.farm_id = f.id
      JOIN users u ON h.farmer_id = u.id
      WHERE h.latitude IS NOT NULL AND h.longitude IS NOT NULL
        AND h.status IN ('GROWING', 'READY')
    `).all();
    res.json(points);
  });

  // GET /api/harvest/stats — Aggregate stats for dashboard
  router.get('/stats/aggregate', authenticate, (req, res) => {
    let whereClause = '';
    let params = [];
    if (req.user.role === 'petani') {
      whereClause = 'WHERE h.farmer_id = ?';
      params = [req.user.id];
    }

    const stats = db.prepare(`
      SELECT 
        COUNT(*) as total_harvests,
        SUM(CASE WHEN h.status = 'GROWING' THEN 1 ELSE 0 END) as growing,
        SUM(CASE WHEN h.status = 'READY' THEN 1 ELSE 0 END) as ready,
        SUM(CASE WHEN h.status = 'HARVESTED' THEN 1 ELSE 0 END) as harvested,
        SUM(CASE WHEN h.status = 'FAILED' THEN 1 ELSE 0 END) as failed,
        ROUND(SUM(h.estimated_volume_ton), 1) as total_estimated_ton,
        ROUND(SUM(h.actual_volume_ton), 1) as total_actual_ton,
        COUNT(DISTINCT h.commodity) as commodity_types
      FROM harvests h ${whereClause}
    `).get(...params);

    const byProvince = db.prepare(`
      SELECT f.province, COUNT(*) as count, SUM(h.estimated_volume_ton) as total_ton
      FROM harvests h JOIN farms f ON h.farm_id = f.id
      ${whereClause}
      GROUP BY f.province ORDER BY total_ton DESC
    `).all(...params);

    res.json({ ...stats, by_province: byProvince });
  });

  return router;
};
