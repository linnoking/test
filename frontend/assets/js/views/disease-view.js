const DiseaseView = {
  async render() {
    const page = document.getElementById('page-content');
    page.innerHTML = `
      <div class="page-header">
        <h2><i data-lucide="bug"></i> Disease Detection</h2>
        <p class="page-subtitle">Deteksi penyakit tanaman berbasis citra daun</p>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:1.5rem;margin-bottom:1.5rem;">
        <div class="card">
          <h3 class="card-title"><i data-lucide="camera"></i> Unggah Foto Daun</h3>
          <div id="disease-upload-zone" class="upload-zone" style="height:250px;display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:pointer;border:2px dashed #ccc;border-radius:8px;transition:border-color 0.3s;">
            <i data-lucide="leaf" style="width:48px;height:48px;color:#999;margin-bottom:1rem;"></i>
            <p style="color:#666;margin-bottom:0.5rem;">Seret & lepas foto daun di sini</p>
            <p style="color:#999;font-size:0.85rem;">atau klik untuk memilih file</p>
            <input type="file" id="disease-file-input" accept="image/*" style="display:none;">
          </div>
          <div id="disease-preview" style="margin-top:1rem;display:none;">
            <img id="disease-preview-img" style="width:100%;max-height:300px;object-fit:contain;border-radius:8px;">
          </div>
          <button id="btn-analyze-disease" class="btn btn-primary" style="margin-top:1rem;width:100%;display:none;">
            <i data-lucide="scan"></i> Deteksi Penyakit
          </button>
        </div>

        <div class="card">
          <h3 class="card-title"><i data-lucide="clipboard-list"></i> Hasil Deteksi</h3>
          <div id="disease-result-area" style="padding:1rem 0;">
            <p class="empty-state">Unggah foto daun untuk mulai deteksi</p>
          </div>
          <button id="btn-submit-disease" class="btn btn-primary" style="width:100%;display:none;">
            <i data-lucide="save"></i> Simpan Hasil Deteksi
          </button>
        </div>
      </div>

      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem;">
          <h3 class="card-title" style="margin-bottom:0;"><i data-lucide="list"></i> Riwayat Deteksi</h3>
          <button id="btn-refresh-disease-history" class="btn btn-primary">
            <i data-lucide="refresh-cw"></i> Refresh
          </button>
        </div>
        <div class="table-wrapper">
          <table class="table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Penyakit</th>
                <th>Tingkat Keparahan</th>
                <th>Tanggal</th>
              </tr>
            </thead>
            <tbody id="disease-history-body">
              <tr><td colspan="4" class="empty-state">Memuat riwayat...</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    `;

    if (typeof lucide !== 'undefined') lucide.createIcons();

    const uploadZone = document.getElementById('disease-upload-zone');
    const fileInput = document.getElementById('disease-file-input');
    const previewArea = document.getElementById('disease-preview');
    const previewImg = document.getElementById('disease-preview-img');
    const btnAnalyze = document.getElementById('btn-analyze-disease');
    const btnSubmit = document.getElementById('btn-submit-disease');
    const resultArea = document.getElementById('disease-result-area');
    let currentFile = null;
    let analysisResult = null;

    uploadZone.addEventListener('click', () => fileInput.click());
    uploadZone.addEventListener('dragover', (e) => { e.preventDefault(); uploadZone.style.borderColor = '#3b82f6'; });
    uploadZone.addEventListener('dragleave', () => { uploadZone.style.borderColor = '#ccc'; });
    uploadZone.addEventListener('drop', (e) => {
      e.preventDefault();
      uploadZone.style.borderColor = '#ccc';
      if (e.dataTransfer.files.length > 0) handleFile(e.dataTransfer.files[0]);
    });
    fileInput.addEventListener('change', (e) => {
      if (e.target.files.length > 0) handleFile(e.target.files[0]);
    });

    const handleFile = (file) => {
      if (!file.type.startsWith('image/')) {
        UI.toast('File harus berupa gambar', 'error');
        return;
      }
      currentFile = file;
      const reader = new FileReader();
      reader.onload = (e) => {
        previewImg.src = e.target.result;
        previewArea.style.display = 'block';
        btnAnalyze.style.display = 'block';
        resultArea.innerHTML = '<p class="empty-state">Klik "Deteksi Penyakit" untuk memulai</p>';
        btnSubmit.style.display = 'none';
      };
      reader.readAsDataURL(file);
    };

    btnAnalyze.addEventListener('click', async () => {
      if (!currentFile) return;
      btnAnalyze.disabled = true;
      btnAnalyze.innerHTML = '<i data-lucide="loader"></i> Menganalisis...';
      if (typeof lucide !== 'undefined') lucide.createIcons();

      try {
        const img = new Image();
        img.src = URL.createObjectURL(currentFile);
        await new Promise(resolve => img.onload = resolve);
        analysisResult = DiseaseModule.analyzeLeafImage(img);
        const severityColor = analysisResult.severity === 'SEVERE' ? 'danger' : analysisResult.severity === 'MODERATE' ? 'warning' : 'success';
        const severityLabel = analysisResult.severity === 'SEVERE' ? 'Tinggi' : analysisResult.severity === 'MODERATE' ? 'Sedang' : analysisResult.severity === 'MILD' ? 'Ringan' : 'Sehat';
        resultArea.innerHTML = `
          <div style="padding:1rem 0;">
            <div style="text-align:center;margin-bottom:1.5rem;">
              <span class="status-badge status-badge-${severityColor}" style="font-size:1.1rem;padding:0.5rem 1.5rem;">
                ${analysisResult.disease_name || 'Tidak Diketahui'}
              </span>
            </div>
            <div class="form-group">
              <label class="form-label">Nama Penyakit</label>
              <p>${analysisResult.disease_name || '-'}</p>
            </div>
            <div class="form-group">
              <label class="form-label">Tingkat Keparahan</label>
              <p><span class="badge badge-${severityColor}">${severityLabel}</span></p>
            </div>
            <div class="form-group">
              <label class="form-label">Rekomendasi</label>
              <p>${analysisResult.recommendation || '-'}</p>
            </div>
            <div class="form-group">
              <label class="form-label">Confidence</label>
              <p>${analysisResult.confidence ? (analysisResult.confidence * 100).toFixed(1) + '%' : '-'}</p>
            </div>
          </div>
        `;
        btnSubmit.style.display = 'block';
      } catch (err) {
        console.error(err);
        resultArea.innerHTML = '<p class="empty-state text-danger">Gagal menganalisis gambar</p>';
        UI.toast('Gagal menganalisis gambar', 'error');
      } finally {
        btnAnalyze.disabled = false;
        btnAnalyze.innerHTML = '<i data-lucide="scan"></i> Deteksi Penyakit';
        if (typeof lucide !== 'undefined') lucide.createIcons();
      }
    });

    btnSubmit.addEventListener('click', async () => {
      if (!analysisResult) return;
      btnSubmit.disabled = true;
      btnSubmit.innerHTML = '<i data-lucide="loader"></i> Menyimpan...';
      if (typeof lucide !== 'undefined') lucide.createIcons();

      try {
        await DiseaseModule.submit(analysisResult);
        UI.toast('Hasil deteksi berhasil disimpan!', 'success');
        loadDiseaseHistory();
      } catch (err) {
        console.error(err);
        UI.toast('Gagal menyimpan hasil deteksi', 'error');
      } finally {
        btnSubmit.disabled = false;
        btnSubmit.innerHTML = '<i data-lucide="save"></i> Simpan Hasil Deteksi';
        if (typeof lucide !== 'undefined') lucide.createIcons();
      }
    });

    const loadDiseaseHistory = async () => {
      const body = document.getElementById('disease-history-body');
      body.innerHTML = '<tr><td colspan="4" class="empty-state">Memuat data...</td></tr>';
      try {
        const history = await DiseaseModule.getHistory();
        const list = Array.isArray(history) ? history : [];
        if (list.length > 0) {
          body.innerHTML = list.map(h => {
            const sevColor = h.severity === 'SEVERE' ? 'danger' : h.severity === 'MODERATE' ? 'warning' : 'success';
            const sevLabel = h.severity === 'SEVERE' ? 'Tinggi' : h.severity === 'MODERATE' ? 'Sedang' : h.severity === 'MILD' ? 'Ringan' : 'Sehat';
            return `
              <tr>
                <td>${h.id?.substring(0, 8) || '-'}</td>
                <td>${h.disease_name || '-'}</td>
                <td><span class="badge badge-${sevColor}">${sevLabel}</span></td>
                <td>${UI.formatDate(h.detected_at)}</td>
              </tr>
            `;
          }).join('');
        } else {
          body.innerHTML = '<tr><td colspan="4" class="empty-state">Belum ada riwayat deteksi</td></tr>';
        }
      } catch (e) {
        console.error(e);
        body.innerHTML = '<tr><td colspan="4" class="empty-state">Gagal memuat riwayat</td></tr>';
      }
    };

    document.getElementById('btn-refresh-disease-history').addEventListener('click', loadDiseaseHistory);
    loadDiseaseHistory();
  }
};
