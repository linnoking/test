# AgriChain — Spesifikasi Sistem

**Platform Rantai Pasok Pertanian Cerdas**

Versi: 1.1 | Terakhir diperbarui: 25 Juni 2026

---

## Daftar Isi

1. [Ringkasan Eksekutif](#1-ringkasan-eksekutif)
2. [Arsitektur Sistem](#2-arsitektur-sistem)
3. [Modul Inti (MVP)](#3-modul-inti-mvp)
4. [Modul Pendukung](#4-modul-pendukung)
5. [Skema Data](#5-skema-data)
6. [Desain API](#6-desain-api)
7. [Non-Functional Requirements](#7-non-functional-requirements)
8. [Glossary / Daftar Istilah](#8-glossary--daftar-istilah)
9. [Roadmap Pengembangan](#9-roadmap-pengembangan)

---

## 1. Ringkasan Eksekutif

### 1.1 Latar Belakang & Problem Statement

Indonesia menghadapi krisis food loss & waste yang signifikan dan berdampak luas terhadap ketahanan pangan nasional.

**Data Kuantitatif:**

| Metrik | Nilai | Sumber |
|--------|-------|--------|
| Total food loss & waste/tahun | 23–48 juta ton | FAO / Bappenas |
| Rata-rata per kapita | 115–184 kg/tahun | — |
| Kerugian ekonomi/tahun | Rp213–551 triliun (4–5% GDP) | BPS / World Bank |
| Kehilangan di tahap produksi | 7–12,3 juta ton/tahun | — |
| Kehilangan pascapanen/penyimpanan | 6,1–9,9 juta ton/tahun | — |

**Insight kritis:** Sumber masalah terbesar berada di **hulu** (logistik & koordinasi panen), bukan semata di rumah tangga. Kehilangan di tahap produksi dan pascapanen mencapai **13–22 juta ton/tahun** — setara 56–66% dari total food loss nasional.

**Konteks Regional & Nasional:**

| Aspek | Keterangan |
|-------|------------|
| Perbandingan ASEAN | Indonesia memiliki rasio food loss tertinggi di ASEAN (~4,5%), dibanding Thailand (3,2%) dan Vietnam (2,8%) |
| Target RPJMN 2024–2029 | Pengurangan food loss sebesar 30% dari baseline 2023 |
| SDGs Target 12.3 | Pengurangan limbah makanan per kapita global 50% pada 2030 |
| Potensi penghematan | Jika food loss turun 30%, Indonesia berpotensi menghemat Rp64–165 triliun/tahun |

**Permasalahan Spesifik di Hulu:**

1. **Koordinasi Panen** — Petani tidak memiliki visibilitas terhadap demand pasar, sehingga panen tidak tepat waktu
2. **Logistik Pascapanen** — Rute pengumpulan armada tidak teroptimasi, menyebabkan keterlambatan dan kerusakan
3. **Informasi Harga** — Fluktuasi harga tidak terprediksi, petani sering menjual saat harga jatuh
4. **Kualitas Tidak Terukur** — Tidak ada standarisasi grading, menyulitkan pricing yang adil

AgriChain hadir sebagai platform rantai pasok pertanian cerdas yang menghubungkan seluruh stakeholder dalam satu ekosistem terintegrasi.

### 1.2 Target Pengguna

| Peran | Kebutuhan Utama | Akses |
|-------|-----------------|-------|
| **Petani** | Input data lahan/tanam, pantau prediksi harga, konfirmasi pre-order, unggah foto panen | Full CRUD |
| **Pembeli/Koperasi** | Input demand, pantau peta sebaran prediksi panen, pelacakan distribusi batch | Full CRUD |
| **Dinas Pertanian** | Monitoring data agregat regional, tren harga, analisis risiko gagal panen | Read-Only |
| **Mitra Fintech** | Akses skor kelayakan kredit petani berdasarkan riwayat produksi | Read-Only (persetujuan pengguna) |
| **Admin/Panitia** | Manajemen validasi data master, resolusi dispute grading kualitas | Full Akses |

### 1.3 Fitur Utama

| No | Fitur | Prioritas | Modul |
|----|-------|-----------|-------|
| 1 | Autentikasi multi-role + RBAC | MVP | A |
| 2 | Prediksi harga & heatmap komoditas | MVP | B |
| 3 | Matching demand-supply + pre-order | MVP | C |
| 4 | Optimasi rute pengumpulan armada | MVP | D |
| 5 | Quality grading via computer vision | Phase 2 | E |
| 6 | Deteksi penyakit tanaman | Phase 3 | F |
| 7 | Traceability ledger (hash-chain) | Phase 2 | G |
| 8 | Integrasi data cuaca BMKG | Phase 2 | H |

---

## 2. Arsitektur Sistem

### 2.1 Layer Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                    PRESENTATION LAYER                           │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐            │
│  │ Web Client  │  │Mobile Client│  │  QR Scanner │            │
│  │ (HTML/CSS/JS)│  │  (Future)   │  │  (Konsumen) │            │
│  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘            │
├─────────┼────────────────┼────────────────┼────────────────────┤
│         └────────────────┼────────────────┘                    │
│                    ┌─────▼─────┐                                │
│                    │ API Gateway│                                │
│                    │ (Express)  │                                │
│                    └─────┬─────┘                                │
├──────────────────────────┼──────────────────────────────────────┤
│                    AUTH LAYER                                   │
│              ┌───────────▼───────────┐                          │
│              │  JWT + RBAC Middleware │                          │
│              │  authenticate/authorize│                          │
│              └───────────┬───────────┘                          │
├──────────────────────────┼──────────────────────────────────────┤
│                  BUSINESS LOGIC LAYER                           │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐          │
│  │Forecast  │ │Matching  │ │ Routing  │ │Grading   │          │
│  │(B)       │ │(C)       │ │(D)       │ │(E)       │          │
│  └────┬─────┘ └────┬─────┘ └────┬─────┘ └────┬─────┘          │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐                       │
│  │Disease   │ │Traceab.  │ │ Weather  │                       │
│  │(F)       │ │(G)       │ │(H)       │                       │
│  └────┬─────┘ └────┬─────┘ └────┬─────┘                       │
├───────┼─────────────┼────────────┼─────────────────────────────┤
│                    DATA LAYER                                   │
│  ┌──────────────────────────────────────┐                      │
│  │         NeDB (Embedded DB)           │                      │
│  │  users | farms | harvests | prices   │                      │
│  │  demands | matches | traceability    │                      │
│  │  weather | quality | disease | etc   │                      │
│  └──────────────────────────────────────┘                      │
├─────────────────────────────────────────────────────────────────┤
│                  EXTERNAL SERVICES                              │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐                       │
│  │BMKG API  │ │TensorFlow│ │Chart.js  │                       │
│  │(Weather) │ │.js (CV)  │ │(Charts)  │                       │
│  └──────────┘ └──────────┘ └──────────┘                       │
└─────────────────────────────────────────────────────────────────┘
```

### 2.2 Dependency Graph Antar Modul

```
                    ┌─────────────┐
                    │  A (Auth)   │
                    │  Foundation │
                    └──────┬──────┘
                           │
           ┌───────────────┼───────────────┐
           │               │               │
    ┌──────▼──────┐ ┌──────▼──────┐ ┌──────▼──────┐
    │ B (Forecast)│ │E (Grading)  │ │F (Disease)  │
    │ Prediksi    │ │ Kualitas    │ │ Deteksi     │
    └──┬───┬──────┘ └──┬───┬──────┘ └──────┬──────┘
       │   │           │   │               │
       │   │     ┌─────┘   │               │
       │   │     │         │        ┌──────▼──────┐
       │   ▼     ▼         ▼        │  G (Ledger) │
       │ ┌──────────┐ ┌──────────┐  │  Hash-Chain │
       │ │C (Match) │ │D (Route) │  └─────────────┘
       │ │Pre-Order │ │Optimasi  │        ▲
       │ └────┬─────┘ └──────────┘        │
       │      │                           │
       └──────┴───────────────────────────┘
                    │
             ┌──────▼──────┐
             │ H (Weather) │
             │ BMKG API    │
             └─────────────┘
```

**Keterangan dependensi:**

| Dependency | Keterangan | Alasan |
|------------|------------|--------|
| **A → semua** | Autentikasi sebagai fondasi | Semua modul memerlukan identitas pengguna |
| **H → B** | Weather → Forecasting | Data cuaca (curah hujan, suhu) menjadi parameter penyesuai prediksi volume panen dan harga |
| **B → C** | Forecasting → Matching | Prediksi volume panen menjadi input untuk mencocokkan demand pembeli |
| **B → D** | Forecasting → Routing | Estimasi volume panen per wilayah menentukan klaster dan prioritas rute pengumpulan |
| **E → C** | Grading → Matching | Hasil quality grading mempengaruhi scoring harga pada matching (Grade A = premium) |
| **E → G** | Grading → Ledger | Setiap hasil grading tercatat di ledger sebagai blok baru |
| **C → G** | Matching → Ledger | Setiap transaksi pre-order tercatat di ledger sebagai audit trail |
| **F → G** | Disease → Ledger | Hasil deteksi penyakit tercatat untuk traceabilitas kesehatan tanaman |

### 2.3 Data Flow Diagram

```
[PETANI]                    [SISTEM]                    [PEMBELI]
   │                           │                           │
   │  1. Input Lahan/Tanam     │                           │
   │──────────────────────────►│                           │
   │                           │  2. Hitung Estimasi Panen │
   │                           │  (B: Forecasting)         │
   │                           │                           │
   │  3. Konfirmasi Panen      │                           │
   │──────────────────────────►│                           │
   │                           │  4. Update Heatmap        │
   │                           │                           │
   │                           │  5. Input Demand          │
   │                           │◄──────────────────────────│
   │                           │                           │
   │                           │  6. Jalankan Matching (C) │
   │                           │  Score = w1* lokasi +     │
   │                           │  w2*volume + w3*harga     │
   │                           │                           │
   │  7. Notifikasi Match      │  8. Notifikasi Match      │
   │◄──────────────────────────│──────────────────────────►│
   │                           │                           │
   │  9. Konfirmasi            │  10. Konfirmasi           │
   │──────────────────────────►│◄──────────────────────────│
   │                           │                           │
   │                           │  11. Buat Batch Ledger    │
   │                           │  (G: Traceability)        │
   │                           │                           │
   │                           │  12. Optimasi Rute (D)    │
   │                           │  K-Means + NN-TSP         │
   │                           │                           │
   │  13. Unggah Foto          │                           │
   │──────────────────────────►│  14. Quality Grading (E)  │
   │                           │                           │
   │                           │  15. QR Code → Konsumen   │
   │                           │──────────────────────────►│
```

---

## 3. Modul Inti (MVP)

### 3.1 [A] Multi-Role & Autentikasi

**Status:** Terimplementasi

**Deskripsi:** Fondasi keamanan seluruh sistem. Mengelola autentikasi pengguna dan pembatasan hak akses berdasarkan peran.

**Fitur:**
- Autentikasi berbasis token JWT (expiry 24 jam)
- Role-Based Access Control (RBAC) pada level endpoint API
- 5 role: `petani`, `pembeli`, `dinas`, `fintech`, `admin`
- Enkripsi password dengan bcrypt
- Notifikasi in-app untuk komunikasi antar peran

**Mekanisme Keamanan:**
```
Request → JWT Validation → Role Check → Endpoint Handler
              │                  │
              │                  └── authorize('petani', 'admin')
              └── authenticate → req.user = decoded payload
```

**Endpoint:**

| Method | Endpoint | Role | Deskripsi |
|--------|----------|------|-----------|
| POST | `/api/auth/login` | Public | Login, terima token JWT |
| GET | `/api/auth/me` | All | Dapatkan profil user + unread notif |
| GET | `/api/auth/notifications` | All | Daftar notifikasi terbaru |
| PUT | `/api/auth/notifications/read` | All | Tandai semua notif sudah dibaca |

**RBAC Matrix:**

| Endpoint | petani | pembeli | dinas | fintech | admin |
|----------|--------|---------|-------|---------|-------|
| `/api/farms` (POST) | ✅ | ❌ | ❌ | ❌ | ✅ |
| `/api/harvest` (POST) | ✅ | ❌ | ❌ | ❌ | ✅ |
| `/api/matching/demands` (POST) | ❌ | ✅ | ❌ | ❌ | ✅ |
| `/api/routing/optimize` (POST) | ❌ | ✅ | ✅ | ❌ | ✅ |
| `/api/grading` (POST) | ✅ | ❌ | ❌ | ❌ | ✅ |
| `/api/disease` (POST) | ✅ | ❌ | ❌ | ❌ | ✅ |
| `/api/fintech/credit` (GET) | ❌ | ❌ | ❌ | ✅ | ✅ |
| `/api/admin/dashboard` (GET) | ❌ | ❌ | ❌ | ❌ | ✅ |

---

### 3.2 [B] Harvest Forecasting & Price Prediction

**Status:** Terimplementasi

**Deskripsi:** Modul prediksi volume panen dan harga komoditas menggunakan metode statistik sederhana yang dijalankan di backend.

**Input:**
- Tanggal penanaman (`plant_date`)
- Jenis komoditas (`commodity`)
- Luas lahan (`area_ha`) dari data farm
- Titik koordinat lokasi (`latitude`, `longitude`)

**Metode Komputasi:**

1. **Estimasi Volume Panen:**
   ```
   volume = area_ha × yield_per_hectare[commodity]
   harvest_date = plant_date + growth_days[commodity]
   ```

2. **Prediksi Harga (Exponential Smoothing):**
   ```
   α = 0.3 (smoothing factor)
   S₁ = P₁
   Sₜ = α × Pₜ + (1 - α) × Sₜ₋₁
   forecast = Sₙ + trend × weeks_forward
   ```

3. **Trend Direction:**
   ```
   trend = (avg_7hari_terakhir - avg_7hari_awal) / 7
   if trend > 50  → "naik"
   if trend < -50 → "turun"
   else           → "stabil"
   ```

**Output:**
- Heatmap sebaran komoditas (Leaflet.js)
- Grafik tren harga berkala 1–4 minggu ke depan (Chart.js)
- Confidence level per prediksi

**Endpoint:**

| Method | Endpoint | Role | Deskripsi |
|--------|----------|------|-----------|
| GET | `/api/harvest/forecast/price` | All | Prediksi harga komoditas |
| GET | `/api/harvest/heatmap/data` | All | Data heatmap panen |
| GET | `/api/harvest/stats/aggregate` | All | Statistik agregat panen |

**Struktur Response Forecast:**
```json
{
  "commodity": "Padi",
  "history": { "dates": [...], "prices": [...], "smoothed": [...] },
  "forecast": [
    { "date": "2026-07-01", "week": 1, "predicted_price": 12500, "confidence": 0.82 },
    ...
  ],
  "stats": { "current": 12000, "average": 11500, "min": 9800, "max": 14200 },
  "trend_direction": "naik"
}
```

---

### 3.3 [C] Matching & Pre-Order Engine

**Status:** Terimplementasi

**Deskripsi:** Sistem pencocokan otomatis antara permintaan pembeli (demand) dan ketersediaan panen petani (supply).

**Proses:**
1. Pembeli mempublikasikan entri demand
2. Sistem mencari kandidat panen dengan komoditas serupa
3. Menghitung skor kecocokan untuk setiap kandidat
4. Merekomendasikan top-5 kandidat dengan skor tertinggi
5. Mengirim notifikasi konfirmasi ke kedua belah pihak

**Formula Skor:**
```
Score = w₁ × Kedekatan_Lokasi + w₂ × Kesesuaian_Volume + w₃ × Kesesuaian_Harga

Kedekatan_Lokasi  = max(0, 1 - distance_km / 500)
Kesesuaian_Volume = min(1, harvest_volume / demand_volume)
Kesesuaian_Harga  = 0.85 (simplified untuk MVP)

Bobot: w₁ = 0.40, w₂ = 0.35, w₃ = 0.25
```

**Alur Konfirmasi:**
```
Pembeli buat demand → Auto-match → Kandidat dikirim
                                        │
                              Petani konfirmasi ←──┐
                                        │          │
                              Pembeli konfirmasi ──┘
                                        │
                              Status = ACCEPTED
                              Demand = CONFIRMED
```

**Endpoint:**

| Method | Endpoint | Role | Deskripsi |
|--------|----------|------|-----------|
| GET | `/api/matching/demands` | pembeli, admin | Daftar demand |
| POST | `/api/matching/demands` | pembeli, admin | Buat demand baru + auto-match |
| GET | `/api/matching/run/:demand_id` | All | Jalankan manual matching |
| GET | `/api/matching/matches` | All | Daftar match |
| POST | `/api/matching/confirm/:match_id` | petani, pembeli | Konfirmasi match |

---

### 3.4 [D] Route Optimization

**Status:** Terimplementasi

**Deskripsi:** Optimasi rute pengumpulan armada kolektor dari beberapa titik panen menggunakan clustering geografis dan heuristik TSP.

**Algoritma:**

1. **Clustering (K-Means):**
   ```
   Input: titik-titik panen (lat, lng), k klaster
   Output: pengelompokan titik per klaster
   Max iterasi: 100
   ```

2. **Route Per-Klaster (Nearest-Neighbor TSP):**
   ```
   Mulai dari titik pertama (cluster centroid)
   Selalu kunjungi titik terdekat yang belum dikunjungi
   Ulangi sampai semua titik terlayani
   ```

3. **Output per Klaster:**
   - Urutan titik penjemputan
   - Total jarak tempuh (km)
   - Total volume yang diangkut (ton)

**Visualisasi:**
- Peta interaktif Leaflet.js dengan warna berbeda per klaster
- Pola garis menunjukkan urutan perjalanan

**Endpoint:**

| Method | Endpoint | Role | Deskripsi |
|--------|----------|------|-----------|
| POST | `/api/routing/optimize` | pembeli, dinas, admin | Jalankan optimasi rute |
| GET | `/api/routing/sessions` | All | Riwayat sesi optimasi |

**Parameter:**
```json
{
  "k": 3,           // Jumlah klaster (default: 3)
  "name": "Rute Juni"  // Label sesi (opsional)
}
```

---

## 4. Modul Pendukung

### 4.1 [E] Quality Grading (Computer Vision)

**Status:** MVP (Canvas API) → Lanjutan (TensorFlow.js)

**Deskripsi:** Evaluasi kualitas produk pertanian menggunakan analisis citra.

**Fase MVP (Terimplementasi):**
- Analisis piksel via Canvas API
- Identifikasi dominasi warna
- Estimasi dimensi fisik objek
- Output: Grade A, B, atau C

**Fase Lanjutan (Roadmap):**
- Eksekusi model TensorFlow.js di sisi klien
- Arsitektur: MobileNetV2 fine-tuned
- Training dataset: citra produk pertanian berlabel

**Endpoint:**

| Method | Endpoint | Role | Deskripsi |
|--------|----------|------|-----------|
| POST | `/api/grading` | petani, admin | Submit hasil grading |
| GET | `/api/grading` | All | Daftar riwayat grading |

---

### 4.2 [F] Disease Detection

**Status:** Prototype (Backend endpoint tersedia)

**Deskripsi:** Deteksi dini penyakit tanaman melalui analisis foto daun sebelum masa panen.

**Cara Kerja:**
1. Petani unggah foto daun tanaman
2. Model computer vision menganalisis anomali fisik
3. Output: nama penyakit, tingkat keparahan, rekomendasi

**Dataset:** Publik penyakit tanaman (PlantVillage, PlantDoc)

**Endpoint:**

| Method | Endpoint | Role | Deskripsi |
|--------|----------|------|-----------|
| POST | `/api/disease` | petani, admin | Submit hasil deteksi |
| GET | `/api/disease` | All | Daftar riwayat deteksi |

---

### 4.3 [G] Traceability Ledger (Hash-Chain)

**Status:** Terimplementasi

**Deskripsi:** Pencatatan silsilah distribusi batch komoditas menggunakan struktur data terantai (append-only ledger).

**Mekanisme Hash-Chain:**
```
Genesis Hash: 0000...0000 (64 karakter)

Block N:
  prev_hash = Block(N-1).current_hash
  current_hash = SHA256(JSON(data) + prev_hash + timestamp)
```

**Jenis Event:**
| Event | Deskripsi |
|-------|-----------|
| `HARVEST` | Panen selesai, batch dibuat |
| `GRADING` | Hasil quality grading |
| `TRANSFER` | Perpindahan kepemilikan |
| `DELIVERY` | Pengiriman ke lokasi tujuan |
| `RECEIVED` | Diterima oleh pembeli |

**Validasi:**
```
Setiap manipulasi data masa lalu secara otomatis
memutus validitas rantai hash.

Verifikasi:
  is_valid = ALL blocks[i].prev_hash == blocks[i-1].current_hash
```

**Endpoint:**

| Method | Endpoint | Role | Deskripsi |
|--------|----------|------|-----------|
| POST | `/api/traceability/new` | petani, admin | Buat batch baru |
| GET | `/api/traceability/batches` | All | Daftar semua batch |
| GET | `/api/traceability/:batch_id` | All | Lihat rantai blok |
| GET | `/api/traceability/:batch_id/verify` | Public | Verifikasi integritas rantai |
| POST | `/api/traceability/:batch_id/append` | All | Tambah event baru |

**Akses Konsumen:**
- Scan QR code pada kemasan → tampil halaman verifikasi
- Menampilkan seluruh riwayat distribusi batch
- Status validitas rantai hash

---

### 4.4 [H] Weather Integration

**Status:** Terimplementasi (Mock Data)

**Deskripsi:** Sinkronisasi data prakiraan cuaca BMKG untuk parameter penyesuai prediksi panen.

**Data yang Diambil:**
- Curah hujan (mm)
- Suhu minimum/maksimum (°C)
- Kelembapan (%)
- Kecepatan angin (km/h)
- Kondisi cuaca

**Caching:**
- TTL: 6 jam
- Key: `province:district`
- Disimpan di collection `weather`

**Puso Risk Detection:**
```
puso_risk = true jika heavy_days >= 3 (3+ hari hujan lebat)
```

**Rekomendasi Otomatis:**
| Kondisi | Rekomendasi |
|---------|-------------|
| Hujan lebat ≥3 hari | "Segera rencanakan jadwal panen" |
| Cerah ≥5 hari | "Cuaca ideal untuk panen" |
| Normal | "Pantau perkembangan setiap hari" |

**Endpoint:**

| Method | Endpoint | Role | Deskripsi |
|--------|----------|------|-----------|
| GET | `/api/weather` | All | Prakiraan cuaca 7 hari |

---

## 5. Skema Data

### 5.1 Entitas Utama & Relasi

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│    users     │     │    farms    │     │  harvests   │
├─────────────┤     ├─────────────┤     ├─────────────┤
│ id (PK)     │◄────│ farmer_id   │     │ id (PK)     │
│ username    │     │ id (PK)     │◄────│ farm_id     │
│ email       │     │ name        │     │ farmer_id ──┼──► users
│ password_hash│    │ area_ha     │     │ commodity   │
│ role        │     │ commodity   │     │ plant_date  │
│ full_name   │     │ latitude    │     │ est_harvest │
│ province    │     │ longitude   │     │ est_volume  │
│ district    │     │ province    │     │ status      │
│ is_active   │     │ district    │     │ quality     │
└─────────────┘     └─────────────┘     └──────┬──────┘
                                               │
        ┌──────────────────────────────────────┤
        │                                      │
┌───────▼──────┐     ┌─────────────┐     ┌─────▼───────┐
│   demands    │     │   matches   │     │ traceability│
├─────────────┤     ├─────────────┤     ├─────────────┤
│ id (PK)     │◄────│ demand_id   │     │ id (PK)     │
│ buyer_id ───┼──►  │ id (PK)     │     │ batch_id    │
│ commodity   │     │ harvest_id ─┼──►  │ block_index │
│ volume_ton  │     │ farmer_id ──┼──►  │ event_type  │
│ price_offer │     │ buyer_id ───┼──►  │ data        │
│ delivery_lat│     │ score       │     │ prev_hash   │
│ delivery_lng│     │ status      │     │ current_hash│
│ target_date │     │ farmer_conf │     │ created_by  │
│ status      │     │ buyer_conf  │     └─────────────┘
└─────────────┘     └─────────────┘

┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   prices    │     │   weather   │     │   quality   │
├─────────────┤     ├─────────────┤     ├─────────────┤
│ commodity   │     │ location_key│     │ harvest_id  │
│ price_per_kg│     │ province    │     │ farmer_id   │
│ recorded_date    │ district    │     │ grade       │
│ source      │     │ data (JSON) │     │ confidence  │
└─────────────┘     │ expires_at  │     │ method      │
                    └─────────────┘     └─────────────┘

┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   disease   │     │   credits   │     │   routes    │
├─────────────┤     ├─────────────┤     ├─────────────┤
│ farmer_id   │     │ farmer_id   │     │ created_by  │
│ farm_id     │     │ credit_score│     │ name        │
│ disease_name│     │ risk_level  │     │ clusters    │
│ severity    │     │ factors     │     │ total_dist  │
│ confidence  │     │ last_eval   │     └─────────────┘
│ recommendation   └─────────────┘
└─────────────┘
```

### 5.2 Struktur Hash-Chain (Ledger)

```
Block 0 (Genesis):
  batch_id: "BATCH-PAD-1719312000000"
  block_index: 0
  event_type: "HARVEST"
  data: { harvest_id, commodity, farmer_id }
  prev_hash: "0000000000000000000000000000000000000000000000000000000000000000"
  current_hash: SHA256(data + prev_hash + timestamp)

Block 1:
  batch_id: "BATCH-PAD-1719312000000"
  block_index: 1
  event_type: "GRADING"
  data: { grade: "A", confidence: 0.92 }
  prev_hash: Block_0.current_hash
  current_hash: SHA256(data + prev_hash + timestamp)

Block 2:
  batch_id: "BATCH-PAD-1719312000000"
  block_index: 2
  event_type: "TRANSFER"
  data: { from: "farmer_01", to: "koperasi_tani" }
  prev_hash: Block_1.current_hash
  current_hash: SHA256(data + prev_hash + timestamp)
```

---

## 6. Desain API

### 6.1 Endpoint Ringkasan

| Module | Method | Endpoint | Auth | Role |
|--------|--------|----------|------|------|
| **Auth** | POST | `/api/auth/login` | ❌ | Public |
| | GET | `/api/auth/me` | ✅ | All |
| | GET | `/api/auth/notifications` | ✅ | All |
| | PUT | `/api/auth/notifications/read` | ✅ | All |
| **Farms** | GET | `/api/farms` | ✅ | All |
| | POST | `/api/farms` | ✅ | petani, admin |
| | GET | `/api/farms/:id` | ✅ | All |
| **Harvest** | GET | `/api/harvest` | ✅ | All |
| | POST | `/api/harvest` | ✅ | petani, admin |
| | PUT | `/api/harvest/:id` | ✅ | petani, admin |
| | GET | `/api/harvest/forecast/price` | ✅ | All |
| | GET | `/api/harvest/heatmap/data` | ✅ | All |
| | GET | `/api/harvest/stats/aggregate` | ✅ | All |
| **Matching** | GET | `/api/matching/demands` | ✅ | All |
| | POST | `/api/matching/demands` | ✅ | pembeli, admin |
| | GET | `/api/matching/run/:id` | ✅ | All |
| | GET | `/api/matching/matches` | ✅ | All |
| | POST | `/api/matching/confirm/:id` | ✅ | petani, pembeli |
| **Routing** | POST | `/api/routing/optimize` | ✅ | pembeli, dinas, admin |
| | GET | `/api/routing/sessions` | ✅ | All |
| **Grading** | POST | `/api/grading` | ✅ | petani, admin |
| | GET | `/api/grading` | ✅ | All |
| **Disease** | POST | `/api/disease` | ✅ | petani, admin |
| | GET | `/api/disease` | ✅ | All |
| **Traceability** | POST | `/api/traceability/new` | ✅ | petani, admin |
| | GET | `/api/traceability/batches` | ✅ | All |
| | GET | `/api/traceability/:batch_id` | ❌ | Public |
| | GET | `/api/traceability/:batch_id/verify` | ❌ | Public |
| | POST | `/api/traceability/:batch_id/append` | ✅ | All |
| **Weather** | GET | `/api/weather` | ✅ | All |
| **Fintech** | GET | `/api/fintech/credit` | ✅ | fintech, admin |
| | GET | `/api/fintech/credit/:farmer_id` | ✅ | fintech, admin |
| | GET | `/api/fintech/farmers` | ✅ | fintech, admin |
| **Admin** | GET | `/api/admin/dashboard` | ✅ | admin |
| | GET | `/api/admin/users` | ✅ | admin |
| | PUT | `/api/admin/users/:id/toggle` | ✅ | admin |

### 6.2 Response Format

**Sukses:**
```json
{
  "success": true,
  "data": { ... }
}
```

**Error:**
```json
{
  "error": "Pesan error yang jelas"
}
```

**Paginasi (Future):**
```json
{
  "data": [...],
  "total": 150,
  "page": 1,
  "per_page": 20
}
```

---

## 7. Non-Functional Requirements

### 7.1 Keamanan & Enkripsi

| Aspek | Implementasi |
|-------|--------------|
| Password Storage | bcrypt (salt rounds: 10) |
| API Auth | JWT Bearer Token (expiry: 24h) |
| Data Transit | HTTPS (production) |
| CORS | Whitelist origin tertentu |
| RBAC | Middleware `authorize()` per endpoint |
| Input Validation | Server-side validation per field |
| Ledger Integrity | SHA-256 hash-chain |

### 7.2 Caching Strategy

| Data | TTL | Storage | invalidation |
|------|-----|---------|--------------|
| Weather | 6 jam | NeDB `weather` | Expires automatically |
| Price History | Realtime | NeDB `prices` | Append-only |
| Harvest Forecast | On-request | Computed | No cache |

### 7.3 Database

| Aspek | Pilihan |
|-------|---------|
| Engine | NeDB (embedded, file-based) |
| Model | Document-oriented (MongoDB-like API) |
| File Location | `backend/db/*.db` |
| Indexes | Primary keys + foreign keys |
| Backup | File copy `.db` files |

### 7.4 Technology Stack

| Layer | Teknologi |
|-------|-----------|
| **Backend** | Node.js + Express.js |
| **Database** | NeDB (@seald-io/nedb) |
| **Auth** | JWT (jsonwebtoken) + bcryptjs |
| **Frontend** | Vanilla HTML/CSS/JS |
| **Peta** | Leaflet.js |
| **Chart** | Chart.js |
| **QR Code** | qrcode.js |
| **Icons** | Lucide Icons |
| **Font** | Inter + Space Grotesk + JetBrains Mono |
| **CV (Future)** | TensorFlow.js + MobileNetV2 |
| **Dev Tool** | Nodemon |

### 7.5 Deployment

```
Development:
  Backend:  node server.js → localhost:3001
  Frontend: Static file served by Express

Production (Roadmap):
  - Reverse proxy: Nginx
  - Process manager: PM2
  - Database: Upgrade ke PostgreSQL/MongoDB
  - File storage: AWS S3 / Cloudflare R2
  - CDN: Cloudflare
```

### 7.6 Struktur Proyek

```
agrichain/
├── backend/
│   ├── server.js              # Entry point, semua routes
│   ├── middleware/
│   │   └── auth.js            # authenticate & authorize
│   ├── db/
│   │   ├── database.js        # NeDB connection + indexes
│   │   ├── seed.js            # Demo data seeder
│   │   ├── *.db               # Data files
│   │   └── schema.sql         # Referensi skema
│   ├── routes/                # (Future: split routes)
│   │   ├── auth.js
│   │   ├── farms.js
│   │   ├── harvest.js
│   │   ├── matching.js
│   │   ├── traceability.js
│   │   ├── weather.js
│   │   └── extras.js
│   ├── .env                   # Environment variables
│   └── package.json
├── frontend/
│   ├── index.html             # SPA shell
│   └── assets/
│       ├── css/
│       │   ├── main.css
│       │   ├── components.css
│       │   └── pages.css
│       └── js/
│           ├── core/
│           │   ├── config.js
│           │   ├── api.js
│           │   ├── auth.js
│           │   ├── store.js
│           │   ├── router.js
│           │   └── ui.js
│           ├── modules/
│           │   ├── forecast.js
│           │   ├── matching.js
│           │   ├── routing.js
│           │   ├── grading.js
│           │   ├── disease.js
│           │   ├── traceability.js
│           │   └── weather.js
│           ├── views/
│           │   ├── login.js
│           │   ├── dashboard-*.js
│           │   ├── forecast-view.js
│           │   ├── matching-view.js
│           │   ├── routing-view.js
│           │   ├── grading-view.js
│           │   ├── disease-view.js
│           │   └── traceability-view.js
│           └── main.js
└── docs/
    └── SPEK-SISTEM-AGRICHAIN.md
```

---

## 8. Glossary / Daftar Istilah

| Istilah | Definisi |
|---------|----------|
| **Food Loss** | Kehilangan pangan di tahap produksi, pascapanen, hingga distribusi (sebelum sampai konsumen akhir) |
| **Food Waste** | Pemborosan pangan di tingkat ritel, food service, dan rumah tangga (konsumen akhir) |
| **Pre-Order** | Mekanisme pemesanan komoditas pertanian sebelum masa panen tiba, mengikat harga dan volume |
| **Spot Market** | Transaksi jual beli komoditas dengan harga pasar saat ini untuk pengiriman segera |
| **Hash-Chain** | Struktur data kriptografi di mana setiap blok baru berisi hash dari blok sebelumnya, membentuk rantai tak terputus |
| **RBAC** | Role-Based Access Control — mekanisme pembatasan akses berdasarkan peran pengguna |
| **JWT** | JSON Web Token — standar token autentikasi yang ditandatangani secara digital |
| **NeDB** | Database embedded ringan berbasis file, cocok untuk aplikasi skala kecil-menengah |
| **Exponential Smoothing** | Metode statistik untuk meramalkan data time series dengan memberikan bobot eksponensial pada data terbaru |
| **K-Means Clustering** | Algoritma machine learning untuk mengelompokkan data berdasarkan kedekatan titik pusat klaster |
| **Nearest-Neighbor TSP** | Heuristik untuk Travelling Salesman Problem — selalu memilih titik terdekat yang belum dikunjungi |
| **MobileNetV2** | Arsitektur jaringan saraf tiruan ringan untuk klasifikasi citra, dioptimasi untuk perangkat mobile |
| **Canvas API** | API browser untuk manipulasi piksel gambar secara langsung di sisi klien |
| **RPJMN** | Rencana Pembangunan Jangka Menengah Nasional — dokumen perencanaan pembangunan 5 tahunan pemerintah Indonesia |
| **SDGs** | Sustainable Development Goals — 17 tujuan pembangunan berkelanjutan PBB tahun 2030 |
| **Puso** | Kerusakan tanaman padi akibat curah hujan berlebihan selama masa berbunga |
| **BMKG** | Badan Meteorologi, Klimatologi, dan Geofisika — instansi pemerintah yang menyediakan data cuaca nasional |

---

## 9. Roadmap Pengembangan

### Fase 1: MVP (Q3 2026)

| Modul | Fitur Utama | Status |
|-------|-------------|--------|
| A — Auth | Login, RBAC 5 role, JWT | Terimplementasi |
| B — Forecasting | Prediksi harga (exponential smoothing), heatmap panen | Terimplementasi |
| C — Matching | Auto-match demand-supply, skor kecocokan | Terimplementasi |
| D — Routing | K-Means clustering, nearest-neighbor TSP | Terimplementasi |

**Milestone:** Platform dapat digunakan untuk transaksi pre-order dasar antara petani dan pembeli/koperasi.

### Fase 2: Enhanced (Q4 2026)

| Modul | Fitur Utama | Target |
|-------|-------------|--------|
| E — Grading | Quality grading via Canvas API (Grade A/B/C) | 80% akurasi |
| G — Ledger | Hash-chain traceability, QR code verification | Audit trail lengkap |
| H — Weather | Integrasi BMKG API, caching harian, deteksi puso | Real-time weather data |

**Milestone:** Setiap batch komoditas memiliki jejak digital yang dapat diverifikasi konsumen akhir.

### Fase 3: Advanced (Q1 2027)

| Modul | Fitur Utama | Target |
|-------|-------------|--------|
| E — Grading (Advanced) | TensorFlow.js + MobileNetV2 fine-tuned | 90% akurasi |
| F — Disease Detection | Model CV untuk deteksi penyakit daun | 50+ jenis penyakit |
| Mobile Client | Aplikasi Android/iOS untuk petani | Reach 100K petani |

**Milestone:** Ekosistem digital pertanian yang sepenuhnya terintegrasi dari hulu ke hilir.

### Fase 4: Scale (2027+)

| Inisiatif | Deskripsi |
|-----------|-----------|
| Multi-Commodity | Ekspansi ke komoditas hortikultura, perkebunan, dan perikanan |
| Fintech Integration | Skor kredit petani untuk akses pembiayaan |
| Government Integration | Sinkronisasi data dengan Sistem Informasi Pertanian (SIGAT) |
| AI-Powered Analytics | Prediksi permintaan pasar jangka panjang (3-6 bulan) |

---

*Dokumen ini merupakan spesifikasi resmi AgriChain v1.1. Terakhir diperbarui: 25 Juni 2026.*
