const MatchingView = {
  async render() {
    const page = document.getElementById('page-content');
    page.innerHTML = `
      <div class="page-header">
        <h2><i data-lucide="git-compare"></i> Matching & Pre-Order</h2>
        <p class="page-subtitle">Temukan mitra yang cocok untuk kebutuhan komoditas Anda</p>
      </div>

      <div class="tabs" style="margin-bottom:1.5rem;">
        <button class="tab-btn active" data-tab="demand">Buat Demand</button>
        <button class="tab-btn" data-tab="demands-list">Daftar Demand</button>
        <button class="tab-btn" data-tab="matches">Daftar Match</button>
      </div>

      <div id="tab-demand" class="tab-content active">
        <div class="card">
          <h3 class="card-title"><i data-lucide="plus-circle"></i> Buat Demand Baru</h3>
          <form id="demand-form">
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:1rem;">
              <div class="form-group">
                <label class="form-label">Komoditas</label>
                <select id="demand-commodity" class="form-select" required>
                  <option value="">Pilih Komoditas</option>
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
                <label class="form-label">Volume (ton)</label>
                <input type="number" id="demand-volume" class="form-input" placeholder="Masukkan volume" min="0.1" step="0.1" required>
              </div>
              <div class="form-group">
                <label class="form-label">Harga Target (Rp/kg)</label>
                <input type="number" id="demand-price" class="form-input" placeholder="Masukkan harga target per kg" min="0" required>
              </div>
              <div class="form-group">
                <label class="form-label">Lokasi Pengiriman</label>
                <input type="text" id="demand-location" class="form-input" placeholder="Contoh: Jakarta, Jawa Barat" required>
              </div>
              <div class="form-group">
                <label class="form-label">Tanggal Pengiriman</label>
                <input type="date" id="demand-date" class="form-input" required>
              </div>
            </div>
            <button type="submit" class="btn btn-primary" style="margin-top:1rem;">
              <i data-lucide="send"></i> Kirim Demand
            </button>
          </form>
        </div>
      </div>

      <div id="tab-demands-list" class="tab-content" style="display:none;">
        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem;">
            <h3 class="card-title" style="margin-bottom:0;"><i data-lucide="list"></i> Daftar Demand Aktif</h3>
            <button id="btn-refresh-demands" class="btn btn-primary">
              <i data-lucide="refresh-cw"></i> Refresh
            </button>
          </div>
          <div id="demands-list" style="display:grid;gap:1rem;">
            <p class="empty-state">Memuat data demand...</p>
          </div>
        </div>
      </div>

      <div id="tab-matches" class="tab-content" style="display:none;">
        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem;">
            <h3 class="card-title" style="margin-bottom:0;"><i data-lucide="users"></i> Daftar Match</h3>
            <button id="btn-refresh-matches" class="btn btn-primary">
              <i data-lucide="refresh-cw"></i> Refresh
            </button>
          </div>
          <div id="matches-list" style="display:grid;gap:1rem;">
            <p class="empty-state">Memuat data match...</p>
          </div>
        </div>
      </div>
    `;

    if (typeof lucide !== 'undefined') lucide.createIcons();

    const tabBtns = page.querySelectorAll('.tab-btn');
    tabBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        tabBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        page.querySelectorAll('.tab-content').forEach(tc => tc.style.display = 'none');
        page.querySelector(`#tab-${btn.dataset.tab}`).style.display = 'block';
      });
    });

    document.getElementById('demand-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const demandData = {
        commodity: document.getElementById('demand-commodity').value,
        volume_ton: parseFloat(document.getElementById('demand-volume').value),
        price_offer_per_kg: parseFloat(document.getElementById('demand-price').value),
        delivery_location: document.getElementById('demand-location').value,
        delivery_lat: -6.9,
        delivery_lng: 107.6,
        target_date: document.getElementById('demand-date').value
      };
      try {
        await MatchingModule.createDemand(demandData);
        UI.toast('Demand berhasil dikirim!', 'success');
        document.getElementById('demand-form').reset();
      } catch (err) {
        console.error(err);
        UI.toast('Gagal mengirim demand', 'error');
      }
    });

    const loadMatches = async () => {
      const list = document.getElementById('matches-list');
      list.innerHTML = '<p class="empty-state">Memuat data match...</p>';
      try {
        const matches = await MatchingModule.getMatches();
        if (matches && matches.length > 0) {
          list.innerHTML = matches.map(m => MatchingModule.renderMatchCard(m)).join('');
          list.querySelectorAll('.btn-confirm-match').forEach(btn => {
            btn.addEventListener('click', async () => {
              try {
                await MatchingModule.confirmMatch(btn.dataset.matchId);
                UI.toast('Match berhasil dikonfirmasi!', 'success');
                loadMatches();
              } catch (err) {
                console.error(err);
                UI.toast('Gagal konfirmasi match', 'error');
              }
            });
          });
        } else {
          list.innerHTML = '<p class="empty-state">Belum ada match tersedia</p>';
        }
      } catch (e) {
        console.error(e);
        list.innerHTML = '<p class="empty-state">Gagal memuat data match</p>';
      }
    };

    document.getElementById('btn-refresh-matches').addEventListener('click', loadMatches);
    loadMatches();

    const loadDemands = async () => {
      const list = document.getElementById('demands-list');
      list.innerHTML = '<p class="empty-state">Memuat data demand...</p>';
      try {
        const demands = await MatchingModule.getDemands();
        const items = Array.isArray(demands) ? demands : [];
        if (items.length > 0) {
          list.innerHTML = items.map(d => `
            <div class="card" style="border-left:3px solid var(--accent-primary);">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;">
                <div>
                  <h4 style="margin-bottom:0.3rem;">${d.commodity || '-'}</h4>
                  <p style="color:var(--text-secondary);font-size:0.85rem;">
                    Volume: ${d.volume_ton || '-'} ton &bull; Harga: Rp${UI.formatNumber(d.price_offer_per_kg || 0)}/kg<br>
                    Lokasi: ${d.delivery_location || '-'}<br>
                    Tanggal: ${UI.formatDate(d.target_date || d.created_at)}
                  </p>
                </div>
                <span class="badge badge-${d.status === 'open' ? 'success' : d.status === 'matched' ? 'warning' : 'neutral'}">${d.status || '-'}</span>
              </div>
            </div>
          `).join('');
        } else {
          list.innerHTML = '<p class="empty-state">Belum ada demand tersedia</p>';
        }
      } catch (e) {
        console.error(e);
        list.innerHTML = '<p class="empty-state">Gagal memuat data demand</p>';
      }
    };

    document.getElementById('btn-refresh-demands').addEventListener('click', loadDemands);
    loadDemands();
  }
};
