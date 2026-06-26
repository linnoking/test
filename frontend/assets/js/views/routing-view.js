const RoutingView = {
  async render() {
    const page = document.getElementById('page-content');
    page.innerHTML = `
      <div class="page-header">
        <h2><i data-lucide="route"></i> Route Optimization</h2>
        <p class="page-subtitle">Optimasi rute pengiriman dengan clustering</p>
      </div>

      <div class="card" style="margin-bottom:1.5rem;">
        <h3 class="card-title"><i data-lucide="settings"></i> Parameter Optimasi</h3>
        <form id="routing-form">
          <div style="display:flex;gap:1rem;align-items:flex-end;flex-wrap:wrap;">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Jumlah Cluster (k)</label>
              <input type="number" id="routing-k" class="form-input" value="3" min="1" max="20" style="width:100px;">
            </div>
            <div class="form-group" style="margin-bottom:0;flex:1;min-width:200px;">
              <label class="form-label">Nama Sesi</label>
              <input type="text" id="routing-session" class="form-input" placeholder="Contoh: Pengiriman Jakarta Pusat">
            </div>
            <button type="submit" class="btn btn-primary">
              <i data-lucide="zap"></i> Optimasi Rute
            </button>
          </div>
        </form>
      </div>

      <div class="card" style="margin-bottom:1.5rem;">
        <h3 class="card-title"><i data-lucide="map"></i> Peta Rute</h3>
        <div id="routing-map-container" class="map-container" style="height:450px;"></div>
      </div>

      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem;">
          <h3 class="card-title" style="margin-bottom:0;"><i data-lucide="history"></i> Riwayat Sesi</h3>
          <button id="btn-refresh-sessions" class="btn btn-primary">
            <i data-lucide="refresh-cw"></i> Refresh
          </button>
        </div>
        <div class="table-wrapper">
          <table class="table">
            <thead>
              <tr>
                <th>Nama Sesi</th>
                <th>Jumlah Cluster</th>
                <th>Jarak Total</th>
                <th>Estimasi Waktu</th>
                <th>Tanggal</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody id="routing-sessions-body">
              <tr><td colspan="6" class="empty-state">Memuat riwayat...</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    `;

    if (typeof lucide !== 'undefined') lucide.createIcons();

    document.getElementById('routing-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const k = parseInt(document.getElementById('routing-k').value);
      const sessionName = document.getElementById('routing-session').value;
      const btn = e.target.querySelector('button[type="submit"]');
      btn.disabled = true;
      btn.innerHTML = '<i data-lucide="loader"></i> Mengoptimasi...';
      if (typeof lucide !== 'undefined') lucide.createIcons();

      try {
        await RoutingModule.optimize(k, sessionName);
        UI.toast('Optimasi rute berhasil!', 'success');
        loadSessions();
      } catch (err) {
        console.error(err);
        UI.toast('Gagal melakukan optimasi rute', 'error');
      } finally {
        btn.disabled = false;
        btn.innerHTML = '<i data-lucide="zap"></i> Optimasi Rute';
        if (typeof lucide !== 'undefined') lucide.createIcons();
      }
    });

    const loadSessions = async () => {
      const body = document.getElementById('routing-sessions-body');
      body.innerHTML = '<tr><td colspan="6" class="empty-state">Memuat data...</td></tr>';
      try {
        const sessions = await RoutingModule.getSessions();
        const list = Array.isArray(sessions) ? sessions : [];
        if (list.length > 0) {
          body.innerHTML = list.map(s => `
            <tr>
              <td><strong>${s.name || 'Sesi #' + s.id}</strong></td>
              <td>${s.clusters?.length || 0}</td>
              <td>${UI.formatNumber(s.total_distance_km)} km</td>
              <td>${s.total_distance_km ? Math.round(s.total_distance_km / 30 * 60) + ' menit' : '-'}</td>
              <td>${UI.formatDate(s.created_at)}</td>
              <td>
                <button class="btn btn-primary btn-sm btn-view-route" data-index="${list.indexOf(s)}" title="Lihat Rute">
                  <i data-lucide="eye"></i>
                </button>
              </td>
            </tr>
          `).join('');

          body.querySelectorAll('.btn-view-route').forEach(btn => {
            btn.addEventListener('click', () => {
              try {
                const idx = parseInt(btn.dataset.index);
                const routeData = list[idx]?.clusters || [];
                RoutingModule.renderRouteMap('routing-map-container', routeData);
              } catch (err) {
                console.error(err);
                UI.toast('Gagal memuat rute', 'error');
              }
            });
          });
        } else {
          body.innerHTML = '<tr><td colspan="6" class="empty-state">Belum ada riwayat sesi</td></tr>';
        }
      } catch (e) {
        console.error(e);
        body.innerHTML = '<tr><td colspan="6" class="empty-state">Gagal memuat riwayat</td></tr>';
      }
    };

    document.getElementById('btn-refresh-sessions').addEventListener('click', loadSessions);
    loadSessions();

    setTimeout(() => {
      RoutingModule.renderRouteMap('routing-map-container', []);
    }, 200);
  }
};
