const ForecastView = {
  async render() {
    const page = document.getElementById('page-content');
    page.innerHTML = `
      <div class="page-header">
        <h2><i data-lucide="trending-up"></i> Forecast & Heatmap</h2>
        <p class="page-subtitle">Prediksi harga komoditas dan visualisasi spasial</p>
      </div>

      <div class="card" style="margin-bottom:1.5rem;">
        <div style="display:flex;gap:1rem;align-items:flex-end;flex-wrap:wrap;">
          <div class="form-group" style="margin-bottom:0;flex:1;min-width:200px;">
            <label class="form-label">Komoditas</label>
            <select id="forecast-commodity" class="form-select">
              <option value="Padi">Padi</option>
              <option value="Jagung">Jagung</option>
              <option value="Cabai Merah">Cabai Merah</option>
              <option value="Apel">Apel</option>
              <option value="Bawang Merah">Bawang Merah</option>
              <option value="Tomat">Tomat</option>
              <option value="Kentang">Kentang</option>
            </select>
          </div>
          <button id="btn-load-forecast" class="btn btn-primary">
            <i data-lucide="refresh-cw"></i> Muat Data
          </button>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:1.5rem;margin-bottom:1.5rem;">
        <div class="card">
          <h3 class="card-title"><i data-lucide="map"></i> Heatmap Harga</h3>
          <div id="forecast-heatmap-container" class="map-container" style="height:400px;"></div>
        </div>
        <div class="card">
          <h3 class="card-title"><i data-lucide="line-chart"></i> Grafik Prediksi Harga</h3>
          <div class="chart-container" style="height:380px;position:relative;">
            <canvas id="forecast-price-chart"></canvas>
          </div>
        </div>
      </div>

      <div class="card">
        <h3 class="card-title"><i data-lucide="table"></i> Tabel Statistik Forecast</h3>
        <div class="table-wrapper">
          <table class="table">
            <thead>
              <tr>
                <th>Tanggal</th>
                <th>Harga Aktual</th>
                <th>Harga Prediksi</th>
                <th>Selisih</th>
                <th>Akurasi</th>
              </tr>
            </thead>
            <tbody id="forecast-stats-body">
              <tr><td colspan="5" class="empty-state">Memuat data forecast...</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    `;

    if (typeof lucide !== 'undefined') lucide.createIcons();

    const loadForecast = async () => {
      const commodity = document.getElementById('forecast-commodity').value;
      const statsBody = document.getElementById('forecast-stats-body');
      statsBody.innerHTML = '<tr><td colspan="5" class="empty-state">Memuat data...</td></tr>';

      try {
        const forecastData = await ForecastModule.getForecast(commodity);

        ForecastModule.renderPriceChart('forecast-price-chart', forecastData);

        if (forecastData && forecastData.forecast && forecastData.forecast.length > 0) {
          const stats = forecastData.stats || {};
          statsBody.innerHTML = `
            <tr>
              <td>Harga Saat Ini</td>
              <td><strong>Rp ${UI.formatNumber(stats.current)}</strong></td>
              <td colspan="3">Tren: <span class="badge badge-${forecastData.trend_direction === 'naik' ? 'success' : forecastData.trend_direction === 'turun' ? 'danger' : 'warning'}">${forecastData.trend_direction || '-'}</span></td>
            </tr>
            <tr>
              <td>Rata-rata</td>
              <td>Rp ${UI.formatNumber(stats.average)}</td>
              <td>Min</td>
              <td colspan="2">Rp ${UI.formatNumber(stats.min)}</td>
            </tr>
            <tr>
              <td>Max</td>
              <td>Rp ${UI.formatNumber(stats.max)}</td>
              <td colspan="3"></td>
            </tr>
            ${forecastData.forecast.map(f => `
              <tr>
                <td>${UI.formatDate(f.date)} (Minggu ${f.week})</td>
                <td><strong>Rp ${UI.formatNumber(f.predicted_price)}</strong></td>
                <td colspan="2">Confidence: <span class="badge badge-${f.confidence >= 0.7 ? 'success' : 'warning'}">${Math.round(f.confidence * 100)}%</span></td>
                <td></td>
              </tr>
            `).join('')}
          `;
        } else {
          statsBody.innerHTML = '<tr><td colspan="5" class="empty-state">Tidak ada data forecast untuk komoditas ini</td></tr>';
        }
      } catch (e) {
        console.error(e);
        statsBody.innerHTML = `<tr><td colspan="5" class="empty-state">Gagal memuat data: ${e.message}</td></tr>`;
        UI.toast('Gagal memuat data forecast', 'error');
      }
    };

    document.getElementById('btn-load-forecast').addEventListener('click', loadForecast);
    loadForecast();

    try {
      const heatmapData = await ForecastModule.getHeatmap();
      ForecastModule.renderHeatmap('forecast-heatmap-container', heatmapData);
    } catch (e) {
      console.error('Heatmap error:', e);
      document.getElementById('forecast-heatmap-container').innerHTML = '<div style="display:flex;align-items:center;justify-content:center;height:100%;color:var(--text-muted)">Peta tidak tersedia</div>';
    }
  }
};
