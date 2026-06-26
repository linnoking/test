const TraceabilityView = {
  async render() {
    const page = document.getElementById('page-content');
    page.innerHTML = `
      <div class="page-header">
        <h2><i data-lucide="link"></i> Traceability Ledger</h2>
        <p class="page-subtitle">Pelacakan jejak komoditas berbasis blockchain</p>
      </div>

      <div style="display:grid;grid-template-columns:1fr 2fr;gap:1.5rem;margin-bottom:1.5rem;">
        <div class="card">
          <h3 class="card-title"><i data-lucide="list"></i> Daftar Batch</h3>
          <div id="traceability-batch-list" style="max-height:400px;overflow-y:auto;">
            <p class="empty-state">Memuat batch...</p>
          </div>
        </div>

        <div class="card">
          <h3 class="card-title"><i data-lucide="chain"></i> Rantai Blok</h3>
          <div id="traceability-chain-area" style="min-height:300px;">
            <p class="empty-state">Pilih batch untuk melihat rantai blok</p>
          </div>
          <div style="margin-top:1rem;display:flex;gap:0.5rem;">
            <button id="btn-verify-chain" class="btn btn-primary" disabled>
              <i data-lucide="shield-check"></i> Verifikasi Rantai
            </button>
          </div>
        </div>
      </div>

      <div class="card">
        <h3 class="card-title"><i data-lucide="plus-circle"></i> Buat Batch Baru</h3>
        <form id="create-batch-form">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:1rem;">
            <div class="form-group">
              <label class="form-label">Pilih Panen (Harvest)</label>
              <select id="batch-harvest-id" class="form-select" required>
                <option value="">Pilih Panen</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Komoditas</label>
              <select id="batch-commodity" class="form-select" required>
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
          </div>
          <button type="submit" class="btn btn-primary" style="margin-top:1rem;">
            <i data-lucide="plus"></i> Buat Batch
          </button>
        </form>
      </div>
    `;

    if (typeof lucide !== 'undefined') lucide.createIcons();

    let selectedBatchId = null;

    const loadHarvestOptions = async () => {
      try {
        const harvests = await Api.getHarvests();
        const list = Array.isArray(harvests) ? harvests : [];
        const select = document.getElementById('batch-harvest-id');
        list.forEach(h => {
          const opt = document.createElement('option');
          opt.value = h.id;
          opt.textContent = `${h.commodity} - ${h.farm_name || h.id.substring(0,8)} (${h.status})`;
          opt.dataset.commodity = h.commodity;
          select.appendChild(opt);
        });
        select.addEventListener('change', () => {
          const selected = select.options[select.selectedIndex];
          const commoditySelect = document.getElementById('batch-commodity');
          if (selected && selected.dataset.commodity) {
            commoditySelect.value = selected.dataset.commodity;
          }
        });
      } catch (e) { console.error('Failed to load harvests:', e); }
    };

    const loadBatches = async () => {
      const list = document.getElementById('traceability-batch-list');
      list.innerHTML = '<p class="empty-state">Memuat data...</p>';
      try {
        const batches = await TraceabilityModule.getBatches();
        const batchList = Array.isArray(batches) ? batches : [];
        if (batchList.length > 0) {
          list.innerHTML = batchList.map(b => `
            <div class="batch-item" data-batch-id="${b.batch_id}" style="padding:0.75rem;border-bottom:1px solid #eee;cursor:pointer;transition:background 0.2s;">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <div>
                  <strong>${b.batch_id?.substring(0, 8) || 'Batch'}</strong>
                </div>
                <span class="badge badge-info">${b.block_count || 0} blok</span>
              </div>
              <p style="font-size:0.85rem;color:#666;margin:0.25rem 0 0;">${UI.formatDate(b.started_at)}</p>
            </div>
          `).join('');

          list.querySelectorAll('.batch-item').forEach(item => {
            item.addEventListener('click', () => {
              list.querySelectorAll('.batch-item').forEach(i => i.style.background = '');
              item.style.background = '#f0f7ff';
              selectedBatchId = item.dataset.batchId;
              loadChain(selectedBatchId);
            });
          });
        } else {
          list.innerHTML = '<p class="empty-state">Belum ada batch</p>';
        }
      } catch (e) {
        console.error(e);
        list.innerHTML = '<p class="empty-state">Gagal memuat batch</p>';
      }
    };

    const loadChain = async (batchId) => {
      const area = document.getElementById('traceability-chain-area');
      area.innerHTML = '<p class="empty-state">Memuat rantai blok...</p>';
      document.getElementById('btn-verify-chain').disabled = true;

      try {
        const result = await TraceabilityModule.getChain(batchId);
        const chain = result?.chain || [];
        if (chain.length > 0) {
          area.innerHTML = `
            <div style="display:flex;flex-wrap:wrap;gap:0.5rem;align-items:flex-start;">
              ${chain.map((block, idx) => `
                ${idx > 0 ? '<div class="chain-connector" style="display:flex;align-items:center;padding:0 0.25rem;"><i data-lucide="arrow-right" style="width:20px;height:20px;color:#999;"></i></div>' : ''}
                <div class="chain-block" data-block-hash="${block.current_hash}" style="border:2px solid #e2e8f0;border-radius:8px;padding:0.75rem;min-width:180px;background:#fafbfc;cursor:pointer;transition:border-color 0.2s;">
                  <div style="font-size:0.75rem;color:#999;margin-bottom:0.25rem;">Block #${block.block_index}</div>
                  <div style="font-weight:600;font-size:0.9rem;margin-bottom:0.25rem;">${block.event_type || 'Data'}</div>
                  <div style="font-size:0.75rem;color:#666;word-break:break-all;font-family:monospace;">
                    Hash: ${block.current_hash ? block.current_hash.substring(0, 16) + '...' : '-'}
                  </div>
                  <div style="font-size:0.75rem;color:#666;margin-top:0.25rem;">
                    Prev: ${block.prev_hash ? block.prev_hash.substring(0, 12) + '...' : 'GENESIS'}
                  </div>
                </div>
              `).join('')}
            </div>
          `;
          if (typeof lucide !== 'undefined') lucide.createIcons();

          area.querySelectorAll('.chain-block').forEach(block => {
            block.addEventListener('mouseenter', () => { block.style.borderColor = '#3b82f6'; });
            block.addEventListener('mouseleave', () => { block.style.borderColor = '#e2e8f0'; });
          });

          document.getElementById('btn-verify-chain').disabled = false;
        } else {
          area.innerHTML = '<p class="empty-state">Tidak ada blok dalam rantai ini</p>';
        }
      } catch (e) {
        console.error(e);
        area.innerHTML = '<p class="empty-state">Gagal memuat rantai blok</p>';
      }
    };

    document.getElementById('btn-verify-chain').addEventListener('click', async () => {
      if (!selectedBatchId) return;
      const btn = document.getElementById('btn-verify-chain');
      btn.disabled = true;
      btn.innerHTML = '<i data-lucide="loader"></i> Memverifikasi...';
      if (typeof lucide !== 'undefined') lucide.createIcons();

      try {
        const result = await TraceabilityModule.verify(selectedBatchId);
        if (result && result.is_valid) {
          UI.toast('Rantai blok valid! Integritas terverifikasi.', 'success');
        } else {
          UI.toast('Peringatan: Rantai blok mungkin telah dimodifikasi!', 'error');
        }
      } catch (err) {
        console.error(err);
        UI.toast('Gagal memverifikasi rantai blok', 'error');
      } finally {
        btn.disabled = false;
        btn.innerHTML = '<i data-lucide="shield-check"></i> Verifikasi Rantai';
        if (typeof lucide !== 'undefined') lucide.createIcons();
      }
    });

    document.getElementById('create-batch-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const harvestId = document.getElementById('batch-harvest-id').value;
      const commodity = document.getElementById('batch-commodity').value;
      if (!harvestId || !commodity) {
        UI.toast('Pilih panen dan komoditas', 'error');
        return;
      }
      try {
        await TraceabilityModule.createBatch({ harvest_id: harvestId, commodity });
        UI.toast('Batch baru berhasil dibuat!', 'success');
        document.getElementById('create-batch-form').reset();
        loadBatches();
      } catch (err) {
        console.error(err);
        UI.toast('Gagal membuat batch baru', 'error');
      }
    });

    loadHarvestOptions();
    loadBatches();
  }
};
