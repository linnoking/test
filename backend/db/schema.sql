-- AgriChain Database Schema
-- SQLite

PRAGMA foreign_keys = ON;

-- ============================================================
-- USERS & AUTH
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('petani','pembeli','dinas','fintech','admin')),
  full_name TEXT NOT NULL,
  phone TEXT,
  province TEXT,
  district TEXT,
  avatar_url TEXT,
  is_active INTEGER DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

-- ============================================================
-- FARMS (DATA LAHAN)
-- ============================================================
CREATE TABLE IF NOT EXISTS farms (
  id TEXT PRIMARY KEY,
  farmer_id TEXT NOT NULL REFERENCES users(id),
  name TEXT NOT NULL,
  area_ha REAL NOT NULL,
  commodity TEXT NOT NULL,
  latitude REAL NOT NULL,
  longitude REAL NOT NULL,
  province TEXT,
  district TEXT,
  village TEXT,
  soil_type TEXT,
  irrigation_type TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

-- ============================================================
-- HARVEST RECORDS
-- ============================================================
CREATE TABLE IF NOT EXISTS harvests (
  id TEXT PRIMARY KEY,
  farm_id TEXT NOT NULL REFERENCES farms(id),
  farmer_id TEXT NOT NULL REFERENCES users(id),
  commodity TEXT NOT NULL,
  plant_date TEXT NOT NULL,
  estimated_harvest_date TEXT,
  actual_harvest_date TEXT,
  estimated_volume_ton REAL,
  actual_volume_ton REAL,
  status TEXT DEFAULT 'GROWING' CHECK(status IN ('GROWING','READY','HARVESTED','FAILED')),
  quality_grade TEXT CHECK(quality_grade IN ('A','B','C')),
  notes TEXT,
  photo_url TEXT,
  latitude REAL,
  longitude REAL,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

-- ============================================================
-- PRICE HISTORY
-- ============================================================
CREATE TABLE IF NOT EXISTS price_history (
  id TEXT PRIMARY KEY,
  commodity TEXT NOT NULL,
  price_per_kg REAL NOT NULL,
  market TEXT,
  province TEXT,
  recorded_date TEXT NOT NULL,
  source TEXT DEFAULT 'manual'
);

-- ============================================================
-- BUYER DEMAND / PRE-ORDER
-- ============================================================
CREATE TABLE IF NOT EXISTS demands (
  id TEXT PRIMARY KEY,
  buyer_id TEXT NOT NULL REFERENCES users(id),
  commodity TEXT NOT NULL,
  volume_ton REAL NOT NULL,
  price_offer_per_kg REAL NOT NULL,
  delivery_location TEXT,
  delivery_lat REAL,
  delivery_lng REAL,
  target_date TEXT,
  status TEXT DEFAULT 'OPEN' CHECK(status IN ('OPEN','MATCHED','CONFIRMED','DELIVERED','CANCELLED')),
  notes TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

-- ============================================================
-- MATCHES (PRE-ORDER ENGINE)
-- ============================================================
CREATE TABLE IF NOT EXISTS matches (
  id TEXT PRIMARY KEY,
  demand_id TEXT NOT NULL REFERENCES demands(id),
  harvest_id TEXT NOT NULL REFERENCES harvests(id),
  farmer_id TEXT NOT NULL REFERENCES users(id),
  buyer_id TEXT NOT NULL REFERENCES users(id),
  score REAL NOT NULL,
  proximity_score REAL,
  volume_score REAL,
  price_score REAL,
  status TEXT DEFAULT 'PENDING' CHECK(status IN ('PENDING','ACCEPTED','REJECTED','COMPLETED')),
  farmer_confirmed INTEGER DEFAULT 0,
  buyer_confirmed INTEGER DEFAULT 0,
  agreed_price_per_kg REAL,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

-- ============================================================
-- ROUTE OPTIMIZATION SESSIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS route_sessions (
  id TEXT PRIMARY KEY,
  created_by TEXT NOT NULL REFERENCES users(id),
  name TEXT,
  harvest_ids TEXT, -- JSON array of harvest IDs
  clusters TEXT,    -- JSON: cluster assignments
  routes TEXT,      -- JSON: ordered routes per cluster
  total_distance_km REAL,
  status TEXT DEFAULT 'DRAFT',
  created_at TEXT DEFAULT (datetime('now'))
);

-- ============================================================
-- QUALITY GRADING RECORDS
-- ============================================================
CREATE TABLE IF NOT EXISTS quality_records (
  id TEXT PRIMARY KEY,
  harvest_id TEXT REFERENCES harvests(id),
  farmer_id TEXT NOT NULL REFERENCES users(id),
  grade TEXT NOT NULL CHECK(grade IN ('A','B','C')),
  confidence REAL,
  method TEXT DEFAULT 'canvas' CHECK(method IN ('canvas','tfjs')),
  color_analysis TEXT, -- JSON: RGB histogram data
  photo_url TEXT,
  notes TEXT,
  graded_at TEXT DEFAULT (datetime('now'))
);

-- ============================================================
-- DISEASE DETECTION RECORDS
-- ============================================================
CREATE TABLE IF NOT EXISTS disease_records (
  id TEXT PRIMARY KEY,
  farmer_id TEXT NOT NULL REFERENCES users(id),
  farm_id TEXT REFERENCES farms(id),
  disease_name TEXT,
  severity TEXT CHECK(severity IN ('HEALTHY','MILD','MODERATE','SEVERE')),
  confidence REAL,
  recommendation TEXT,
  photo_url TEXT,
  detected_at TEXT DEFAULT (datetime('now'))
);

-- ============================================================
-- TRACEABILITY LEDGER (HASH-CHAIN)
-- ============================================================
CREATE TABLE IF NOT EXISTS traceability_blocks (
  id TEXT PRIMARY KEY,
  block_index INTEGER NOT NULL,
  batch_id TEXT NOT NULL,
  event_type TEXT NOT NULL,  -- HARVEST, GRADED, PICKUP, DELIVERED, etc.
  data TEXT NOT NULL,        -- JSON payload
  prev_hash TEXT NOT NULL,
  current_hash TEXT NOT NULL,
  created_by TEXT REFERENCES users(id),
  created_at TEXT DEFAULT (datetime('now'))
);

-- ============================================================
-- WEATHER CACHE
-- ============================================================
CREATE TABLE IF NOT EXISTS weather_cache (
  id TEXT PRIMARY KEY,
  location_key TEXT UNIQUE NOT NULL,
  province TEXT,
  district TEXT,
  latitude REAL,
  longitude REAL,
  data TEXT NOT NULL, -- JSON weather data
  cached_at TEXT DEFAULT (datetime('now')),
  expires_at TEXT NOT NULL
);

-- ============================================================
-- NOTIFICATIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  data TEXT, -- JSON
  is_read INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);

-- ============================================================
-- FINTECH CREDIT SCORES (VIEW)
-- ============================================================
CREATE TABLE IF NOT EXISTS credit_assessments (
  id TEXT PRIMARY KEY,
  farmer_id TEXT NOT NULL REFERENCES users(id),
  assessed_by TEXT REFERENCES users(id),
  total_harvests INTEGER DEFAULT 0,
  successful_harvests INTEGER DEFAULT 0,
  avg_quality_grade TEXT,
  total_volume_ton REAL DEFAULT 0,
  on_time_deliveries INTEGER DEFAULT 0,
  credit_score INTEGER DEFAULT 0,
  risk_level TEXT CHECK(risk_level IN ('LOW','MEDIUM','HIGH')),
  recommended_loan_rp REAL,
  notes TEXT,
  assessed_at TEXT DEFAULT (datetime('now'))
);
