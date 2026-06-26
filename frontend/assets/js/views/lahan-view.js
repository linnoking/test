const LahanView = {
  async render() {
    const page = document.getElementById('page-content');
    page.innerHTML = `
      <div class="dashboard-header">
        <div>
          <h2><i data-lucide="sprout"></i> Lahan & Tanam</h2>
          <p>Kelola data lahan dan pantau status tanaman Anda.</p>
        </div>
        <button class="btn btn-primary" id="btn-add-farm"><i data-lucide="plus"></i> Tambah Lahan</button>
      </div>

      <div class="grid-stats" id="farm-stats">
        <div class="stat-card">
          <div class="stat-card-header"><div class="stat-card-icon"><i data-lucide="map-pin"></i></div></div>
          <div class="stat-value" id="stat-total-farms">--</div>
          <div class="stat-label">Total Lahan</div>
        </div>
        <div class="stat-card accent">
          <div class="stat-card-header"><div class="stat-card-icon"><i data-lucide="maximize"></i></div></div>
          <div class="stat-value" id="stat-total-area">--</div>
          <div class="stat-label">Total Luas (ha)</div>
        </div>
        <div class="stat-card purple">
          <div class="stat-card-header"><div class="stat-card-icon"><i data-lucide="wheat"></i></div></div>
          <div class="stat-value" id="stat-commodities">--</div>
          <div class="stat-label">Jenis Komoditas</div>
        </div>
      </div>

      <div class="card" style="margin-top:var(--space-6)">
        <div class="card-header">
          <div class="card-title">Daftar Lahan</div>
        </div>
        <div class="table-wrapper">
          <table class="table">
            <thead>
              <tr>
                <th>Nama Lahan</th>
                <th>Komoditas</th>
                <th>Luas (ha)</th>
                <th>Lokasi</th>
                <th>Tanggal Tanam</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody id="farm-list">
              <tr><td colspan="6" style="text-align:center;color:var(--text-muted)">Memuat data...</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="card" style="margin-top:var(--space-6)">
        <div class="card-header">
          <div class="card-title">Peta Lahan</div>
        </div>
        <div id="farm-map-container" class="map-container"></div>
      </div>
    `;
    if (typeof lucide !== 'undefined') lucide.createIcons();

    this.loadFarms();

    document.getElementById('btn-add-farm').addEventListener('click', () => this.showAddFarmModal());
  },

  async loadFarms() {
    try {
      const farms = await Api.getFarms();
      const harvests = await Api.getHarvests();

      const farmArr = Array.isArray(farms) ? farms : [];
      const harvestArr = Array.isArray(harvests) ? harvests : [];

      document.getElementById('stat-total-farms').textContent = farmArr.length;
      const totalArea = farmArr.reduce((s, f) => s + (f.area_ha || 0), 0);
      document.getElementById('stat-total-area').textContent = totalArea.toFixed(1);
      const commodities = [...new Set(farmArr.map(f => f.commodity))];
      document.getElementById('stat-commodities').textContent = commodities.length;

      const tbody = document.getElementById('farm-list');
      if (!farmArr.length) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:var(--text-muted)">Belum ada data lahan</td></tr>';
        return;
      }
      tbody.innerHTML = farmArr.map(f => {
        const harvest = harvestArr.find(h => h.farm_id === f.id);
        const status = harvest ? harvest.status : 'TANAM_BELUM';
        return `
          <tr>
            <td>${f.name || '-'}</td>
            <td><span class="commodity-tag commodity-${(f.commodity || '').replace(/\s/g, '')}">${f.commodity || '-'}</span></td>
            <td>${f.area_ha || '-'}</td>
            <td>${f.district || f.province || '-'}</td>
            <td>${harvest ? UI.formatDate(harvest.plant_date) : '-'}</td>
            <td>${UI.setStatusBadge(status)}</td>
          </tr>
        `;
      }).join('');

      if (typeof L !== 'undefined') this.renderMap(farmArr);
    } catch (e) {
      console.error(e);
    }
  },

  renderMap(farms) {
    const container = document.getElementById('farm-map-container');
    if (!container) return;
    container.innerHTML = '<div id="farm-leaf" style="width:100%;height:100%"></div>';
    setTimeout(() => {
      const map = L.map('farm-leaf').setView([-6.9, 107.6], 8);
      L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; OSM &copy; CARTO', maxZoom: 19
      }).addTo(map);
      const markers = [];
      const colors = { 'Padi': '#FFD32A', 'Jagung': '#FF8C42', 'Cabai Merah': '#FF4757', 'Apel': '#00C896', 'Bawang Merah': '#6C63FF', 'Tomat': '#FF4757', 'Kentang': '#FF8C42' };
      farms.forEach(f => {
        if (!f.latitude || !f.longitude) return;
        const color = colors[f.commodity] || '#00C896';
        const m = L.circleMarker([f.latitude, f.longitude], {
          radius: Math.max(8, (f.area_ha || 1) * 2), fillColor: color, color: '#fff', weight: 2, fillOpacity: 0.7
        }).addTo(map);
        m.bindPopup(`<b>${f.name}</b><br>${f.commodity}<br>${f.area_ha} ha<br>${f.district || '-'}`);
        markers.push(m);
      });
      if (markers.length) map.fitBounds(L.featureGroup(markers).getBounds().pad(0.1));
      setTimeout(() => map.invalidateSize(), 100);
    }, 200);
  },

  showAddFarmModal() {
    UI.openModal(`
      <h3 style="margin-bottom:var(--space-5)">Tambah Lahan Baru</h3>
      <form id="add-farm-form">
        <div class="form-group">
          <label class="form-label">Nama Lahan <span class="required">*</span></label>
          <input type="text" id="farm-name" class="form-input" required />
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Komoditas <span class="required">*</span></label>
            <select id="farm-commodity" class="form-select" required>
              <option value="Padi">Padi</option>
              <option value="Jagung">Jagung</option>
              <option value="Cabai Merah">Cabai Merah</option>
              <option value="Apel">Apel</option>
              <option value="Bawang Merah">Bawang Merah</option>
              <option value="Tomat">Tomat</option>
              <option value="Kentang">Kentang</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Luas (ha) <span class="required">*</span></label>
            <input type="number" id="farm-area" class="form-input" min="0.1" step="0.1" required />
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Latitude <span class="required">*</span></label>
            <input type="number" id="farm-lat" class="form-input" step="any" required />
          </div>
          <div class="form-group">
            <label class="form-label">Longitude <span class="required">*</span></label>
            <input type="number" id="farm-lng" class="form-input" step="any" required />
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Provinsi</label>
            <input type="text" id="farm-province" class="form-input" />
          </div>
          <div class="form-group">
            <label class="form-label">Kabupaten</label>
            <input type="text" id="farm-district" class="form-input" />
          </div>
        </div>
        <button type="submit" class="btn btn-primary w-full" style="margin-top:var(--space-4)"><i data-lucide="save"></i> Simpan Lahan</button>
      </form>
    `);
    if (typeof lucide !== 'undefined') lucide.createIcons();
    document.getElementById('add-farm-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await Api.createFarm({
          name: document.getElementById('farm-name').value,
          commodity: document.getElementById('farm-commodity').value,
          area_ha: parseFloat(document.getElementById('farm-area').value),
          latitude: parseFloat(document.getElementById('farm-lat').value),
          longitude: parseFloat(document.getElementById('farm-lng').value),
          province: document.getElementById('farm-province').value || null,
          district: document.getElementById('farm-district').value || null
        });
        UI.closeModal();
        UI.toast('Lahan berhasil ditambahkan!', 'success');
        this.loadFarms();
      } catch (err) {
        UI.toast('Gagal menambahkan lahan: ' + err.message, 'error');
      }
    });
  }
};
