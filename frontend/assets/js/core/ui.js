const UI = {
  loadingScreen: null,
  loadingBar: null,
  loadingStatus: null,

  init() {
    this.loadingScreen = document.getElementById('loading-screen');
    this.loadingBar = document.getElementById('loading-bar-fill');
    this.loadingStatus = document.getElementById('loading-status');
  },

  showLoading(message = 'Memuat sistem...') {
    this.init();
    if (this.loadingScreen) {
      this.loadingStatus.textContent = message;
      this.loadingScreen.style.display = 'flex';
      this.loadingScreen.style.opacity = '1';
      this.loadingScreen.style.pointerEvents = 'all';
      this.loadingBar.style.width = '0%';
      requestAnimationFrame(() => this.loadingBar.style.width = '80%');
    }
  },

  hideLoading() {
    this.init();
    if (this.loadingScreen) {
      this.loadingBar.style.width = '100%';
      setTimeout(() => {
        this.loadingScreen.style.opacity = '0';
        this.loadingScreen.style.pointerEvents = 'none';
        this.loadingScreen.style.display = 'none';
      }, 250);
    }
  },

  toast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const icons = { success: '\u2705', error: '\u274C', warning: '\u26A0\uFE0F', info: '\u2139\uFE0F' };
    const el = document.createElement('div');
    el.className = `toast toast-${type}`;
    el.innerHTML = `
      <span class="toast-icon">${icons[type] || icons.info}</span>
      <div class="toast-body">
        <div class="toast-msg">${message}</div>
      </div>
      <button class="toast-close" onclick="this.parentElement.remove()">\u00D7</button>
    `;
    container.appendChild(el);
    setTimeout(() => el.remove(), 4000);
  },

  openModal(content) {
    const overlay = document.getElementById('modal-overlay');
    const box = document.getElementById('modal-content');
    if (overlay && box) {
      box.innerHTML = content;
      overlay.classList.remove('hidden');
      document.getElementById('modal-close')?.addEventListener('click', () => this.closeModal());
      overlay.addEventListener('click', (e) => { if (e.target === overlay) this.closeModal(); });
    }
  },

  closeModal() {
    document.getElementById('modal-overlay')?.classList.add('hidden');
  },

  formatDate(dateStr) {
    if (!dateStr) return '-';
    const d = new Date(dateStr);
    return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  },

  formatDateTime(dateStr) {
    if (!dateStr) return '-';
    const d = new Date(dateStr);
    return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  },

  formatNumber(num) {
    if (num === null || num === undefined) return '-';
    return Number(num).toLocaleString('id-ID');
  },

  formatTon(ton) {
    if (!ton && ton !== 0) return '-';
    return `${Number(ton).toLocaleString('id-ID', { maximumFractionDigits: 1 })} ton`;
  },

  setStatusBadge(status) {
    return `<span class="status-badge status-${status}">${status}</span>`;
  },

  setGradeBadge(grade) {
    const cls = { A: 'badge-grade-a', B: 'badge-grade-b', C: 'badge-grade-c' };
    return `<span class="badge ${cls[grade] || 'badge-neutral'}">Grade ${grade}</span>`;
  },

  getWeatherIcon(condition) {
    if (!condition) return '\u2601\uFE0F';
    const c = condition.toLowerCase();
    if (c.includes('badai') || c.includes('petir')) return '\u26C8\uFE0F';
    if (c.includes('cerah')) return '\u2600\uFE0F';
    if (c.includes('hujan lebat')) return '\u26C8\uFE0F';
    if (c.includes('hujan')) return '\uD83C\uDF27\uFE0F';
    if (c.includes('mendung')) return '\u2601\uFE0F';
    if (c.includes('berawan')) return '\u26C5\uFE0F';
    if (c.includes('salju')) return '\u2744\uFE0F';
    return '\uD83C\uDF24\uFE0F';
  }
};
