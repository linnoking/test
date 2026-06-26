/**
 * AgriChain — server.js (NeDB version)
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const { db } = require('./db/database');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const crypto = require('crypto');
const fetch = require('node-fetch');

const JWT_SECRET = process.env.JWT_SECRET || 'agrichain_secret_2024';
const PORT = process.env.PORT || 3001;
const app = express();

// ============================================================
// Middleware
// ============================================================
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:5500', 'http://127.0.0.1:5500', 'http://127.0.0.1:3000', 'null'],
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));

app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const d = Date.now() - start;
    const c = res.statusCode < 400 ? '\x1b[32m' : '\x1b[31m';
    console.log(`${c}${req.method}\x1b[0m ${req.path} ${res.statusCode} ${d}ms`);
  });
  next();
});

// Serve frontend
const FRONTEND_PATH = path.join(__dirname, '..', 'frontend');
if (fs.existsSync(FRONTEND_PATH)) {
  app.use(express.static(FRONTEND_PATH));
}

// ============================================================
// Auth Middleware
// ============================================================
const authenticate = async (req, res, next) => {
  const auth = req.headers['authorization'];
  if (!auth?.startsWith('Bearer ')) return res.status(401).json({ error: 'Token tidak ditemukan.' });
  try {
    req.user = jwt.verify(auth.split(' ')[1], JWT_SECRET);
    next();
  } catch (e) {
    res.status(401).json({ error: e.name === 'TokenExpiredError' ? 'Sesi berakhir.' : 'Token tidak valid.' });
  }
};

const authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user?.role)) return res.status(403).json({ error: `Akses ditolak. Diperlukan peran: ${roles.join(', ')}` });
  next();
};

// ============================================================
// HELPERS
// ============================================================
const sha256 = (data) => crypto.createHash('sha256').update(data).digest('hex');
const GENESIS_HASH = '0'.repeat(64);

function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = (lat2-lat1)*Math.PI/180, dLon = (lon2-lon1)*Math.PI/180;
  const a = Math.sin(dLat/2)**2 + Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dLon/2)**2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}

// ============================================================
// HEALTH
// ============================================================
app.get('/api/health', (req, res) => {
  res.json({ status: 'healthy', service: 'AgriChain API', version: '1.0.0', timestamp: new Date().toISOString() });
});

// ============================================================
// AUTH
// ============================================================
app.post('/api/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ error: 'Username dan password wajib diisi.' });
    
    const user = await db.users.findOne({ $or: [{ username }, { email: username }] });
    if (!user || !user.is_active) return res.status(401).json({ error: 'Username atau password salah.' });
    
    if (!bcrypt.compareSync(password, user.password_hash)) return res.status(401).json({ error: 'Username atau password salah.' });
    
    const payload = { id: user.id, username: user.username, email: user.email, role: user.role, full_name: user.full_name, province: user.province, district: user.district };
    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '24h' });
    res.json({ success: true, token, user: payload });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/auth/me', authenticate, async (req, res) => {
  try {
    const user = await db.users.findOne({ id: req.user.id });
    if (!user) return res.status(404).json({ error: 'User tidak ditemukan.' });
    const { password_hash, ...safeUser } = user;
    const unread = await db.notifications.count({ user_id: req.user.id, is_read: false });
    res.json({ ...safeUser, unread_notifications: unread });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/auth/notifications', authenticate, async (req, res) => {
  try {
    const notifs = await db.notifications.find({ user_id: req.user.id }, { created_at: -1 });
    res.json(notifs.slice(0, 20));
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.put('/api/auth/notifications/read', authenticate, async (req, res) => {
  try {
    await db.notifications.update({ user_id: req.user.id }, { $set: { is_read: true } }, { multi: true });
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ============================================================
// FARMS
// ============================================================
app.get('/api/farms', authenticate, async (req, res) => {
  try {
    const query = req.user.role === 'petani' ? { farmer_id: req.user.id } : {};
    const farms = await db.farms.find(query, { created_at: -1 });
    // Enrich with farmer names for non-petani
    if (req.user.role !== 'petani') {
      const farmerIds = [...new Set(farms.map(f => f.farmer_id))];
      const farmers = await db.users.find({ id: { $in: farmerIds } });
      const farmerMap = Object.fromEntries(farmers.map(f => [f.id, f.full_name]));
      return res.json(farms.map(f => ({ ...f, farmer_name: farmerMap[f.farmer_id] })));
    }
    res.json(farms);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/farms', authenticate, authorize('petani', 'admin'), async (req, res) => {
  try {
    const { name, area_ha, commodity, latitude, longitude, province, district, village, soil_type, irrigation_type } = req.body;
    if (!name || !area_ha || !commodity || !latitude || !longitude) return res.status(400).json({ error: 'Field wajib kurang.' });
    const id = uuidv4();
    const farm = await db.farms.insert({
      _id: id, id, farmer_id: req.user.id, name, area_ha, commodity,
      latitude, longitude, province: province||null, district: district||null,
      village: village||null, soil_type: soil_type||null, irrigation_type: irrigation_type||null,
      created_at: new Date().toISOString()
    });
    res.status(201).json(farm);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/farms/:id', authenticate, async (req, res) => {
  try {
    const farm = await db.farms.findOne({ id: req.params.id });
    if (!farm) return res.status(404).json({ error: 'Lahan tidak ditemukan.' });
    const farmer = await db.users.findOne({ id: farm.farmer_id });
    res.json({ ...farm, farmer_name: farmer?.full_name });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ============================================================
// HARVEST
// ============================================================
app.get('/api/harvest', authenticate, async (req, res) => {
  try {
    const { status, commodity } = req.query;
    let query = {};
    if (req.user.role === 'petani') query.farmer_id = req.user.id;
    if (status) query.status = status;
    if (commodity) query.commodity = commodity;
    const harvests = await db.harvests.find(query, { created_at: -1 });
    
    // Enrich with farm/farmer info
    const enriched = await Promise.all(harvests.map(async h => {
      const farm = await db.farms.findOne({ id: h.farm_id });
      const farmer = await db.users.findOne({ id: h.farmer_id });
      return { ...h, farm_name: farm?.name, area_ha: farm?.area_ha, farmer_name: farmer?.full_name };
    }));
    res.json(enriched);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/harvest', authenticate, authorize('petani', 'admin'), async (req, res) => {
  try {
    const { farm_id, commodity, plant_date, estimated_volume_ton, notes } = req.body;
    if (!farm_id || !commodity || !plant_date) return res.status(400).json({ error: 'farm_id, commodity, plant_date wajib.' });
    
    const farm = await db.farms.findOne({ id: farm_id });
    if (!farm) return res.status(404).json({ error: 'Lahan tidak ditemukan.' });
    
    const harvestDaysMap = { 'Padi': 105, 'Jagung': 90, 'Cabai Merah': 90, 'Apel': 180, 'Bawang Merah': 70, 'Tomat': 70, 'Kentang': 100 };
    const days = harvestDaysMap[commodity] || 90;
    const harvestDate = new Date(new Date(plant_date).getTime() + days*86400000).toISOString().split('T')[0];
    const yieldMap = { 'Padi': 5.5, 'Jagung': 4.5, 'Cabai Merah': 8, 'Apel': 15, 'Bawang Merah': 8, 'Tomat': 20, 'Kentang': 20 };
    const estVol = estimated_volume_ton || (farm.area_ha * (yieldMap[commodity] || 5));
    
    const id = uuidv4();
    const harvest = await db.harvests.insert({
      _id: id, id, farm_id, farmer_id: farm.farmer_id, commodity, plant_date,
      estimated_harvest_date: harvestDate, actual_harvest_date: null,
      estimated_volume_ton: estVol, actual_volume_ton: null,
      status: 'GROWING', quality_grade: null, notes: notes||null,
      latitude: farm.latitude, longitude: farm.longitude,
      created_at: new Date().toISOString(), updated_at: new Date().toISOString()
    });
    res.status(201).json(harvest);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.put('/api/harvest/:id', authenticate, authorize('petani', 'admin'), async (req, res) => {
  try {
    const harvest = await db.harvests.findOne({ id: req.params.id });
    if (!harvest) return res.status(404).json({ error: 'Data panen tidak ditemukan.' });
    const { status, actual_volume_ton, actual_harvest_date, quality_grade, notes } = req.body;
    const update = { $set: { updated_at: new Date().toISOString() } };
    if (status) update.$set.status = status;
    if (actual_volume_ton !== undefined) update.$set.actual_volume_ton = actual_volume_ton;
    if (actual_harvest_date) update.$set.actual_harvest_date = actual_harvest_date;
    if (quality_grade) update.$set.quality_grade = quality_grade;
    if (notes) update.$set.notes = notes;
    await db.harvests.update({ id: req.params.id }, update);
    res.json(await db.harvests.findOne({ id: req.params.id }));
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Price forecast with exponential smoothing
app.get('/api/harvest/forecast/price', authenticate, async (req, res) => {
  try {
    const { commodity, weeks = 4 } = req.query;
    if (!commodity) return res.status(400).json({ error: 'Parameter commodity diperlukan.' });
    
    const history = await db.prices.find({ commodity }, { recorded_date: 1 });
    if (!history.length) return res.status(404).json({ error: `Data harga untuk ${commodity} tidak ditemukan.` });
    
    // Sort by date and deduplicate by day
    const sorted = history.sort((a,b) => a.recorded_date.localeCompare(b.recorded_date));
    const prices = sorted.map(h => h.price_per_kg);
    const dates = sorted.map(h => h.recorded_date);
    
    // Exponential smoothing α=0.3
    let smoothed = prices[0];
    const smoothedSeries = [Math.round(smoothed)];
    for (let i = 1; i < prices.length; i++) {
      smoothed = 0.3 * prices[i] + 0.7 * smoothed;
      smoothedSeries.push(Math.round(smoothed));
    }
    
    const recent = prices.slice(-7);
    const trend = (recent[recent.length-1] - recent[0]) / 7;
    const forecast = [];
    for (let w = 1; w <= parseInt(weeks); w++) {
      const fDate = new Date(); fDate.setDate(fDate.getDate() + w*7);
      forecast.push({
        date: fDate.toISOString().split('T')[0],
        week: w,
        predicted_price: Math.max(Math.round(smoothed + trend*w*7), 100),
        confidence: Math.max(0.9 - w*0.08, 0.5)
      });
    }
    
    const p = prices;
    res.json({
      commodity,
      history: { dates, prices, smoothed: smoothedSeries },
      forecast,
      stats: { current: p[p.length-1], average: Math.round(p.reduce((a,b)=>a+b,0)/p.length), min: Math.min(...p), max: Math.max(...p) },
      trend_direction: trend > 50 ? 'naik' : trend < -50 ? 'turun' : 'stabil'
    });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/harvest/heatmap/data', authenticate, async (req, res) => {
  try {
    const harvests = await db.harvests.find({ status: { $in: ['GROWING', 'READY'] }, latitude: { $exists: true } });
    const enriched = await Promise.all(harvests.map(async h => {
      const farm = await db.farms.findOne({ id: h.farm_id });
      const farmer = await db.users.findOne({ id: h.farmer_id });
      return { ...h, farm_name: farm?.name, area_ha: farm?.area_ha, province: farm?.province, district: farm?.district, farmer_name: farmer?.full_name };
    }));
    res.json(enriched);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/harvest/stats/aggregate', authenticate, async (req, res) => {
  try {
    const query = req.user.role === 'petani' ? { farmer_id: req.user.id } : {};
    const all = await db.harvests.find(query);
    const byStatus = {};
    let totalEst = 0, totalAct = 0, commodities = new Set();
    all.forEach(h => {
      byStatus[h.status] = (byStatus[h.status] || 0) + 1;
      totalEst += h.estimated_volume_ton || 0;
      totalAct += h.actual_volume_ton || 0;
      commodities.add(h.commodity);
    });
    res.json({ total_harvests: all.length, ...byStatus, total_estimated_ton: Math.round(totalEst*10)/10, total_actual_ton: Math.round(totalAct*10)/10, commodity_types: commodities.size });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ============================================================
// MATCHING / PRE-ORDER
// ============================================================
function computeScore(demand, harvest) {
  const dist = haversine(harvest.latitude, harvest.longitude, demand.delivery_lat, demand.delivery_lng);
  const proximityScore = Math.max(0, 1 - dist/500);
  const volumeScore = harvest.estimated_volume_ton >= demand.volume_ton ? 1 : harvest.estimated_volume_ton/demand.volume_ton;
  const priceScore = 0.85; // simplified
  const score = 0.4*proximityScore + 0.35*volumeScore + 0.25*priceScore;
  return { score: Math.round(score*100)/100, proximityScore: Math.round(proximityScore*100)/100, volumeScore: Math.round(volumeScore*100)/100, priceScore, distance_km: Math.round(dist) };
}

app.get('/api/matching/demands', authenticate, async (req, res) => {
  try {
    const query = {};
    if (req.user.role === 'pembeli') query.buyer_id = req.user.id;
    if (req.query.status) query.status = req.query.status;
    if (req.query.commodity) query.commodity = req.query.commodity;
    const demands = await db.demands.find(query, { created_at: -1 });
    const enriched = await Promise.all(demands.map(async d => {
      const buyer = await db.users.findOne({ id: d.buyer_id });
      return { ...d, buyer_name: buyer?.full_name, buyer_phone: buyer?.phone };
    }));
    res.json(enriched);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/matching/demands', authenticate, authorize('pembeli', 'admin'), async (req, res) => {
  try {
    const { commodity, volume_ton, price_offer_per_kg, delivery_location, delivery_lat, delivery_lng, target_date, notes } = req.body;
    if (!commodity || !volume_ton || !price_offer_per_kg || !delivery_lat || !delivery_lng || !target_date) return res.status(400).json({ error: 'Semua field wajib diisi.' });
    const id = uuidv4();
    const demand = await db.demands.insert({ _id: id, id, buyer_id: req.user.id, commodity, volume_ton, price_offer_per_kg, delivery_location: delivery_location||null, delivery_lat, delivery_lng, target_date, notes: notes||null, status: 'OPEN', created_at: new Date().toISOString(), updated_at: new Date().toISOString() });
    
    // Auto-match
    const candidates = await db.harvests.find({ commodity, status: { $in: ['GROWING','READY'] }, latitude: { $exists: true } });
    const scored = candidates.map(h => ({ ...h, ...computeScore(demand, h) })).filter(h => h.score > 0.2).sort((a,b) => b.score-a.score).slice(0,5);
    
    res.status(201).json({ demand, auto_matches: scored });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/matching/run/:demand_id', authenticate, async (req, res) => {
  try {
    const demand = await db.demands.findOne({ id: req.params.demand_id });
    if (!demand) return res.status(404).json({ error: 'Demand tidak ditemukan.' });
    const candidates = await db.harvests.find({ commodity: demand.commodity, status: { $in: ['GROWING','READY'] }, latitude: { $exists: true } });
    const enriched = await Promise.all(candidates.map(async h => {
      const farm = await db.farms.findOne({ id: h.farm_id });
      const farmer = await db.users.findOne({ id: h.farmer_id });
      return { ...h, province: farm?.province, district: farm?.district, farmer_name: farmer?.full_name };
    }));
    const scored = enriched.map(h => ({ ...h, ...computeScore(demand, h) })).filter(h => h.score > 0.2).sort((a,b) => b.score-a.score).slice(0,5);
    res.json({ demand, matches: scored });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/matching/matches', authenticate, async (req, res) => {
  try {
    const query = {};
    if (req.user.role === 'petani') query.farmer_id = req.user.id;
    if (req.user.role === 'pembeli') query.buyer_id = req.user.id;
    if (req.query.status) query.status = req.query.status;
    const matches = await db.matches.find(query, { created_at: -1 });
    const enriched = await Promise.all(matches.map(async m => {
      const demand = await db.demands.findOne({ id: m.demand_id });
      const buyer = await db.users.findOne({ id: m.buyer_id });
      const farmer = await db.users.findOne({ id: m.farmer_id });
      const harvest = await db.harvests.findOne({ id: m.harvest_id });
      return { ...m, commodity: demand?.commodity, delivery_location: demand?.delivery_location, buyer_name: buyer?.full_name, farmer_name: farmer?.full_name, estimated_harvest_date: harvest?.estimated_harvest_date, estimated_volume_ton: harvest?.estimated_volume_ton };
    }));
    res.json(enriched);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/matching/confirm/:match_id', authenticate, async (req, res) => {
  try {
    const match = await db.matches.findOne({ id: req.params.match_id });
    if (!match) return res.status(404).json({ error: 'Match tidak ditemukan.' });
    const update = { $set: { updated_at: new Date().toISOString() } };
    if (req.user.role === 'petani' && match.farmer_id === req.user.id) update.$set.farmer_confirmed = true;
    else if (req.user.role === 'pembeli' && match.buyer_id === req.user.id) update.$set.buyer_confirmed = true;
    else return res.status(403).json({ error: 'Akses ditolak.' });
    const fConf = update.$set.farmer_confirmed || match.farmer_confirmed;
    const bConf = update.$set.buyer_confirmed || match.buyer_confirmed;
    if (fConf && bConf) { update.$set.status = 'ACCEPTED'; await db.demands.update({ id: match.demand_id }, { $set: { status: 'CONFIRMED' } }); }
    await db.matches.update({ id: match.id }, update);
    res.json(await db.matches.findOne({ id: match.id }));
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ============================================================
// TRACEABILITY
// ============================================================
app.get('/api/traceability/batches', authenticate, async (req, res) => {
  try {
    const all = await db.traceability.find({});
    const batchMap = {};
    all.forEach(b => {
      if (!batchMap[b.batch_id]) batchMap[b.batch_id] = { batch_id: b.batch_id, block_count: 0, started_at: b.created_at, last_updated: b.created_at };
      batchMap[b.batch_id].block_count++;
      if (b.created_at > batchMap[b.batch_id].last_updated) batchMap[b.batch_id].last_updated = b.created_at;
    });
    res.json(Object.values(batchMap));
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/traceability/:batch_id', async (req, res) => {
  try {
    const blocks = await db.traceability.find({ batch_id: req.params.batch_id }, { block_index: 1 });
    if (!blocks.length) return res.status(404).json({ error: 'Batch tidak ditemukan.' });
    res.json({ batch_id: req.params.batch_id, chain: blocks });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/traceability/:batch_id/verify', async (req, res) => {
  try {
    const blocks = await db.traceability.find({ batch_id: req.params.batch_id }, { block_index: 1 });
    if (!blocks.length) return res.status(404).json({ error: 'Batch tidak ditemukan.' });
    let isValid = true;
    const results = blocks.map((block, idx) => {
      const expectedPrev = idx === 0 ? GENESIS_HASH : blocks[idx-1].current_hash;
      const prevHashValid = block.prev_hash === expectedPrev;
      if (!prevHashValid) isValid = false;
      return { block_index: block.block_index, event_type: block.event_type, prev_hash_valid: prevHashValid, hash_preview: block.current_hash.substring(0,16) + '...' };
    });
    res.json({ batch_id: req.params.batch_id, is_valid: isValid, block_count: blocks.length, verification_results: results, verified_at: new Date().toISOString() });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/traceability/:batch_id/append', authenticate, async (req, res) => {
  try {
    const { event_type, data } = req.body;
    if (!event_type || !data) return res.status(400).json({ error: 'event_type dan data wajib.' });
    const blocks = await db.traceability.find({ batch_id: req.params.batch_id }, { block_index: 1 });
    const lastBlock = blocks[blocks.length-1];
    const prevHash = lastBlock ? lastBlock.current_hash : GENESIS_HASH;
    const blockIndex = lastBlock ? lastBlock.block_index + 1 : 0;
    const timestamp = new Date().toISOString();
    const currentHash = sha256(`${JSON.stringify(data)}${prevHash}${timestamp}`);
    const id = uuidv4();
    const block = await db.traceability.insert({ _id: id, id, block_index: blockIndex, batch_id: req.params.batch_id, event_type, data, prev_hash: prevHash, current_hash: currentHash, created_by: req.user.id, created_at: timestamp });
    res.status(201).json(block);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/traceability/new', authenticate, authorize('petani','admin'), async (req, res) => {
  try {
    const { harvest_id, commodity, initial_data } = req.body;
    if (!harvest_id || !commodity) return res.status(400).json({ error: 'harvest_id dan commodity wajib.' });
    const batchId = `BATCH-${commodity.substring(0,3).toUpperCase()}-${Date.now()}`;
    const data = initial_data || { harvest_id, commodity, farmer_id: req.user.id };
    const timestamp = new Date().toISOString();
    const currentHash = sha256(`${JSON.stringify(data)}${GENESIS_HASH}${timestamp}`);
    const id = uuidv4();
    const block = await db.traceability.insert({ _id: id, id, block_index: 0, batch_id: batchId, event_type: 'HARVEST', data, prev_hash: GENESIS_HASH, current_hash: currentHash, created_by: req.user.id, created_at: timestamp });
    res.status(201).json({ batch_id: batchId, first_block: block });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ============================================================
// WEATHER — Open-Meteo API (Real-time, Free, No API Key)
// ============================================================
const PROVINCE_COORDS = {
  'Jawa Barat': { lat: -6.9175, lng: 107.6191 },
  'Jawa Tengah': { lat: -7.1510, lng: 110.1403 },
  'Jawa Timur': { lat: -7.5361, lng: 112.2384 },
  'DKI Jakarta': { lat: -6.2088, lng: 106.8456 },
  'Banten': { lat: -6.4058, lng: 106.0640 },
  'DI Yogyakarta': { lat: -7.7956, lng: 110.3695 },
  'Jawa': { lat: -7.1510, lng: 110.1403 },
  'Sulawesi Selatan': { lat: -3.6688, lng: 119.9741 },
  'Sumatera Utara': { lat: 2.1154, lng: 99.5451 },
  'Bali': { lat: -8.3405, lng: 115.0920 },
  'NTB': { lat: -8.6526, lng: 117.3616 },
  'Kalimantan Timur': { lat: 1.6409, lng: 116.4194 },
  'Papua': { lat: -4.2699, lng: 138.0804 },
};

const WMO_TO_INDO = {
  0: 'Cerah', 1: 'Cerah Berawan', 2: 'Berawan', 3: 'Mendung',
  45: 'Berawan', 48: 'Berawan',
  51: 'Hujan Ringan', 53: 'Hujan Ringan', 55: 'Hujan Ringan',
  56: 'Hujan Dingin', 57: 'Hujan Dingin',
  61: 'Hujan Ringan', 63: 'Hujan', 65: 'Hujan Lebat',
  66: 'Hujan Dingin', 67: 'Hujan Dingin Lebat',
  71: 'Salju Ringan', 73: 'Salju', 75: 'Salju Lebat',
  77: 'Butiran Salju', 80: 'Hujan Ringan', 81: 'Hujan', 82: 'Hujan Lebat',
  85: 'Salju Ringan', 86: 'Salju Lebat',
  95: 'Badai Petir', 96: 'Badai Petir + Hujan Es', 99: 'Badai Petir + Hujan Es Lebat'
};

function getCoordForLocation(province, district) {
  if (district) {
    const key = Object.keys(PROVINCE_COORDS).find(p => province?.includes(p));
    if (key) {
      const base = PROVINCE_COORDS[key];
      const hash = [...district].reduce((a, c) => a + c.charCodeAt(0), 0);
      return { lat: base.lat + (hash % 5 - 2) * 0.1, lng: base.lng + (hash % 7 - 3) * 0.1 };
    }
  }
  const key = Object.keys(PROVINCE_COORDS).find(p => province?.includes(p));
  return PROVINCE_COORDS[key] || PROVINCE_COORDS['Jawa Barat'];
}

async function fetchRealWeather(province, district) {
  const { lat, lng } = getCoordForLocation(province, district);
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,relative_humidity_2m_max,wind_speed_10m_max&timezone=Asia%2FBangkok&forecast_days=7`;
  
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Open-Meteo API error: ${response.status}`);
  const data = await response.json();
  
  const daily = data.daily;
  const days = daily.time.map((date, i) => ({
    date,
    condition: WMO_TO_INDO[daily.weather_code[i]] || 'Berawan',
    temp_min: Math.round(daily.temperature_2m_min[i]),
    temp_max: Math.round(daily.temperature_2m_max[i]),
    humidity: daily.relative_humidity_2m_max[i] || 75,
    rainfall_mm: Math.round((daily.precipitation_sum[i] || 0) * 10) / 10,
    wind_speed_kmh: Math.round(daily.wind_speed_10m_max[i] || 5)
  }));
  
  const totalRain = days.reduce((a, d) => a + d.rainfall_mm, 0);
  const heavyDays = days.filter(d => d.condition === 'Hujan Lebat' || d.condition === 'Badai Petir').length;
  const sunnyDays = days.filter(d => d.condition === 'Cerah' || d.condition === 'Cerah Berawan').length;
  const avgTemp = Math.round(days.reduce((a, d) => a + d.temp_max, 0) / days.length * 10) / 10;
  
  let recommendation;
  if (heavyDays >= 3) {
    recommendation = '⚠️ Curah hujan tinggi 3+ hari ke depan. Segera rencanakan jadwal panen dan lindungi hasil panen.';
  } else if (heavyDays >= 1) {
    recommendation = '🌧️ Ada potensi hujan beberapa hari ke depan. Siapkan antisipasi untuk pengiriman dan penyimpanan.';
  } else if (sunnyDays >= 5) {
    recommendation = '☀️ Cuaca ideal untuk panen dan penjemuran. Kondisi sangat baik 5 hari ke depan.';
  } else {
    recommendation = '🌤️ Cuaca normal. Pantau perkembangan setiap hari untuk jadwal optimal.';
  }
  
  return {
    province: province || 'Jawa Barat',
    district: district || '',
    lat, lng,
    source: 'Open-Meteo (Real-time)',
    forecast: days,
    summary: {
      avg_temp: avgTemp,
      total_rainfall: Math.round(totalRain),
      puso_risk: heavyDays >= 3,
      recommendation
    }
  };
}

app.get('/api/weather', authenticate, async (req, res) => {
  try {
    const { province, district } = req.query;
    const key = `${province||''}:${district||''}`;
    const cached = await db.weather.findOne({ location_key: key });
    if (cached && new Date(cached.expires_at) > new Date()) return res.json({ ...cached.data, cached: true });
    
    const data = await fetchRealWeather(province, district);
    const expires_at = new Date(Date.now() + 3*3600000).toISOString();
    if (cached) { await db.weather.update({ location_key: key }, { $set: { data, cached_at: new Date().toISOString(), expires_at } }); }
    else { await db.weather.insert({ _id: uuidv4(), location_key: key, province, district, data, cached_at: new Date().toISOString(), expires_at }); }
    res.json({ ...data, cached: false });
  } catch (e) {
    console.error('Weather API error:', e.message);
    res.status(500).json({ error: 'Gagal mengambil data cuaca real-time', detail: e.message });
  }
});

// ============================================================
// ROUTE OPTIMIZATION
// ============================================================
function kMeans(points, k, maxIter=100) {
  if (points.length <= k) return points.map((_,i) => i % k);
  let centroids = points.slice(0,k).map(p=>({lat:p.latitude,lng:p.longitude}));
  let assignments = new Array(points.length).fill(0);
  for (let iter=0; iter<maxIter; iter++) {
    let changed=false;
    for (let i=0; i<points.length; i++) {
      let minD=Infinity,near=0;
      for (let c=0; c<k; c++) { const d=Math.hypot(points[i].latitude-centroids[c].lat,points[i].longitude-centroids[c].lng); if(d<minD){minD=d;near=c;} }
      if(assignments[i]!==near){assignments[i]=near;changed=true;}
    }
    if(!changed) break;
    for (let c=0; c<k; c++) { const cp=points.filter((_,i)=>assignments[i]===c); if(cp.length>0){centroids[c]={lat:cp.reduce((s,p)=>s+p.latitude,0)/cp.length,lng:cp.reduce((s,p)=>s+p.longitude,0)/cp.length};} }
  }
  return assignments;
}

function nearestNeighborTSP(points) {
  if(points.length<=1) return points.map((_,i)=>i);
  const visited=new Set([0]); const route=[0];
  while(route.length<points.length) { const last=route[route.length-1]; let minD=Infinity,near=-1; for(let i=0;i<points.length;i++){if(visited.has(i))continue;const d=Math.hypot(points[last].latitude-points[i].latitude,points[last].longitude-points[i].longitude);if(d<minD){minD=d;near=i;}} if(near!==-1){visited.add(near);route.push(near);} }
  return route;
}

app.post('/api/routing/optimize', authenticate, authorize('pembeli','admin','dinas'), async (req, res) => {
  try {
    const { k=3, name } = req.body;
    const harvests = await db.harvests.find({ status: { $in: ['GROWING','READY'] }, latitude: { $exists: true } });
    if(!harvests.length) return res.status(400).json({ error: 'Tidak ada titik panen.' });
    const actualK = Math.min(k, harvests.length);
    const assignments = kMeans(harvests, actualK);
    const colors = ['#00C896','#FF8C42','#6C63FF','#FF4757','#2ED573'];
    const clusters = [];
    for(let c=0;c<actualK;c++) {
      const pts=harvests.filter((_,i)=>assignments[i]===c);
      if(!pts.length) continue;
      const route=nearestNeighborTSP(pts);
      const ordered=route.map(i=>pts[i]);
      let dist=0;
      for(let i=1;i<ordered.length;i++) dist+=haversine(ordered[i-1].latitude,ordered[i-1].longitude,ordered[i].latitude,ordered[i].longitude);
      clusters.push({ cluster_id:c, color:colors[c%5], points:ordered, total_distance_km:Math.round(dist*10)/10, total_volume_ton:ordered.reduce((s,p)=>s+(p.estimated_volume_ton||0),0) });
    }
    const totalDist=clusters.reduce((s,c)=>s+c.total_distance_km,0);
    const id=uuidv4();
    await db.routes.insert({ _id:id,id,created_by:req.user.id,name:name||`Rute ${new Date().toLocaleDateString('id-ID')}`,clusters,total_distance_km:totalDist,created_at:new Date().toISOString() });
    res.json({ session_id:id, clusters, total_distance_km:totalDist, point_count:harvests.length });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/routing/sessions', authenticate, async (req, res) => {
  try { res.json(await db.routes.find({}, { created_at: -1 })); } catch(e) { res.status(500).json({ error: e.message }); }
});

// ============================================================
// QUALITY GRADING
// ============================================================
app.post('/api/grading', authenticate, authorize('petani','admin'), async (req, res) => {
  try {
    const { harvest_id, grade, confidence, method, color_analysis, notes } = req.body;
    if (!grade) return res.status(400).json({ error: 'Grade wajib.' });
    const id = uuidv4();
    const record = await db.quality.insert({ _id:id,id,harvest_id:harvest_id||null,farmer_id:req.user.id,grade,confidence:confidence||null,method:method||'canvas',color_analysis:color_analysis||null,notes:notes||null,graded_at:new Date().toISOString() });
    if (harvest_id) await db.harvests.update({ id: harvest_id }, { $set: { quality_grade: grade } });
    res.status(201).json(record);
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/grading', authenticate, async (req, res) => {
  try {
    const query = req.user.role === 'petani' ? { farmer_id: req.user.id } : {};
    res.json(await db.quality.find(query, { graded_at: -1 }));
  } catch(e) { res.status(500).json({ error: e.message }); }
});

// ============================================================
// DISEASE DETECTION
// ============================================================
app.post('/api/disease', authenticate, authorize('petani','admin'), async (req, res) => {
  try {
    const { farm_id, disease_name, severity, confidence, recommendation } = req.body;
    const id = uuidv4();
    const record = await db.disease.insert({ _id:id,id,farmer_id:req.user.id,farm_id:farm_id||null,disease_name:disease_name||'Tidak Teridentifikasi',severity:severity||'HEALTHY',confidence:confidence||null,recommendation:recommendation||null,detected_at:new Date().toISOString() });
    res.status(201).json(record);
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/disease', authenticate, async (req, res) => {
  try {
    const query = req.user.role === 'petani' ? { farmer_id: req.user.id } : {};
    res.json(await db.disease.find(query, { detected_at: -1 }));
  } catch(e) { res.status(500).json({ error: e.message }); }
});

// ============================================================
// FINTECH
// ============================================================
app.get('/api/fintech/credit', authenticate, authorize('fintech','admin'), async (req, res) => {
  try { res.json(await db.credits.find({}, { credit_score: -1 })); } catch(e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/fintech/credit/:farmer_id', authenticate, authorize('fintech','admin'), async (req, res) => {
  try {
    const credit = await db.credits.findOne({ farmer_id: req.params.farmer_id });
    if (!credit) return res.status(404).json({ error: 'Data kredit tidak ditemukan.' });
    const harvests = await db.harvests.find({ farmer_id: req.params.farmer_id }, { actual_harvest_date: -1 });
    res.json({ ...credit, harvest_history: harvests.slice(0,10) });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/fintech/farmers', authenticate, authorize('fintech','admin'), async (req, res) => {
  try {
    const farmers = await db.users.find({ role: 'petani', is_active: true });
    const enriched = await Promise.all(farmers.map(async f => {
      const { password_hash, ...safe } = f;
      const harvests = await db.harvests.find({ farmer_id: f.id });
      const credit = await db.credits.findOne({ farmer_id: f.id });
      return { ...safe, harvest_count: harvests.length, credit_score: credit?.credit_score, risk_level: credit?.risk_level };
    }));
    res.json(enriched);
  } catch(e) { res.status(500).json({ error: e.message }); }
});

// ============================================================
// ADMIN
// ============================================================
app.get('/api/admin/dashboard', authenticate, authorize('admin'), async (req, res) => {
  try {
    const users = await db.users.find({});
    const harvests = await db.harvests.find({});
    const demands = await db.demands.find({});
    const matches = await db.matches.find({});
    const batches = await db.traceability.find({});
    const usersByRole = users.reduce((acc,u) => { acc[u.role]=(acc[u.role]||0)+1; return acc; },{});
    const harvestsByStatus = harvests.reduce((acc,h) => { acc[h.status]=(acc[h.status]||0)+1; return acc; },{});
    res.json({ users: usersByRole, harvests: harvestsByStatus, total_demands: demands.length, active_matches: matches.filter(m=>['PENDING','ACCEPTED'].includes(m.status)).length, traceability_batches: new Set(batches.map(b=>b.batch_id)).size, total_volume_ton: Math.round(harvests.filter(h=>['GROWING','READY'].includes(h.status)).reduce((s,h)=>s+(h.estimated_volume_ton||0),0)*10)/10 });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/admin/users', authenticate, authorize('admin'), async (req, res) => {
  try {
    const users = await db.users.find({}, { created_at: -1 });
    res.json(users.map(u => { const { password_hash, ...safe } = u; return safe; }));
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.put('/api/admin/users/:id/toggle', authenticate, authorize('admin'), async (req, res) => {
  try {
    const user = await db.users.findOne({ id: req.params.id });
    if (!user) return res.status(404).json({ error: 'User tidak ditemukan.' });
    await db.users.update({ id: req.params.id }, { $set: { is_active: !user.is_active } });
    res.json({ success: true, is_active: !user.is_active });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

// ============================================================
// USERS
// ============================================================
app.get('/api/users/farmers', authenticate, async (req, res) => {
  try {
    const farmers = await db.users.find({ role: 'petani', is_active: true });
    const enriched = await Promise.all(farmers.map(async f => {
      const { password_hash, ...safe } = f;
      const farms = await db.farms.find({ farmer_id: f.id });
      return { ...safe, farm_count: farms.length, commodities: [...new Set(farms.map(fm=>fm.commodity))].join(', ') };
    }));
    res.json(enriched);
  } catch(e) { res.status(500).json({ error: e.message }); }
});

// ============================================================
// SPA Fallback
// ============================================================
app.get('*', (req, res) => {
  const idx = path.join(FRONTEND_PATH, 'index.html');
  if (fs.existsSync(idx)) res.sendFile(idx);
  else res.json({ message: 'AgriChain API v1.0.0' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('\x1b[31m[ERROR]\x1b[0m', err.message);
  res.status(500).json({ error: err.message });
});

app.listen(PORT, () => {
  console.log('\n\x1b[32m🌾 AgriChain API Server\x1b[0m');
  console.log(`\x1b[36m📡 Running at: http://localhost:${PORT}\x1b[0m`);
  console.log(`\x1b[36m🔧 Health:     http://localhost:${PORT}/api/health\x1b[0m`);
  console.log('\n\x1b[33mDemo Credentials:\x1b[0m');
  console.log('  Petani:  budi_petani / demo1234');
  console.log('  Pembeli: koperasi_tani / demo1234');
  console.log('  Dinas:   dinas_jabar / demo1234');
  console.log('  Fintech: agrihub_finance / demo1234');
  console.log('  Admin:   admin / admin1234\n');
});
