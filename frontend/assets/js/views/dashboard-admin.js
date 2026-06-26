const DashboardAdmin = {
  async render(page, user) {
    const greeting = `Selamat datang, ${user.full_name || user.username}!`;
    page.innerHTML = `
      <div class="dashboard-header">
        <div>
          <h2>${greeting}</h2>
          <p>Ringkasan keseluruhan sistem AgriChain.</p>
        </div>
      </div>

      <div class="grid-stats" id="admin-stats">
        <div class="stat-card">
          <div class="stat-card-header">
            <div class="stat-card-icon"><i data-lucide="users"></i></div>
          </div>
          <div class="stat-value" id="stat-users">--</div>
          <div class="stat-label">Total Users</div>
        </div>
        <div class="stat-card accent">
          <div class="stat-card-header">
            <div class="stat-card-icon"><i data-lucide="sprout"></i></div>
          </div>
          <div class="stat-value" id="stat-harvests">--</div>
          <div class="stat-label">Total Harvests</div>
        </div>
        <div class="stat-card purple">
          <div class="stat-card-header">
            <div class="stat-card-icon"><i data-lucide="shopping-cart"></i></div>
          </div>
          <div class="stat-value" id="stat-demands">--</div>
          <div class="stat-label">Total Demands</div>
        </div>
        <div class="stat-card red">
          <div class="stat-card-header">
            <div class="stat-card-icon"><i data-lucide="package"></i></div>
          </div>
          <div class="stat-value" id="stat-batches">--</div>
          <div class="stat-label">Total Batches</div>
        </div>
      </div>

      <div class="card" style="margin-top:var(--space-6)">
        <div class="card-header">
          <div class="card-title">Quick Links</div>
        </div>
        <div class="grid-3" style="gap:var(--space-4)">
          <div class="card card-hoverable" onclick="window.location.hash='#/forecast'" style="text-align:center;padding:var(--space-6)">
            <div style="font-size:2rem;margin-bottom:var(--space-3)">📈</div>
            <div style="font-weight:600;margin-bottom:var(--space-1)">Prediksi Harga</div>
            <div style="font-size:0.8125rem;color:var(--text-secondary)">Analisis tren harga komoditas</div>
          </div>
          <div class="card card-hoverable" onclick="window.location.hash='#/matching'" style="text-align:center;padding:var(--space-6)">
            <div style="font-size:2rem;margin-bottom:var(--space-3)">🤝</div>
            <div style="font-weight:600;margin-bottom:var(--space-1)">Matching</div>
            <div style="font-size:0.8125rem;color:var(--text-secondary)">Pemrosesan demand dan penawaran</div>
          </div>
          <div class="card card-hoverable" onclick="window.location.hash='#/routing'" style="text-align:center;padding:var(--space-6)">
            <div style="font-size:2rem;margin-bottom:var(--space-3)">🚛</div>
            <div style="font-weight:600;margin-bottom:var(--space-1)">Routing</div>
            <div style="font-size:0.8125rem;color:var(--text-secondary)">Optimasi rute distribusi</div>
          </div>
          <div class="card card-hoverable" onclick="window.location.hash='#/grading'" style="text-align:center;padding:var(--space-6)">
            <div style="font-size:2rem;margin-bottom:var(--space-3)">✅</div>
            <div style="font-weight:600;margin-bottom:var(--space-1)">Quality Grading</div>
            <div style="font-size:0.8125rem;color:var(--text-secondary)">Penilaian kualitas produk</div>
          </div>
          <div class="card card-hoverable" onclick="window.location.hash='#/disease'" style="text-align:center;padding:var(--space-6)">
            <div style="font-size:2rem;margin-bottom:var(--space-3)">🔬</div>
            <div style="font-weight:600;margin-bottom:var(--space-1)">Deteksi Penyakit</div>
            <div style="font-size:0.8125rem;color:var(--text-secondary)">Identifikasi penyakit tanaman</div>
          </div>
          <div class="card card-hoverable" onclick="window.location.hash='#/traceability'" style="text-align:center;padding:var(--space-6)">
            <div style="font-size:2rem;margin-bottom:var(--space-3)">🔗</div>
            <div style="font-weight:600;margin-bottom:var(--space-1)">Traceability</div>
            <div style="font-size:0.8125rem;color:var(--text-secondary)">Pelacakan rantai pasok</div>
          </div>
        </div>
      </div>
    `;

    if (typeof lucide !== 'undefined') lucide.createIcons();

    this.loadStats();
  },

  async loadStats() {
    try {
      const data = await Api.getAdminDashboard();
      const totalUsers = Object.values(data.users || {}).reduce((a, b) => a + b, 0);
      const totalHarvests = Object.values(data.harvests || {}).reduce((a, b) => a + b, 0);
      document.getElementById('stat-users').textContent = UI.formatNumber(totalUsers);
      document.getElementById('stat-harvests').textContent = UI.formatNumber(totalHarvests);
      document.getElementById('stat-demands').textContent = UI.formatNumber(data.total_demands || 0);
      document.getElementById('stat-batches').textContent = UI.formatNumber(data.traceability_batches || 0);
    } catch (e) {
      console.error('Failed to load admin dashboard:', e);
    }
  }
};
