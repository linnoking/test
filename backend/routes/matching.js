/**
 * AgriChain — Matching & Pre-Order Engine Routes
 */

const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { authenticate, authorize } = require('../middleware/auth');

// Haversine distance (km)
function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat/2)**2 + Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dLon/2)**2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}

// Scoring formula: Score = w1*proximity + w2*volume + w3*price
function computeScore(demand, harvest) {
  const maxDist = 500; // km
  const dist = haversine(harvest.latitude, harvest.longitude, demand.delivery_lat, demand.delivery_lng);
  const proximityScore = Math.max(0, 1 - dist / maxDist);

  const volumeRatio = Math.min(harvest.estimated_volume_ton / demand.volume_ton, 1);
  const volumeScore = harvest.estimated_volume_ton >= demand.volume_ton ? 1.0 : volumeRatio;

  // Get current price for commodity
  const priceScore = demand.price_offer_per_kg > 0 ? Math.min(1, demand.price_offer_per_kg / (demand.price_offer_per_kg * 1.15)) : 0.5;

  const W1 = 0.40, W2 = 0.35, W3 = 0.25;
  const score = W1 * proximityScore + W2 * volumeScore + W3 * priceScore;

  return { score: Math.round(score * 100) / 100, proximityScore, volumeScore, priceScore, distance_km: Math.round(dist) };
}

module.exports = (db) => {
  // GET /api/matching/demands
  router.get('/demands', authenticate, (req, res) => {
    const { status, commodity } = req.query;
    let query = `
      SELECT d.*, u.full_name as buyer_name, u.phone as buyer_phone
      FROM demands d JOIN users u ON d.buyer_id = u.id WHERE 1=1
    `;
    const params = [];

    if (req.user.role === 'pembeli') {
      query += ' AND d.buyer_id = ?'; params.push(req.user.id);
    }
    if (status) { query += ' AND d.status = ?'; params.push(status); }
    if (commodity) { query += ' AND d.commodity = ?'; params.push(commodity); }
    query += ' ORDER BY d.created_at DESC';
    
    res.json(db.prepare(query).all(...params));
  });

  // POST /api/matching/demands
  router.post('/demands', authenticate, authorize('pembeli', 'admin'), (req, res) => {
    const { commodity, volume_ton, price_offer_per_kg, delivery_location, delivery_lat, delivery_lng, target_date, notes } = req.body;
    if (!commodity || !volume_ton || !price_offer_per_kg || !delivery_lat || !delivery_lng || !target_date) {
      return res.status(400).json({ error: 'Semua field utama wajib diisi.' });
    }
    const id = uuidv4();
    db.prepare(`
      INSERT INTO demands (id, buyer_id, commodity, volume_ton, price_offer_per_kg, delivery_location, delivery_lat, delivery_lng, target_date, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, req.user.id, commodity, volume_ton, price_offer_per_kg, delivery_location||null, delivery_lat, delivery_lng, target_date, notes||null);

    // Run auto-matching
    const demand = db.prepare('SELECT * FROM demands WHERE id = ?').get(id);
    const matches = runMatching(db, demand);

    res.status(201).json({ demand, auto_matches: matches });
  });

  // GET /api/matching/run/:demand_id — Run matching for a demand
  router.get('/run/:demand_id', authenticate, (req, res) => {
    const demand = db.prepare('SELECT * FROM demands WHERE id = ?').get(req.params.demand_id);
    if (!demand) return res.status(404).json({ error: 'Demand tidak ditemukan.' });

    const matches = runMatching(db, demand);
    res.json({ demand, matches });
  });

  function runMatching(db, demand) {
    const candidates = db.prepare(`
      SELECT h.*, f.province, f.district, u.full_name as farmer_name, u.phone as farmer_phone
      FROM harvests h
      JOIN farms f ON h.farm_id = f.id
      JOIN users u ON h.farmer_id = u.id
      WHERE h.commodity = ?
        AND h.status IN ('GROWING', 'READY')
        AND h.latitude IS NOT NULL AND h.longitude IS NOT NULL
      ORDER BY h.estimated_harvest_date ASC
    `).all(demand.commodity);

    const scored = candidates.map(h => {
      const scores = computeScore(demand, h);
      return { ...h, ...scores };
    }).filter(h => h.score > 0.2).sort((a, b) => b.score - a.score).slice(0, 5);

    return scored;
  }

  // GET /api/matching/matches
  router.get('/matches', authenticate, (req, res) => {
    const { status } = req.query;
    let query = `
      SELECT m.*, d.commodity, d.volume_ton, d.price_offer_per_kg, d.delivery_location,
             ub.full_name as buyer_name, uf.full_name as farmer_name,
             h.estimated_harvest_date, h.estimated_volume_ton
      FROM matches m
      JOIN demands d ON m.demand_id = d.id
      JOIN users ub ON m.buyer_id = ub.id
      JOIN users uf ON m.farmer_id = uf.id
      JOIN harvests h ON m.harvest_id = h.id
      WHERE 1=1
    `;
    const params = [];

    if (req.user.role === 'petani') { query += ' AND m.farmer_id = ?'; params.push(req.user.id); }
    if (req.user.role === 'pembeli') { query += ' AND m.buyer_id = ?'; params.push(req.user.id); }
    if (status) { query += ' AND m.status = ?'; params.push(status); }
    query += ' ORDER BY m.created_at DESC';

    res.json(db.prepare(query).all(...params));
  });

  // POST /api/matching/confirm/:match_id
  router.post('/confirm/:match_id', authenticate, (req, res) => {
    const match = db.prepare('SELECT * FROM matches WHERE id = ?').get(req.params.match_id);
    if (!match) return res.status(404).json({ error: 'Match tidak ditemukan.' });

    let update = {};
    if (req.user.role === 'petani' && match.farmer_id === req.user.id) {
      update = { farmer_confirmed: 1 };
    } else if (req.user.role === 'pembeli' && match.buyer_id === req.user.id) {
      update = { buyer_confirmed: 1 };
    } else {
      return res.status(403).json({ error: 'Akses ditolak.' });
    }

    // Check if both confirmed
    const farmerConfirmed = update.farmer_confirmed || match.farmer_confirmed;
    const buyerConfirmed = update.buyer_confirmed || match.buyer_confirmed;
    const newStatus = (farmerConfirmed && buyerConfirmed) ? 'ACCEPTED' : 'PENDING';

    db.prepare(`
      UPDATE matches SET farmer_confirmed = ?, buyer_confirmed = ?, status = ?, updated_at = datetime('now') WHERE id = ?
    `).run(farmerConfirmed, buyerConfirmed, newStatus, match.id);

    if (newStatus === 'ACCEPTED') {
      // Update demand status
      db.prepare("UPDATE demands SET status = 'CONFIRMED', updated_at = datetime('now') WHERE id = ?").run(match.demand_id);
      
      // Notify both parties
      const uuidv4 = require('uuid').v4;
      db.prepare("INSERT INTO notifications (id, user_id, type, title, message) VALUES (?, ?, 'CONFIRMED', 'Pre-Order Dikonfirmasi!', ?)").run(
        uuidv4(), match.farmer_id, 'Transaksi Anda telah dikonfirmasi oleh kedua pihak. Siapkan panen untuk pengiriman!'
      );
      db.prepare("INSERT INTO notifications (id, user_id, type, title, message) VALUES (?, ?, 'CONFIRMED', 'Pre-Order Dikonfirmasi!', ?)").run(
        uuidv4(), match.buyer_id, 'Supplier telah mengonfirmasi order Anda. Pantau status pengiriman di dashboard.'
      );
    }

    res.json(db.prepare('SELECT * FROM matches WHERE id = ?').get(match.id));
  });

  // POST /api/matching/create-match — Admin creates manual match
  router.post('/create-match', authenticate, authorize('admin'), (req, res) => {
    const { demand_id, harvest_id } = req.body;
    const demand = db.prepare('SELECT * FROM demands WHERE id = ?').get(demand_id);
    const harvest = db.prepare('SELECT * FROM harvests WHERE id = ?').get(harvest_id);
    if (!demand || !harvest) return res.status(404).json({ error: 'Demand atau harvest tidak ditemukan.' });

    const { score, proximityScore, volumeScore, priceScore } = computeScore(demand, harvest);
    const id = uuidv4();
    db.prepare(`
      INSERT INTO matches (id, demand_id, harvest_id, farmer_id, buyer_id, score, proximity_score, volume_score, price_score)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, demand_id, harvest_id, harvest.farmer_id, demand.buyer_id, score, proximityScore, volumeScore, priceScore);

    res.status(201).json(db.prepare('SELECT * FROM matches WHERE id = ?').get(id));
  });

  return router;
};
