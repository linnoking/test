const CuacaView = {
  async render() {
    const page = document.getElementById('page-content');
    page.innerHTML = `
      <div class="dashboard-header">
        <div>
          <h2><i data-lucide="cloud-sun"></i> Cuaca</h2>
          <p>Prakiraan cuaca 7 hari ke depan untuk wilayah Anda.</p>
        </div>
      </div>

      <div class="card" style="margin-bottom:var(--space-6)">
        <div class="card-header">
          <div class="card-title">Ringkasan</div>
        </div>
        <div id="weather-summary" style="text-align:center;padding:var(--space-6) 0;color:var(--text-muted)">Memuat data cuaca...</div>
      </div>

      <div class="card" style="margin-bottom:var(--space-6)">
        <div class="card-header">
          <div class="card-title">Prakiraan 7 Hari</div>
        </div>
        <div id="weather-days" style="display:flex;gap:var(--space-3);overflow-x:auto;padding:var(--space-2) 0"></div>
      </div>

      <div class="card">
        <div class="card-header">
          <div class="card-title">Detail Harian</div>
        </div>
        <div class="table-wrapper">
          <table class="table">
            <thead>
              <tr>
                <th>Tanggal</th>
                <th>Kondisi</th>
                <th>Suhu</th>
                <th>Kelembaban</th>
                <th>Curah Hujan</th>
                <th>Angin</th>
              </tr>
            </thead>
            <tbody id="weather-table">
              <tr><td colspan="6" style="text-align:center;color:var(--text-muted)">Memuat...</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    `;
    if (typeof lucide !== 'undefined') lucide.createIcons();
    this.loadWeather();
  },

  async loadWeather() {
    try {
      const user = Store.getUser();
      const province = user?.province || 'Jawa Barat';
      const district = user?.district || '';
      const data = await Api.getWeather(province, district);
      const forecast = data.forecast || [];
      const summary = data.summary || {};

      document.getElementById('weather-summary').innerHTML = `
        <div style="font-size:4rem;margin-bottom:var(--space-3)">${UI.getWeatherIcon(forecast[0]?.condition)}</div>
        <div style="font-family:var(--font-display);font-size:3rem;font-weight:700">${forecast[0]?.temp_max || '--'}°C</div>
        <div style="color:var(--text-secondary);font-size:1.125rem;margin-bottom:var(--space-2)">${forecast[0]?.condition || '-'}</div>
        <div style="font-size:0.875rem;color:var(--text-muted)">${province}${district ? ', ' + district : ''}</div>
        <div style="font-size:0.75rem;color:var(--color-primary);margin-top:var(--space-1)">📡 ${data.source || 'Real-time'}</div>
        ${summary.recommendation ? `<div class="alert ${summary.puso_risk ? 'alert-warning' : 'alert-success'}" style="margin-top:var(--space-5);text-align:left">${summary.recommendation}</div>` : ''}
        <div style="display:flex;gap:var(--space-6);justify-content:center;margin-top:var(--space-5);font-size:0.875rem;color:var(--text-secondary)">
          <span>Rata-rata: <strong>${summary.avg_temp || '--'}°C</strong></span>
          <span>Total Hujan: <strong>${summary.total_rainfall || 0} mm</strong></span>
          <span>Risiko Puso: <strong>${summary.puso_risk ? 'YA' : 'TIDAK'}</strong></span>
        </div>
      `;

      document.getElementById('weather-days').innerHTML = forecast.map(day => `
        <div class="weather-day">
          <div class="weather-day-name">${new Date(day.date).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric' })}</div>
          <div class="weather-icon">${UI.getWeatherIcon(day.condition)}</div>
          <div class="weather-temp">${day.temp_max}°C</div>
          <div class="weather-cond">${day.condition}</div>
          <div class="weather-rain">\u2602 ${Math.round(day.rainfall_mm)} mm</div>
        </div>
      `).join('');

      document.getElementById('weather-table').innerHTML = forecast.map(day => `
        <tr>
          <td>${UI.formatDate(day.date)}</td>
          <td>${UI.getWeatherIcon(day.condition)} ${day.condition}</td>
          <td>${day.temp_min}°C - ${day.temp_max}°C</td>
          <td>${day.humidity}%</td>
          <td>${Math.round(day.rainfall_mm)} mm</td>
          <td>${day.wind_speed_kmh} km/h</td>
        </tr>
      `).join('');
    } catch (e) {
      console.error(e);
      UI.toast('Gagal memuat data cuaca', 'error');
    }
  }
};
