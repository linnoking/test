/**
 * AgriChain — Farms & Harvest Routes
 */

const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { authenticate, authorize } = require('../middleware/auth');

module.exports = (db) => {
  // GET /api/farms — petani gets own farms, others get all
  router.get('/', authenticate, (req, res) => {
    let farms;
    if (req.user.role === 'petani') {
      farms = db.prepare('SELECT * FROM farms WHERE farmer_id = ? ORDER BY created_at DESC').all(req.user.id);
    } else {
      farms = db.prepare(`
        SELECT f.*, u.full_name as farmer_name, u.phone as farmer_phone
        FROM farms f JOIN users u ON f.farmer_id = u.id
        ORDER BY f.created_at DESC
      `).all();
    }
    res.json(farms);
  });

  // POST /api/farms
  router.post('/', authenticate, authorize('petani', 'admin'), (req, res) => {
    const { name, area_ha, commodity, latitude, longitude, province, district, village, soil_type, irrigation_type } = req.body;
    if (!name || !area_ha || !commodity || !latitude || !longitude) {
      return res.status(400).json({ error: 'Field name, area_ha, commodity, latitude, longitude wajib diisi.' });
    }
    const id = uuidv4();
    const farmer_id = req.user.role === 'admin' ? (req.body.farmer_id || req.user.id) : req.user.id;
    
    db.prepare(`
      INSERT INTO farms (id, farmer_id, name, area_ha, commodity, latitude, longitude, province, district, village, soil_type, irrigation_type)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, farmer_id, name, area_ha, commodity, latitude, longitude, province||null, district||null, village||null, soil_type||null, irrigation_type||null);
    
    const farm = db.prepare('SELECT * FROM farms WHERE id = ?').get(id);
    res.status(201).json(farm);
  });

  // GET /api/farms/:id
  router.get('/:id', authenticate, (req, res) => {
    const farm = db.prepare(`
      SELECT f.*, u.full_name as farmer_name FROM farms f JOIN users u ON f.farmer_id = u.id WHERE f.id = ?
    `).get(req.params.id);
    if (!farm) return res.status(404).json({ error: 'Lahan tidak ditemukan.' });
    res.json(farm);
  });

  // GET /api/farms/:id/harvests
  router.get('/:id/harvests', authenticate, (req, res) => {
    const harvests = db.prepare('SELECT * FROM harvests WHERE farm_id = ? ORDER BY created_at DESC').all(req.params.id);
    res.json(harvests);
  });

  return router;
};
