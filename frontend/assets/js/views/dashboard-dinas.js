const DashboardDinas = {
  async render(page, user) {
    const greeting = `Selamat datang, ${user.full_name || user.username}!`;
    page.innerHTML = `
      <div class="dashboard-header">
        <div>
          <h2>${greeting}</h2>
          <p>Monitoring data pertanian regional Anda.</p>
        </div>
      </div>

      <div class="grid-stats" id="dinas-stats">
        <div class="stat-card">
          <div class="stat-card-header">
            <div class="stat-card-icon"><i data-lucide="users"></i></div>
          </div>
          <div class="stat-value" id="stat-total-petani">--</div>
          <div class="stat-label">Total Petani</div>
        </div>
        <div class="stat-card accent">
          <div class="stat-card-header">
            <div class="stat-card-icon"><i data-lucide="sprout"></i></div>
          </div>
          <div class="stat-value" id="stat-total-panen">--</div>
          <div class="stat-label">Total Panen</div>
        </div>
        <div class="stat-card purple">
          <div class="stat-card-header">
            <div class="stat-card-icon"><i data-lucide="package"></i></div>
          </div>
          <div class="stat-value" id="stat-volume-total">--</div>
          <div class="stat-label">Volume Total</div>
        </div>
      </div>

      <div class="card" style="margin-top:var(--space-6)">
        <div class="card-header">
          <div class="card-title">Panen Terbaru (Regional)</div>
        </div>
        <div class="table-wrapper">
          <table class="table">
            <thead>
              <tr>
                <th>Petani</th>
                <th>Komoditas</th>
                <th>Volume</th>
                <th>Grade</th>
                <th>Status</th>
                <th>Tanggal</th>
              </tr>
            </thead>
            <tbody id="dinas-harvests">
              <tr><td colspan="6" style="text-align:center;color:var(--text-muted)">Memuat data...</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    `;

    if (typeof lucide !== 'undefined') lucide.createIcons();

    this.loadStats();
    this.loadHarvests();
  },

  async loadStats() {
    try {
      const stats = await Api.getHarvestStats();
      document.getElementById('stat-total-petani').textContent = UI.formatNumber(stats.commodity_types || 0);
      document.getElementById('stat-total-panen').textContent = UI.formatNumber(stats.total_harvests || 0);
      document.getElementById('stat-volume-total').textContent = stats.total_estimated_ton
        ? UI.formatTon(stats.total_estimated_ton)
        : '-';
    } catch (e) {
      console.error('Failed to load dinas stats:', e);
    }
  },

  async loadHarvests() {
    try {
      const harvests = await Api.getHarvests();
      const tbody = document.getElementById('dinas-harvests');
      const list = Array.isArray(harvests) ? harvests : [];
      if (!list.length) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:var(--text-muted)">Belum ada data panen</td></tr>';
        return;
      }
      tbody.innerHTML = list.slice(0, 10).map(h => `
        <tr>
          <td>${h.farmer_name || h.farmer_id || '-'}</td>
          <td><span class="commodity-tag commodity-${(h.commodity || '').replace(/\s/g, '')}">${h.commodity || '-'}</span></td>
          <td>${UI.formatTon(h.estimated_volume_ton)}</td>
          <td>${h.quality_grade ? UI.setGradeBadge(h.quality_grade) : '-'}</td>
          <td>${UI.setStatusBadge(h.status)}</td>
          <td>${UI.formatDate(h.created_at)}</td>
        </tr>
      `).join('');
    } catch (e) {
      console.error('Failed to load harvests:', e);
    }
  }
};
