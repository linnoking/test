const DashboardBuyer = {
  async render(page, user) {
    const greeting = `Selamat datang, ${user.full_name || user.username}!`;
    page.innerHTML = `
      <div class="dashboard-header">
        <div>
          <h2>${greeting}</h2>
          <p>Ringkasan aktivitas pembelian dan matching Anda.</p>
        </div>
      </div>

      <div class="grid-stats" id="buyer-stats">
        <div class="stat-card">
          <div class="stat-card-header">
            <div class="stat-card-icon"><i data-lucide="shopping-cart"></i></div>
          </div>
          <div class="stat-value" id="stat-demand-aktif">--</div>
          <div class="stat-label">Demand Aktif</div>
        </div>
        <div class="stat-card accent">
          <div class="stat-card-header">
            <div class="stat-card-icon"><i data-lucide="git-compare"></i></div>
          </div>
          <div class="stat-value" id="stat-match-pending">--</div>
          <div class="stat-label">Match Pending</div>
        </div>
        <div class="stat-card purple">
          <div class="stat-card-header">
            <div class="stat-card-icon"><i data-lucide="truck"></i></div>
          </div>
          <div class="stat-value" id="stat-batch-dikirim">--</div>
          <div class="stat-label">Batch Dikirim</div>
        </div>
      </div>

      <div class="card" style="margin-top:var(--space-6)">
        <div class="card-header">
          <div class="card-title">Demand Terbaru</div>
        </div>
        <div class="table-wrapper">
          <table class="table">
            <thead>
              <tr>
                <th>Komoditas</th>
                <th>Jumlah Diminta</th>
                <th>Harga Maks</th>
                <th>Lokasi</th>
                <th>Status</th>
                <th>Tanggal</th>
              </tr>
            </thead>
            <tbody id="buyer-demands">
              <tr><td colspan="6" style="text-align:center;color:var(--text-muted)">Memuat data...</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    `;

    if (typeof lucide !== 'undefined') lucide.createIcons();

    this.loadStats();
    this.loadDemands();
  },

  async loadStats() {
    try {
      const [demands, matches] = await Promise.all([
        Api.getDemands(),
        Api.getMatches()
      ]);
      const demandList = Array.isArray(demands) ? demands : [];
      const matchList = Array.isArray(matches) ? matches : [];

      const activeDemands = demandList.filter(d => ['OPEN', 'MATCHED'].includes(d.status)).length;
      const pendingMatches = matchList.filter(m => m.status === 'PENDING').length;
      const shippedBatches = matchList.filter(m => m.status === 'CONFIRMED' || m.status === 'DELIVERED').length;

      document.getElementById('stat-demand-aktif').textContent = UI.formatNumber(activeDemands);
      document.getElementById('stat-match-pending').textContent = UI.formatNumber(pendingMatches);
      document.getElementById('stat-batch-dikirim').textContent = UI.formatNumber(shippedBatches);
    } catch (e) {
      console.error('Failed to load buyer stats:', e);
    }
  },

  async loadDemands() {
    try {
      const demands = await Api.getDemands();
      const tbody = document.getElementById('buyer-demands');
      const list = Array.isArray(demands) ? demands : [];
      if (!list.length) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:var(--text-muted)">Belum ada demand</td></tr>';
        return;
      }
      tbody.innerHTML = list.slice(0, 10).map(d => `
        <tr>
          <td><span class="commodity-tag commodity-${(d.commodity || '').replace(/\s/g, '')}">${d.commodity || '-'}</span></td>
          <td>${UI.formatTon(d.volume_ton)}</td>
          <td>${d.price_offer_per_kg ? `Rp ${UI.formatNumber(d.price_offer_per_kg)}/kg` : '-'}</td>
          <td>${d.delivery_location || '-'}</td>
          <td>${UI.setStatusBadge(d.status)}</td>
          <td>${UI.formatDate(d.created_at)}</td>
        </tr>
      `).join('');
    } catch (e) {
      console.error('Failed to load demands:', e);
    }
  }
};
