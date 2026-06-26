/**
 * AgriChain — Database Seed Script (NeDB version)
 * Run: node db/seed.js
 */

require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const crypto = require('crypto');
const { db } = require('./database');

const sha256 = (data) => crypto.createHash('sha256').update(data).digest('hex');
const hash = (pw) => bcrypt.hashSync(pw, 10);

const now = new Date();
const daysBefore = (d) => new Date(now.getTime() - d * 86400000).toISOString().split('T')[0];
const daysAfter = (d) => new Date(now.getTime() + d * 86400000).toISOString().split('T')[0];

async function seed() {
  console.log('🌾 Starting AgriChain seed...\n');

  // Clear all collections
  const collections = ['users','farms','harvests','prices','demands','matches','traceability','notifications','credits','quality','disease','routes'];
  for (const col of collections) {
    await db[col].remove({}, { multi: true });
  }
  console.log('🧹 Collections cleared\n');

  // ============================
  // USERS
  // ============================
  const usersData = [
    { id: uuidv4(), username: 'budi_petani', email: 'budi@agrichain.id', password: 'demo1234', role: 'petani', full_name: 'Budi Santoso', phone: '08112345678', province: 'Jawa Barat', district: 'Bandung' },
    { id: uuidv4(), username: 'sari_petani', email: 'sari@agrichain.id', password: 'demo1234', role: 'petani', full_name: 'Sari Dewi', phone: '08223456789', province: 'Jawa Tengah', district: 'Magelang' },
    { id: uuidv4(), username: 'ahmad_petani', email: 'ahmad@agrichain.id', password: 'demo1234', role: 'petani', full_name: 'Ahmad Fauzi', phone: '08334567890', province: 'Jawa Timur', district: 'Malang' },
    { id: uuidv4(), username: 'koperasi_tani', email: 'koperasi@agrichain.id', password: 'demo1234', role: 'pembeli', full_name: 'Koperasi Tani Maju', phone: '02112345678', province: 'DKI Jakarta', district: 'Jakarta Selatan' },
    { id: uuidv4(), username: 'supermarket_fresh', email: 'fresh@agrichain.id', password: 'demo1234', role: 'pembeli', full_name: 'Supermarket FreshMart', phone: '02298765432', province: 'DKI Jakarta', district: 'Jakarta Barat' },
    { id: uuidv4(), username: 'dinas_jabar', email: 'dinas@agrichain.id', password: 'demo1234', role: 'dinas', full_name: 'Dinas Pertanian Jawa Barat', phone: '02287654321', province: 'Jawa Barat', district: 'Bandung' },
    { id: uuidv4(), username: 'agrihub_finance', email: 'finance@agrichain.id', password: 'demo1234', role: 'fintech', full_name: 'AgriHub Finance', phone: '02111223344', province: 'DKI Jakarta', district: 'Jakarta Pusat' },
    { id: uuidv4(), username: 'admin', email: 'admin@agrichain.id', password: 'admin1234', role: 'admin', full_name: 'Administrator AgriChain', phone: '02100000000', province: 'DKI Jakarta', district: 'Jakarta Selatan' },
  ];

  const insertedUsers = [];
  for (const u of usersData) {
    const user = await db.users.insert({
      _id: u.id, id: u.id, username: u.username, email: u.email,
      password_hash: hash(u.password), role: u.role, full_name: u.full_name,
      phone: u.phone, province: u.province, district: u.district,
      is_active: true, created_at: new Date().toISOString()
    });
    insertedUsers.push({ ...u, ...user });
  }
  const [petani1, petani2, petani3, pembeli1, pembeli2, dinas, fintech, admin] = insertedUsers;
  console.log(`✅ ${insertedUsers.length} users seeded`);

  // ============================
  // FARMS
  // ============================
  const farmsData = [
    { id: uuidv4(), farmer_id: petani1.id, name: 'Sawah Ciwidey Utara', area_ha: 2.5, commodity: 'Padi', latitude: -7.1048, longitude: 107.3965, province: 'Jawa Barat', district: 'Bandung', village: 'Ciwidey', soil_type: 'Aluvial', irrigation_type: 'Irigasi teknis' },
    { id: uuidv4(), farmer_id: petani1.id, name: 'Ladang Jagung Cimahi', area_ha: 1.8, commodity: 'Jagung', latitude: -6.8882, longitude: 107.5420, province: 'Jawa Barat', district: 'Cimahi', village: 'Cimahi Tengah', soil_type: 'Latosol', irrigation_type: 'Tadah hujan' },
    { id: uuidv4(), farmer_id: petani2.id, name: 'Kebun Cabai Borobudur', area_ha: 0.8, commodity: 'Cabai Merah', latitude: -7.6079, longitude: 110.2038, province: 'Jawa Tengah', district: 'Magelang', village: 'Borobudur', soil_type: 'Andosol', irrigation_type: 'Drip irrigation' },
    { id: uuidv4(), farmer_id: petani2.id, name: 'Sawah Magelang Selatan', area_ha: 3.2, commodity: 'Padi', latitude: -7.6449, longitude: 110.2103, province: 'Jawa Tengah', district: 'Magelang', village: 'Mungkid', soil_type: 'Aluvial', irrigation_type: 'Irigasi teknis' },
    { id: uuidv4(), farmer_id: petani3.id, name: 'Kebun Apel Batu', area_ha: 1.2, commodity: 'Apel', latitude: -7.8714, longitude: 112.5262, province: 'Jawa Timur', district: 'Batu', village: 'Bumiaji', soil_type: 'Andosol', irrigation_type: 'Sprinkler' },
    { id: uuidv4(), farmer_id: petani3.id, name: 'Ladang Bawang Malang', area_ha: 0.6, commodity: 'Bawang Merah', latitude: -7.9739, longitude: 112.6099, province: 'Jawa Timur', district: 'Malang', village: 'Kepanjen', soil_type: 'Mediteran', irrigation_type: 'Tadah hujan' },
    // Extra farms for route optimization demo
    { id: uuidv4(), farmer_id: petani1.id, name: 'Kebun Tomat Lembang', area_ha: 0.5, commodity: 'Tomat', latitude: -6.8154, longitude: 107.6196, province: 'Jawa Barat', district: 'Bandung Barat', village: 'Lembang', soil_type: 'Andosol', irrigation_type: 'Sprinkler' },
    { id: uuidv4(), farmer_id: petani2.id, name: 'Ladang Kentang Dieng', area_ha: 1.0, commodity: 'Kentang', latitude: -7.2046, longitude: 109.9136, province: 'Jawa Tengah', district: 'Wonosobo', village: 'Dieng', soil_type: 'Andosol', irrigation_type: 'Tadah hujan' },
  ];

  const insertedFarms = [];
  for (const f of farmsData) {
    const farm = await db.farms.insert({ ...f, _id: f.id, created_at: new Date().toISOString() });
    insertedFarms.push(farm);
  }
  console.log(`✅ ${insertedFarms.length} farms seeded`);

  // ============================
  // HARVESTS
  // ============================
  const harvestDays = { 'Padi': 105, 'Jagung': 90, 'Cabai Merah': 90, 'Apel': 180, 'Bawang Merah': 70, 'Tomat': 70, 'Kentang': 100 };
  const harvestsData = [
    { id: uuidv4(), farm_id: insertedFarms[0].id, farmer_id: petani1.id, commodity: 'Padi', plant_date: daysBefore(90), estimated_harvest_date: daysAfter(15), estimated_volume_ton: 10.5, status: 'GROWING', latitude: -7.1048, longitude: 107.3965 },
    { id: uuidv4(), farm_id: insertedFarms[1].id, farmer_id: petani1.id, commodity: 'Jagung', plant_date: daysBefore(60), estimated_harvest_date: daysAfter(30), estimated_volume_ton: 4.2, status: 'GROWING', latitude: -6.8882, longitude: 107.5420 },
    { id: uuidv4(), farm_id: insertedFarms[2].id, farmer_id: petani2.id, commodity: 'Cabai Merah', plant_date: daysBefore(75), estimated_harvest_date: daysAfter(5), estimated_volume_ton: 1.8, status: 'READY', latitude: -7.6079, longitude: 110.2038 },
    { id: uuidv4(), farm_id: insertedFarms[3].id, farmer_id: petani2.id, commodity: 'Padi', plant_date: daysBefore(80), estimated_harvest_date: daysAfter(25), estimated_volume_ton: 12.8, status: 'GROWING', latitude: -7.6449, longitude: 110.2103 },
    { id: uuidv4(), farm_id: insertedFarms[4].id, farmer_id: petani3.id, commodity: 'Apel', plant_date: daysBefore(180), estimated_harvest_date: daysAfter(10), estimated_volume_ton: 3.6, status: 'READY', latitude: -7.8714, longitude: 112.5262 },
    { id: uuidv4(), farm_id: insertedFarms[5].id, farmer_id: petani3.id, commodity: 'Bawang Merah', plant_date: daysBefore(55), estimated_harvest_date: daysAfter(20), estimated_volume_ton: 0.9, status: 'GROWING', latitude: -7.9739, longitude: 112.6099 },
    { id: uuidv4(), farm_id: insertedFarms[6].id, farmer_id: petani1.id, commodity: 'Tomat', plant_date: daysBefore(65), estimated_harvest_date: daysAfter(5), estimated_volume_ton: 2.1, status: 'READY', latitude: -6.8154, longitude: 107.6196 },
    { id: uuidv4(), farm_id: insertedFarms[7].id, farmer_id: petani2.id, commodity: 'Kentang', plant_date: daysBefore(85), estimated_harvest_date: daysAfter(15), estimated_volume_ton: 3.0, status: 'GROWING', latitude: -7.2046, longitude: 109.9136 },
    // Completed
    { id: uuidv4(), farm_id: insertedFarms[0].id, farmer_id: petani1.id, commodity: 'Padi', plant_date: daysBefore(210), estimated_harvest_date: daysBefore(90), actual_harvest_date: daysBefore(88), estimated_volume_ton: 9.8, actual_volume_ton: 10.1, status: 'HARVESTED', quality_grade: 'A', latitude: -7.1048, longitude: 107.3965 },
    { id: uuidv4(), farm_id: insertedFarms[2].id, farmer_id: petani2.id, commodity: 'Cabai Merah', plant_date: daysBefore(165), estimated_harvest_date: daysBefore(75), actual_harvest_date: daysBefore(73), estimated_volume_ton: 1.6, actual_volume_ton: 1.7, status: 'HARVESTED', quality_grade: 'B', latitude: -7.6079, longitude: 110.2038 },
    { id: uuidv4(), farm_id: insertedFarms[4].id, farmer_id: petani3.id, commodity: 'Apel', plant_date: daysBefore(370), estimated_harvest_date: daysBefore(190), actual_harvest_date: daysBefore(185), estimated_volume_ton: 3.2, actual_volume_ton: 3.4, status: 'HARVESTED', quality_grade: 'A', latitude: -7.8714, longitude: 112.5262 },
  ];

  const insertedHarvests = [];
  for (const h of harvestsData) {
    const harvest = await db.harvests.insert({
      ...h, _id: h.id,
      actual_harvest_date: h.actual_harvest_date || null,
      actual_volume_ton: h.actual_volume_ton || null,
      quality_grade: h.quality_grade || null,
      created_at: new Date().toISOString(), updated_at: new Date().toISOString()
    });
    insertedHarvests.push(harvest);
  }
  console.log(`✅ ${insertedHarvests.length} harvests seeded`);

  // ============================
  // PRICE HISTORY
  // ============================
  const commodities = ['Padi', 'Jagung', 'Cabai Merah', 'Apel', 'Bawang Merah', 'Tomat', 'Kentang'];
  const basePrices = { 'Padi': 5200, 'Jagung': 4800, 'Cabai Merah': 38000, 'Apel': 22000, 'Bawang Merah': 28000, 'Tomat': 8500, 'Kentang': 12000 };
  
  let priceCount = 0;
  for (const commodity of commodities) {
    let price = basePrices[commodity];
    for (let i = 56; i >= 0; i--) {
      price = price * (1 + (Math.random() - 0.48) * 0.06);
      price = Math.max(basePrices[commodity] * 0.7, Math.min(price, basePrices[commodity] * 1.5));
      await db.prices.insert({
        _id: uuidv4(), id: uuidv4(), commodity,
        price_per_kg: Math.round(price),
        market: 'Pasar Induk Kramat Jati',
        province: 'DKI Jakarta',
        recorded_date: daysBefore(i),
        source: 'simapan'
      });
      priceCount++;
    }
  }
  console.log(`✅ ${priceCount} price records seeded`);

  // ============================
  // DEMANDS
  // ============================
  const demandsData = [
    { id: uuidv4(), buyer_id: pembeli1.id, commodity: 'Padi', volume_ton: 8.0, price_offer_per_kg: 5400, delivery_location: 'Gudang Koperasi Bandung', delivery_lat: -6.9175, delivery_lng: 107.6191, target_date: daysAfter(20), status: 'OPEN', notes: 'Minimal Grade B' },
    { id: uuidv4(), buyer_id: pembeli1.id, commodity: 'Cabai Merah', volume_ton: 1.5, price_offer_per_kg: 36000, delivery_location: 'Gudang Koperasi Magelang', delivery_lat: -7.4709, delivery_lng: 110.2177, target_date: daysAfter(7), status: 'OPEN', notes: 'Grade A preferred' },
    { id: uuidv4(), buyer_id: pembeli2.id, commodity: 'Apel', volume_ton: 3.0, price_offer_per_kg: 20000, delivery_location: 'FreshMart DC Jakarta', delivery_lat: -6.1944, delivery_lng: 106.8229, target_date: daysAfter(15), status: 'MATCHED', notes: 'Kemasan retail 1kg' },
    { id: uuidv4(), buyer_id: pembeli2.id, commodity: 'Bawang Merah', volume_ton: 0.8, price_offer_per_kg: 27000, delivery_location: 'FreshMart DC Surabaya', delivery_lat: -7.2575, delivery_lng: 112.7521, target_date: daysAfter(25), status: 'OPEN', notes: null },
    { id: uuidv4(), buyer_id: pembeli1.id, commodity: 'Tomat', volume_ton: 2.0, price_offer_per_kg: 8000, delivery_location: 'Gudang Koperasi Bogor', delivery_lat: -6.5971, delivery_lng: 106.8060, target_date: daysAfter(8), status: 'OPEN', notes: 'Tomat segar, maksimal 2 hari pasca panen' },
  ];

  const insertedDemands = [];
  for (const d of demandsData) {
    const demand = await db.demands.insert({ ...d, _id: d.id, created_at: new Date().toISOString(), updated_at: new Date().toISOString() });
    insertedDemands.push(demand);
  }
  console.log(`✅ ${insertedDemands.length} demands seeded`);

  // ============================
  // TRACEABILITY (Hash-chain)
  // ============================
  const batchId = 'BATCH-APL-2024-001';
  let prevHash = '0'.repeat(64);
  const blockEvents = [
    { type: 'HARVEST', data: { farm: 'Kebun Apel Batu', commodity: 'Apel', volume_kg: 3600, grade: 'A', farmer: 'Ahmad Fauzi', location: 'Batu, Jawa Timur' } },
    { type: 'GRADED', data: { grader: 'QC Inspector', grade: 'A', method: 'CV + Visual', defect_rate: '2.3%', moisture: '85%' } },
    { type: 'PICKUP', data: { driver: 'Supir Truk 001', vehicle: 'B-1234-XYZ', pickup_time: daysBefore(3), location: 'Kebun Apel Batu' } },
    { type: 'TRANSIT', data: { checkpoint: 'Gudang Transit Malang', arrival_time: daysBefore(2), temp_celsius: 8, humidity: 92 } },
    { type: 'DELIVERED', data: { receiver: 'FreshMart DC', delivery_time: daysBefore(1), final_weight_kg: 3540, condition: 'Good' } },
  ];

  for (let i = 0; i < blockEvents.length; i++) {
    const block = blockEvents[i];
    const dataStr = JSON.stringify(block.data);
    const timestamp = new Date(now.getTime() - (5-i) * 86400000).toISOString();
    const currentHash = sha256(`${dataStr}${prevHash}${timestamp}`);
    
    await db.traceability.insert({
      _id: uuidv4(), id: uuidv4(),
      block_index: i, batch_id: batchId,
      event_type: block.type, data: block.data,
      prev_hash: prevHash, current_hash: currentHash,
      created_by: i === 0 ? petani3.id : admin.id,
      created_at: timestamp
    });
    prevHash = currentHash;
  }
  console.log('✅ Traceability chain seeded (5 blocks)');

  // ============================
  // CREDIT ASSESSMENTS
  // ============================
  await db.credits.insert({ _id: uuidv4(), id: uuidv4(), farmer_id: petani1.id, farmer_name: petani1.full_name, assessed_by: fintech.id, total_harvests: 8, successful_harvests: 7, avg_quality_grade: 'A', total_volume_ton: 78.5, on_time_deliveries: 7, credit_score: 82, risk_level: 'LOW', recommended_loan_rp: 50000000, notes: 'Riwayat produksi sangat baik. Padi kualitas A konsisten 3 musim berturut-turut.', assessed_at: new Date().toISOString() });
  await db.credits.insert({ _id: uuidv4(), id: uuidv4(), farmer_id: petani2.id, farmer_name: petani2.full_name, assessed_by: fintech.id, total_harvests: 5, successful_harvests: 4, avg_quality_grade: 'B', total_volume_ton: 18.3, on_time_deliveries: 4, credit_score: 68, risk_level: 'MEDIUM', recommended_loan_rp: 25000000, notes: 'Petani aktif dengan track record moderat. Pernah gagal panen 1x akibat cuaca ekstrem.', assessed_at: new Date().toISOString() });
  await db.credits.insert({ _id: uuidv4(), id: uuidv4(), farmer_id: petani3.id, farmer_name: petani3.full_name, assessed_by: fintech.id, total_harvests: 12, successful_harvests: 11, avg_quality_grade: 'A', total_volume_ton: 41.2, on_time_deliveries: 10, credit_score: 88, risk_level: 'LOW', recommended_loan_rp: 75000000, notes: 'Petani berpengalaman. Apel Grade A dengan konsistensi pasar premium.', assessed_at: new Date().toISOString() });
  console.log('✅ Credit assessments seeded');

  // ============================
  // NOTIFICATIONS
  // ============================
  await db.notifications.insert({ _id: uuidv4(), id: uuidv4(), user_id: petani1.id, type: 'MATCH', title: 'Match Baru Ditemukan!', message: 'Koperasi Tani Maju membutuhkan 8 ton Padi. Harga Rp5.400/kg. Cek tawaran sekarang!', is_read: false, created_at: new Date().toISOString() });
  await db.notifications.insert({ _id: uuidv4(), id: uuidv4(), user_id: petani2.id, type: 'WEATHER', title: '⚠️ Peringatan Cuaca', message: 'Prediksi hujan lebat di Magelang 3 hari ke depan. Pertimbangkan percepatan jadwal panen Cabai.', is_read: false, created_at: new Date().toISOString() });
  await db.notifications.insert({ _id: uuidv4(), id: uuidv4(), user_id: pembeli1.id, type: 'STATUS', title: 'Status Pre-Order Diperbarui', message: 'Pre-order Cabai Merah 1.5 ton telah menemukan supplier potensial.', is_read: false, created_at: new Date().toISOString() });
  await db.notifications.insert({ _id: uuidv4(), id: uuidv4(), user_id: admin.id, type: 'DISPUTE', title: 'Dispute Grading Baru', message: 'Petani Ahmad Fauzi mengajukan banding atas hasil grading Apel (Grade B → A).', is_read: false, created_at: new Date().toISOString() });
  console.log('✅ Notifications seeded');

  console.log('\n✅ AgriChain seed complete!\n');
  console.log('📋 Demo Credentials:');
  console.log('   Petani:  budi_petani / demo1234');
  console.log('   Pembeli: koperasi_tani / demo1234');
  console.log('   Dinas:   dinas_jabar / demo1234');
  console.log('   Fintech: agrihub_finance / demo1234');
  console.log('   Admin:   admin / admin1234\n');
  
  process.exit(0);
}

seed().catch(err => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
