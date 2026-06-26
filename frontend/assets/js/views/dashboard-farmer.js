const DashboardFarmer = {
  async render(page, user) {
    const greeting = `Selamat datang, ${user.full_name || user.username}!`;
    page.innerHTML = `
      <div class="dashboard-header">
        <div>
          <h2>${greeting}</h2>
          <p>Berikut ringkasan aktivitas pertanian Anda hari ini.</p>
        </div>
      </div>

      <div class="grid-stats" id="farmer-stats">
        <div class="stat-card">
          <div class="stat-card-header">
            <div class="stat-card-icon"><i data-lucide="map-pin"></i></div>
          </div>
          <div class="stat-value" id="stat-lahan">--</div>
          <div class="stat-label">Total Lahan</div>
        </div>
        <div class="stat-card accent">
          <div class="stat-card-header">
            <div class="stat-card-icon"><i data-lucide="sprout"></i></div>
          </div>
          <div class="stat-value" id="stat-panen-aktif">--</div>
          <div class="stat-label">Panen Aktif</div>
        </div>
        <div class="stat-card purple">
          <div class="stat-card-header">
            <div class="stat-card-icon"><i data-lucide="trending-up"></i></div>
          </div>
          <div class="stat-value" id="stat-prediksi-harga">--</div>
          <div class="stat-label">Prediksi Harga Rata-rata</div>
        </div>
      </div>

      <div class="grid-main" style="margin-top:var(--space-6)">
        <div class="card">
          <div class="card-header">
            <div class="card-title">Panen Terbaru</div>
          </div>
          <div class="table-wrapper">
            <table class="table">
              <thead>
                <tr>
                  <th>Komoditas</th>
                  <th>Lahan</th>
                  <th>Volume</th>
                  <th>Status</th>
                  <th>Tanggal</th>
                </tr>
              </thead>
              <tbody id="farmer-harvests">
                <tr><td colspan="5" style="text-align:center;color:var(--text-muted)">Memuat data...</td></tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="card" id="weather-card">
          <div class="card-header">
            <div class="card-title">Cuaca Hari Ini</div>
          </div>
          <div id="weather-content" style="text-align:center;color:var(--text-muted);padding:var(--space-6) 0">Memuat cuaca...</div>
        </div>
      </div>
    `;

    if (typeof lucide !== 'undefined') lucide.createIcons();

    this.loadStats();
    this.loadHarvests();
    this.loadWeather(user);
  },

  async loadStats() {
    try {
      const [stats, farmsResult] = await Promise.all([
        Api.getHarvestStats(),
        Api.getFarms()
      ]);
      const farms = Array.isArray(farmsResult) ? farmsResult : [];
      document.getElementById('stat-lahan').textContent = UI.formatNumber(farms.length);
      const activeHarvests = (stats.GROWING || 0) + (stats.READY || 0);
      document.getElementById('stat-panen-aktif').textContent = UI.formatNumber(activeHarvests);
      document.getElementById('stat-prediksi-harga').textContent = stats.total_estimated_ton
        ? `${UI.formatTon(stats.total_estimated_ton)}`
        : '-';
    } catch (e) {
      console.error('Failed to load farmer stats:', e);
    }
  },

  async loadHarvests() {
    try {
      const harvests = await Api.getHarvests();
      const tbody = document.getElementById('farmer-harvests');
      const list = Array.isArray(harvests) ? harvests : [];
      if (!list.length) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--text-muted)">Belum ada panen</td></tr>';
        return;
      }
      tbody.innerHTML = list.slice(0, 5).map(h => `
        <tr>
          <td><span class="commodity-tag commodity-${(h.commodity || '').replace(/\s/g, '')}">${h.commodity || '-'}</span></td>
          <td>${h.farm_name || '-'}</td>
          <td>${UI.formatTon(h.estimated_volume_ton)}</td>
          <td>${UI.setStatusBadge(h.status)}</td>
          <td>${UI.formatDate(h.created_at)}</td>
        </tr>
      `).join('');
    } catch (e) {
      console.error('Failed to load harvests:', e);
    }
  },

  async loadWeather(user) {
    try {
      const province = user.province || 'Jawa Barat';
      const district = user.district || '';
      const data = await Api.getWeather(province, district);
      const forecast = data.forecast || [];
      const summary = data.summary || {};

      let forecastHtml = '';
      if (forecast.length) {
        forecastHtml = `
          <div style="margin-top:var(--space-5)">
            <div style="font-size:0.8125rem;color:var(--text-muted);margin-bottom:var(--space-3)">Prakiraan 5 Hari</div>
            <div style="display:flex;gap:var(--space-2);overflow-x:auto;padding-bottom:var(--space-2)">
              ${forecast.slice(0, 5).map(f => `
                <div class="weather-day">
                  <div class="weather-day-name">${new Date(f.date).toLocaleDateString('id-ID', { weekday: 'short' })}</div>
                  <div class="weather-icon">${UI.getWeatherIcon(f.condition)}</div>
                  <div class="weather-temp">${f.temp_max}°C</div>
                  <div class="weather-cond">${f.condition || '-'}</div>
                  <div class="weather-rain">\u2602 ${Math.round(f.rainfall_mm)} mm</div>
                </div>
              `).join('')}
            </div>
          </div>
        `;
      }

      const current = forecast[0] || {};
      document.getElementById('weather-content').innerHTML = `
        <div style="font-size:3rem;margin-bottom:var(--space-2)">${UI.getWeatherIcon(current.condition)}</div>
        <div style="font-family:var(--font-display);font-size:2.5rem;font-weight:700">${current.temp_max || '--'}°C</div>
        <div style="color:var(--text-secondary);margin-bottom:var(--space-2)">${current.condition || '-'}</div>
        <div style="font-size:0.8125rem;color:var(--text-muted)">Kelembaban: ${current.humidity || '--'}% | Angin: ${current.wind_speed_kmh || '--'} km/h</div>
        <div style="font-size:0.7rem;color:var(--color-primary);margin-top:var(--space-1)">📡 ${data.source || 'Real-time'}</div>
        ${summary.recommendation ? `<div class="alert ${summary.puso_risk ? 'alert-warning' : 'alert-success'}" style="margin-top:var(--space-4);text-align:left;font-size:0.8125rem">${summary.recommendation}</div>` : ''}
        ${forecastHtml}
      `;
      if (typeof lucide !== 'undefined') lucide.createIcons();
    } catch (e) {
      console.error('Failed to load weather:', e);
      document.getElementById('weather-content').innerHTML = '<div style="color:var(--text-muted);padding:var(--space-6) 0">Gagal memuat data cuaca</div>';
    }
  }
};
