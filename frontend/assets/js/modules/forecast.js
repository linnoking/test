const ForecastModule = {
  async getForecast(commodity, weeks = 4) {
    return Api.getForecastPrice(commodity, weeks);
  },

  async getHeatmap() {
    return Api.getHeatmapData();
  },

  async getStats() {
    return Api.getHarvestStats();
  },

  async getFarms() {
    return Api.getFarms();
  },

  async getHarvests() {
    return Api.getHarvests();
  },

  renderHeatmap(containerId, data) {
    if (typeof L === 'undefined') return;
    const container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML = '<div id="heatmap-leaf" style="width:100%;height:100%"></div>';
    setTimeout(() => {
      const map = L.map('heatmap-leaf', { zoomControl: true }).setView([-6.9, 107.6], 8);
      L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; OSM &copy; CARTO', maxZoom: 19
      }).addTo(map);
      const markers = [];
      const commodityColors = { 'Padi': '#FFD32A', 'Jagung': '#FF8C42', 'Cabai Merah': '#FF4757', 'Apel': '#00C896', 'Bawang Merah': '#6C63FF', 'Tomat': '#FF4757', 'Kentang': '#FF8C42' };
      (data || []).forEach(h => {
        if (!h.latitude || !h.longitude) return;
        const color = commodityColors[h.commodity] || '#00C896';
        const marker = L.circleMarker([h.latitude, h.longitude], {
          radius: Math.max(6, Math.min(20, (h.estimated_volume_ton || 1) * 2)),
          fillColor: color, color: color, weight: 1, opacity: 0.8, fillOpacity: 0.5
        }).addTo(map);
        marker.bindPopup(`<b>${h.commodity}</b><br>${h.farm_name || '-'}<br>Volume: ${h.estimated_volume_ton || '-'} ton<br>Petani: ${h.farmer_name || '-'}`);
        markers.push(marker);
      });
      if (markers.length) {
        const group = L.featureGroup(markers);
        map.fitBounds(group.getBounds().pad(0.1));
      } else {
        map.setView([-6.9, 107.6], 8);
      }
      setTimeout(() => map.invalidateSize(), 100);
    }, 200);
  },

  renderPriceChart(canvasId, forecastData) {
    if (typeof Chart === 'undefined') return;
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const existing = Chart.getChart(canvas);
    if (existing) existing.destroy();
    const ctx = canvas.getContext('2d');
    new Chart(ctx, {
      type: 'line',
      data: {
        labels: forecastData.history.dates.slice(-14).concat(forecastData.forecast.map(f => f.date)),
        datasets: [
          {
            label: 'Harga Aktual',
            data: forecastData.history.prices.slice(-14).concat(new Array(forecastData.forecast.length).fill(null)),
            borderColor: '#00C896', backgroundColor: 'rgba(0,200,150,0.1)',
            fill: true, tension: 0.3, pointRadius: 2
          },
          {
            label: 'Prediksi',
            data: new Array(14).fill(null).concat(forecastData.forecast.map(f => f.predicted_price)),
            borderColor: '#FF8C42', borderDash: [5, 5],
            tension: 0.3, pointRadius: 3
          }
        ]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { labels: { color: '#8B949E' } } },
        scales: {
          x: { ticks: { color: '#8B949E', maxTicksLimit: 8 }, grid: { color: 'rgba(255,255,255,0.05)' } },
          y: { ticks: { color: '#8B949E', callback: v => `Rp${v.toLocaleString()}` }, grid: { color: 'rgba(255,255,255,0.05)' } }
        }
      }
    });
  }
};
