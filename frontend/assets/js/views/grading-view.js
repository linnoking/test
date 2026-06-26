const GradingView = {
  async render() {
    const page = document.getElementById('page-content');
    page.innerHTML = `
      <div class="page-header">
        <h2><i data-lucide="award"></i> Quality Grading</h2>
        <p class="page-subtitle">Analisis kualitas komoditas berbasis citra</p>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:1.5rem;margin-bottom:1.5rem;">
        <div class="card">
          <h3 class="card-title"><i data-lucide="upload"></i> Unggah Gambar</h3>
          <div id="grading-upload-zone" class="upload-zone" style="height:250px;display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:pointer;border:2px dashed #ccc;border-radius:8px;transition:border-color 0.3s;">
            <i data-lucide="image-plus" style="width:48px;height:48px;color:#999;margin-bottom:1rem;"></i>
            <p style="color:#666;margin-bottom:0.5rem;">Seret & lepas gambar di sini</p>
            <p style="color:#999;font-size:0.85rem;">atau klik untuk memilih file</p>
            <input type="file" id="grading-file-input" accept="image/*" style="display:none;">
          </div>
          <div id="grading-preview" style="margin-top:1rem;display:none;">
            <img id="grading-preview-img" style="width:100%;max-height:300px;object-fit:contain;border-radius:8px;">
          </div>
          <button id="btn-analyze-grading" class="btn btn-primary" style="margin-top:1rem;width:100%;display:none;">
            <i data-lucide="scan"></i> Analisis Kualitas
          </button>
        </div>

        <div class="card">
          <h3 class="card-title"><i data-lucide="bar-chart-2"></i> Hasil Analisis</h3>
          <div id="grading-result-area" style="text-align:center;padding:2rem 0;">
            <p class="empty-state">Unggah gambar untuk mulai analisis</p>
          </div>
          <button id="btn-submit-grading" class="btn btn-primary" style="width:100%;display:none;">
            <i data-lucide="check-circle"></i> Simpan Hasil Grading
          </button>
        </div>
      </div>

      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem;">
          <h3 class="card-title" style="margin-bottom:0;"><i data-lucide="list"></i> Riwayat Grading</h3>
          <button id="btn-refresh-grading-history" class="btn btn-primary">
            <i data-lucide="refresh-cw"></i> Refresh
          </button>
        </div>
        <div class="table-wrapper">
          <table class="table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Komoditas</th>
                <th>Grade</th>
                <th>Skor Kualitas</th>
                <th>Tanggal</th>
              </tr>
            </thead>
            <tbody id="grading-history-body">
              <tr><td colspan="5" class="empty-state">Memuat riwayat...</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    `;

    if (typeof lucide !== 'undefined') lucide.createIcons();

    const uploadZone = document.getElementById('grading-upload-zone');
    const fileInput = document.getElementById('grading-file-input');
    const previewArea = document.getElementById('grading-preview');
    const previewImg = document.getElementById('grading-preview-img');
    const btnAnalyze = document.getElementById('btn-analyze-grading');
    const btnSubmit = document.getElementById('btn-submit-grading');
    const resultArea = document.getElementById('grading-result-area');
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
        resultArea.innerHTML = '<p class="empty-state">Klik "Analisis Kualitas" untuk memulai</p>';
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
        analysisResult = GradingModule.analyzeImage(img);
        analysisResult.commodity = 'Padi';
        analysisResult.notes = 'Analisis berbasis warna dan kecerahan';
        const grade = analysisResult.grade || 'B';
        const score = Math.round((analysisResult.confidence || 0.7) * 100);
        resultArea.innerHTML = `
          <div style="margin-bottom:1.5rem;">
            ${GradingModule.renderGradeCircle(grade)}
          </div>
          <div style="text-align:left;">
            <p><strong>Komoditas:</strong> ${analysisResult.commodity || '-'}</p>
            <p><strong>Skor Kualitas:</strong> ${score}/100</p>
            <p><strong>Grade:</strong> <span class="badge badge-${grade === 'A' ? 'success' : grade === 'B' ? 'warning' : 'danger'}">${grade}</span></p>
            <p><strong>Catatan:</strong> ${analysisResult.notes || '-'}</p>
          </div>
        `;
        btnSubmit.style.display = 'block';
      } catch (err) {
        console.error(err);
        resultArea.innerHTML = '<p class="empty-state text-danger">Gagal menganalisis gambar</p>';
        UI.toast('Gagal menganalisis gambar', 'error');
      } finally {
        btnAnalyze.disabled = false;
        btnAnalyze.innerHTML = '<i data-lucide="scan"></i> Analisis Kualitas';
        if (typeof lucide !== 'undefined') lucide.createIcons();
      }
    });

    btnSubmit.addEventListener('click', async () => {
      if (!analysisResult) return;
      btnSubmit.disabled = true;
      btnSubmit.innerHTML = '<i data-lucide="loader"></i> Menyimpan...';
      if (typeof lucide !== 'undefined') lucide.createIcons();

      try {
        await GradingModule.submit(analysisResult);
        UI.toast('Hasil grading berhasil disimpan!', 'success');
        loadGradingHistory();
      } catch (err) {
        console.error(err);
        UI.toast('Gagal menyimpan hasil grading', 'error');
      } finally {
        btnSubmit.disabled = false;
        btnSubmit.innerHTML = '<i data-lucide="check-circle"></i> Simpan Hasil Grading';
        if (typeof lucide !== 'undefined') lucide.createIcons();
      }
    });

    const loadGradingHistory = async () => {
      const body = document.getElementById('grading-history-body');
      body.innerHTML = '<tr><td colspan="5" class="empty-state">Memuat data...</td></tr>';
      try {
        const history = await GradingModule.getHistory();
        const list = Array.isArray(history) ? history : [];
        if (list.length > 0) {
          body.innerHTML = list.map(h => `
            <tr>
              <td>${h.id?.substring(0, 8) || '-'}</td>
              <td><span class="commodity-tag">${h.method || '-'}</span></td>
              <td><span class="badge badge-${h.grade === 'A' ? 'success' : h.grade === 'B' ? 'warning' : 'danger'}">${h.grade}</span></td>
              <td>${h.confidence ? Math.round(h.confidence * 100) + '/100' : '-'}</td>
              <td>${UI.formatDate(h.graded_at)}</td>
            </tr>
          `).join('');
        } else {
          body.innerHTML = '<tr><td colspan="5" class="empty-state">Belum ada riwayat grading</td></tr>';
        }
      } catch (e) {
        console.error(e);
        body.innerHTML = '<tr><td colspan="5" class="empty-state">Gagal memuat riwayat</td></tr>';
      }
    };

    document.getElementById('btn-refresh-grading-history').addEventListener('click', loadGradingHistory);
    loadGradingHistory();
  }
};
