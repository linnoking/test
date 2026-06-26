/**
 * AgriChain — Additional Routes: Routing, Grading, Disease, Fintech, Admin
 */

const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { authenticate, authorize } = require('../middleware/auth');

// ============================================================
// ROUTE OPTIMIZATION (K-means + Nearest Neighbor)
// ============================================================
function kMeans(points, k, maxIter = 100) {
  if (points.length <= k) return points.map((_, i) => i % k);
  
  // Initialize centroids randomly
  let centroids = points.slice(0, k).map(p => ({ lat: p.lat, lng: p.lng }));
  let assignments = new Array(points.length).fill(0);
  
  for (let iter = 0; iter < maxIter; iter++) {
    // Assign to nearest centroid
    let changed = false;
    for (let i = 0; i < points.length; i++) {
      let minDist = Infinity, nearest = 0;
      for (let c = 0; c < k; c++) {
        const d = Math.hypot(points[i].lat - centroids[c].lat, points[i].lng - centroids[c].lng);
        if (d < minDist) { minDist = d; nearest = c; }
      }
      if (assignments[i] !== nearest) { assignments[i] = nearest; changed = true; }
    }
    if (!changed) break;
    
    // Update centroids
    for (let c = 0; c < k; c++) {
      const clusterPts = points.filter((_, i) => assignments[i] === c);
      if (clusterPts.length > 0) {
        centroids[c] = {
          lat: clusterPts.reduce((s, p) => s + p.lat, 0) / clusterPts.length,
          lng: clusterPts.reduce((s, p) => s + p.lng, 0) / clusterPts.length
        };
      }
    }
  }
  return assignments;
}

function nearestNeighborTSP(points) {
  if (points.length <= 1) return points.map((_, i) => i);
  const visited = new Set([0]);
  const route = [0];
  
  while (route.length < points.length) {
    const last = route[route.length - 1];
    let minDist = Infinity, nearest = -1;
    for (let i = 0; i < points.length; i++) {
      if (visited.has(i)) continue;
      const d = Math.hypot(points[last].lat - points[i].lat, points[last].lng - points[i].lng);
      if (d < minDist) { minDist = d; nearest = i; }
    }
    if (nearest !== -1) { visited.add(nearest); route.push(nearest); }
  }
  return route;
}

function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = (lat2-lat1)*Math.PI/180, dLon = (lon2-lon1)*Math.PI/180;
  const a = Math.sin(dLat/2)**2 + Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dLon/2)**2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}

const routingRouter = (db) => {
  const router = express.Router();

  // POST /api/routing/optimize
  router.post('/optimize', authenticate, authorize('pembeli','admin','dinas'), (req, res) => {
    const { harvest_ids, k = 3, name } = req.body;
    
    let harvests;
    if (harvest_ids && harvest_ids.length > 0) {
      harvests = db.prepare(`
        SELECT h.id, h.latitude as lat, h.longitude as lng, h.commodity, h.estimated_volume_ton,
               f.village, f.district, u.full_name as farmer_name
        FROM harvests h JOIN farms f ON h.farm_id = f.id JOIN users u ON h.farmer_id = u.id
        WHERE h.id IN (${harvest_ids.map(() => '?').join(',')}) AND h.latitude IS NOT NULL
      `).all(...harvest_ids);
    } else {
      harvests = db.prepare(`
        SELECT h.id, h.latitude as lat, h.longitude as lng, h.commodity, h.estimated_volume_ton,
               f.village, f.district, u.full_name as farmer_name
        FROM harvests h JOIN farms f ON h.farm_id = f.id JOIN users u ON h.farmer_id = u.id
        WHERE h.status IN ('GROWING','READY') AND h.latitude IS NOT NULL
        LIMIT 20
      `).all();
    }

    if (harvests.length === 0) return res.status(400).json({ error: 'Tidak ada titik panen yang valid.' });

    const actualK = Math.min(k, harvests.length);
    const assignments = kMeans(harvests, actualK);
    
    // Build clusters with optimized routes
    const clusters = [];
    for (let c = 0; c < actualK; c++) {
      const clusterPts = harvests.filter((_, i) => assignments[i] === c);
      if (clusterPts.length === 0) continue;
      
      const route = nearestNeighborTSP(clusterPts);
      const orderedPts = route.map(i => clusterPts[i]);
      
      // Calculate total distance
      let totalDist = 0;
      for (let i = 1; i < orderedPts.length; i++) {
        totalDist += haversine(orderedPts[i-1].lat, orderedPts[i-1].lng, orderedPts[i].lat, orderedPts[i].lng);
      }
      
      clusters.push({
        cluster_id: c,
        color: ['#00C896','#FF8C42','#6C63FF','#FF4757','#2ED573'][c % 5],
        points: orderedPts,
        total_distance_km: Math.round(totalDist * 10) / 10,
        total_volume_ton: orderedPts.reduce((s, p) => s + (p.estimated_volume_ton || 0), 0)
      });
    }

    const totalDist = clusters.reduce((s, c) => s + c.total_distance_km, 0);
    const id = uuidv4();
    
    db.prepare(`
      INSERT INTO route_sessions (id, created_by, name, harvest_ids, clusters, total_distance_km)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(id, req.user.id, name||`Rute ${new Date().toLocaleDateString('id-ID')}`, 
       JSON.stringify(harvest_ids || []), JSON.stringify(clusters), totalDist);

    res.json({ session_id: id, clusters, total_distance_km: totalDist, point_count: harvests.length });
  });

  // GET /api/routing/sessions
  router.get('/sessions', authenticate, (req, res) => {
    const sessions = db.prepare('SELECT * FROM route_sessions ORDER BY created_at DESC LIMIT 10').all();
    res.json(sessions.map(s => ({ ...s, clusters: JSON.parse(s.clusters || '[]') })));
  });

  return router;
};

// ============================================================
// QUALITY GRADING
// ============================================================
const gradingRouter = (db) => {
  const router = express.Router();

  // POST /api/grading — Save grading result
  router.post('/', authenticate, authorize('petani','admin'), (req, res) => {
    const { harvest_id, grade, confidence, method, color_analysis, notes } = req.body;
    if (!grade) return res.status(400).json({ error: 'Grade wajib diisi.' });

    const id = uuidv4();
    db.prepare(`
      INSERT INTO quality_records (id, harvest_id, farmer_id, grade, confidence, method, color_analysis, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, harvest_id||null, req.user.id, grade, confidence||null, method||'canvas', 
       color_analysis ? JSON.stringify(color_analysis) : null, notes||null);

    // Update harvest grade
    if (harvest_id) {
      db.prepare("UPDATE harvests SET quality_grade = ?, updated_at = datetime('now') WHERE id = ?").run(grade, harvest_id);
    }

    res.status(201).json(db.prepare('SELECT * FROM quality_records WHERE id = ?').get(id));
  });

  // GET /api/grading — Get grading history
  router.get('/', authenticate, (req, res) => {
    let query = `
      SELECT qr.*, h.commodity, h.estimated_harvest_date
      FROM quality_records qr
      LEFT JOIN harvests h ON qr.harvest_id = h.id
      WHERE 1=1
    `;
    const params = [];
    if (req.user.role === 'petani') { query += ' AND qr.farmer_id = ?'; params.push(req.user.id); }
    query += ' ORDER BY qr.graded_at DESC LIMIT 50';
    res.json(db.prepare(query).all(...params));
  });

  return router;
};

// ============================================================
// DISEASE DETECTION
// ============================================================
const diseaseRouter = (db) => {
  const router = express.Router();

  router.post('/', authenticate, authorize('petani','admin'), (req, res) => {
    const { farm_id, disease_name, severity, confidence, recommendation, notes } = req.body;
    const id = uuidv4();
    db.prepare(`
      INSERT INTO disease_records (id, farmer_id, farm_id, disease_name, severity, confidence, recommendation)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(id, req.user.id, farm_id||null, disease_name||'Tidak Teridentifikasi', severity||'HEALTHY', confidence||null, recommendation||null);
    res.status(201).json(db.prepare('SELECT * FROM disease_records WHERE id = ?').get(id));
  });

  router.get('/', authenticate, (req, res) => {
    let query = 'SELECT * FROM disease_records WHERE 1=1';
    const params = [];
    if (req.user.role === 'petani') { query += ' AND farmer_id = ?'; params.push(req.user.id); }
    query += ' ORDER BY detected_at DESC LIMIT 30';
    res.json(db.prepare(query).all(...params));
  });

  return router;
};

// ============================================================
// FINTECH — Credit Assessments
// ============================================================
const fintechRouter = (db) => {
  const router = express.Router();

  router.get('/credit', authenticate, authorize('fintech','admin'), (req, res) => {
    const assessments = db.prepare(`
      SELECT ca.*, u.full_name, u.province, u.district, u.phone
      FROM credit_assessments ca JOIN users u ON ca.farmer_id = u.id
      ORDER BY ca.credit_score DESC
    `).all();
    res.json(assessments);
  });

  router.get('/credit/:farmer_id', authenticate, authorize('fintech','admin'), (req, res) => {
    const assessment = db.prepare(`
      SELECT ca.*, u.full_name, u.province, u.district
      FROM credit_assessments ca JOIN users u ON ca.farmer_id = u.id
      WHERE ca.farmer_id = ?
    `).get(req.params.farmer_id);
    if (!assessment) return res.status(404).json({ error: 'Data kredit tidak ditemukan.' });
    
    // Get harvest history
    const harvestHistory = db.prepare(`
      SELECT commodity, status, quality_grade, actual_volume_ton, actual_harvest_date
      FROM harvests WHERE farmer_id = ? ORDER BY actual_harvest_date DESC LIMIT 10
    `).all(req.params.farmer_id);

    res.json({ ...assessment, harvest_history: harvestHistory });
  });

  router.get('/farmers', authenticate, authorize('fintech','admin'), (req, res) => {
    const farmers = db.prepare(`
      SELECT u.id, u.full_name, u.province, u.district, u.phone,
             COUNT(h.id) as harvest_count,
             ROUND(SUM(h.actual_volume_ton), 1) as total_volume,
             ca.credit_score, ca.risk_level
      FROM users u
      LEFT JOIN harvests h ON u.id = h.farmer_id
      LEFT JOIN credit_assessments ca ON u.id = ca.farmer_id
      WHERE u.role = 'petani'
      GROUP BY u.id
    `).all();
    res.json(farmers);
  });

  return router;
};

// ============================================================
// ADMIN — Dashboard & Management
// ============================================================
const adminRouter = (db) => {
  const router = express.Router();

  router.get('/dashboard', authenticate, authorize('admin'), (req, res) => {
    const stats = {
      users: db.prepare('SELECT role, COUNT(*) as count FROM users GROUP BY role').all(),
      harvests: db.prepare(`
        SELECT status, COUNT(*) as count FROM harvests GROUP BY status
      `).all(),
      demands: db.prepare('SELECT status, COUNT(*) as count FROM demands GROUP BY status').all(),
      total_volume: db.prepare('SELECT ROUND(SUM(estimated_volume_ton), 1) as total FROM harvests WHERE status IN ("GROWING","READY")').get(),
      active_matches: db.prepare('SELECT COUNT(*) as count FROM matches WHERE status IN ("PENDING","ACCEPTED")').get(),
      traceability_batches: db.prepare('SELECT COUNT(DISTINCT batch_id) as count FROM traceability_blocks').get(),
    };
    res.json(stats);
  });

  router.get('/users', authenticate, authorize('admin'), (req, res) => {
    const users = db.prepare('SELECT id, username, email, role, full_name, phone, province, is_active, created_at FROM users ORDER BY created_at DESC').all();
    res.json(users);
  });

  router.put('/users/:id/toggle', authenticate, authorize('admin'), (req, res) => {
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
    if (!user) return res.status(404).json({ error: 'User tidak ditemukan.' });
    db.prepare("UPDATE users SET is_active = ?, updated_at = datetime('now') WHERE id = ?").run(user.is_active ? 0 : 1, req.params.id);
    res.json({ success: true, is_active: !user.is_active });
  });

  router.get('/disputes', authenticate, authorize('admin'), (req, res) => {
    const disputes = db.prepare(`
      SELECT n.*, u.full_name FROM notifications n JOIN users u ON n.user_id = u.id
      WHERE n.type = 'DISPUTE' ORDER BY n.created_at DESC
    `).all();
    res.json(disputes);
  });

  return router;
};

// ============================================================
// USERS — Public endpoint
// ============================================================
const usersRouter = (db) => {
  const router = express.Router();

  router.get('/farmers', authenticate, (req, res) => {
    const farmers = db.prepare(`
      SELECT u.id, u.full_name, u.province, u.district,
             COUNT(f.id) as farm_count,
             GROUP_CONCAT(DISTINCT f.commodity) as commodities
      FROM users u LEFT JOIN farms f ON u.id = f.farmer_id
      WHERE u.role = 'petani' AND u.is_active = 1
      GROUP BY u.id ORDER BY u.full_name
    `).all();
    res.json(farmers);
  });

  return router;
};

module.exports = { routingRouter, gradingRouter, diseaseRouter, fintechRouter, adminRouter, usersRouter };
