const DashboardFintech = {
  async render(page, user) {
    const greeting = `Selamat datang, ${user.full_name || user.username}!`;
    page.innerHTML = `
      <div class="dashboard-header">
        <div>
          <h2>${greeting}</h2>
          <p>Ringkasan data petani dan skor kredit untuk analisis risiko.</p>
        </div>
      </div>

      <div class="grid-stats" id="fintech-stats">
        <div class="stat-card">
          <div class="stat-card-header">
            <div class="stat-card-icon"><i data-lucide="users"></i></div>
          </div>
          <div class="stat-value" id="stat-total-petani">--</div>
          <div class="stat-label">Total Petani</div>
        </div>
        <div class="stat-card accent">
          <div class="stat-card-header">
            <div class="stat-card-icon"><i data-lucide="bar-chart-3"></i></div>
          </div>
          <div class="stat-value" id="stat-rata-skor">--</div>
          <div class="stat-label">Rata-rata Skor Kredit</div>
        </div>
      </div>

      <div class="card" style="margin-top:var(--space-6)">
        <div class="card-header">
          <div class="card-title">Daftar Petani & Skor Kredit</div>
        </div>
        <div class="table-wrapper">
          <table class="table">
            <thead>
              <tr>
                <th>Petani</th>
                <th>Lokasi</th>
                <th>Jumlah Lahan</th>
                <th>Total Panen</th>
                <th>Skor Kredit</th>
                <th>Risiko</th>
              </tr>
            </thead>
            <tbody id="fintech-farmers">
              <tr><td colspan="6" style="text-align:center;color:var(--text-muted)">Memuat data...</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    `;

    if (typeof lucide !== 'undefined') lucide.createIcons();

    this.loadStats();
    this.loadFarmers();
  },

  async loadStats() {
    try {
      const list = await Api.getFintechFarmers();
      const farmers = Array.isArray(list) ? list : [];

      document.getElementById('stat-total-petani').textContent = UI.formatNumber(farmers.length);

      const scores = farmers.map(f => f.credit_score || 0).filter(s => s > 0);
      const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
      document.getElementById('stat-rata-skor').textContent = avg || '-';
    } catch (e) {
      console.error('Failed to load fintech stats:', e);
    }
  },

  async loadFarmers() {
    try {
      const list = await Api.getFintechFarmers();
      const farmers = Array.isArray(list) ? list : [];
      const tbody = document.getElementById('fintech-farmers');
      if (!farmers.length) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:var(--text-muted)">Belum ada data petani</td></tr>';
        return;
      }
      tbody.innerHTML = farmers.map(f => {
        const score = f.credit_score || 0;
        let riskBadge = '<span class="badge badge-success">Rendah</span>';
        if (score < 40) {
          riskBadge = '<span class="badge badge-danger">Tinggi</span>';
        } else if (score < 70) {
          riskBadge = '<span class="badge badge-warning">Sedang</span>';
        }
        return `
          <tr>
            <td>${f.full_name || f.username || '-'}</td>
            <td>${f.district || f.province || '-'}</td>
            <td>${UI.formatNumber(f.harvest_count || 0)}</td>
            <td>${UI.formatNumber(f.harvest_count || 0)}</td>
            <td>
              <div class="score-bar">
                <div class="score-bar-track"><div class="score-bar-fill" style="width:${score}%"></div></div>
                <span class="score-value">${score}</span>
              </div>
            </td>
            <td>${riskBadge}</td>
          </tr>
        `;
      }).join('');
    } catch (e) {
      console.error('Failed to load farmers:', e);
    }
  }
};
