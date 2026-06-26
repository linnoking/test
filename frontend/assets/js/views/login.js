const LoginView = {
  render() {
    const page = document.getElementById('page-content');
    page.innerHTML = `
      <section class="page-shell">
        <div class="page-panel">
          <div style="font-size:3rem;margin-bottom:var(--space-4)">&#x1F33E;</div>
          <h1>Selamat datang di AgriChain</h1>
          <p>Masuk untuk melanjutkan ke dashboard Anda.</p>
          <div id="login-error" class="alert alert-error" style="display:none;margin-bottom:var(--space-4)"></div>
          <form id="login-form">
            <div class="form-group">
              <label class="form-label">Username atau Email</label>
              <input type="text" id="login-username" class="form-input" placeholder="Masukkan username" required autocomplete="username" />
            </div>
            <div class="form-group">
              <label class="form-label">Password</label>
              <input type="password" id="login-password" class="form-input" placeholder="Masukkan password" required autocomplete="current-password" />
            </div>
            <button type="submit" id="login-button" class="btn btn-primary btn-lg w-full">Masuk</button>
          </form>
          <div style="margin-top:var(--space-6);padding-top:var(--space-5);border-top:1px solid var(--border-subtle)">
            <p style="font-size:0.8125rem;color:var(--text-muted);margin-bottom:var(--space-3)">Demo Credentials:</p>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:var(--space-2);font-size:0.8125rem;color:var(--text-secondary)">
              <span><code>budi_petani</code> / <code>demo1234</code></span>
              <span><code>koperasi_tani</code> / <code>demo1234</code></span>
              <span><code>dinas_jabar</code> / <code>demo1234</code></span>
              <span><code>agrihub_finance</code> / <code>demo1234</code></span>
              <span><code>admin</code> / <code>admin1234</code></span>
            </div>
          </div>
        </div>
      </section>
    `;
    document.getElementById('login-form').addEventListener('submit', (e) => this.handleSubmit(e));
  },

  async handleSubmit(e) {
    e.preventDefault();
    const btn = document.getElementById('login-button');
    const errBox = document.getElementById('login-error');
    const username = document.getElementById('login-username').value.trim();
    const password = document.getElementById('login-password').value;

    btn.classList.add('btn-loading');
    btn.disabled = true;
    errBox.style.display = 'none';

    try {
      const result = await Api.login(username, password);
      Auth.setToken(result.token);
      Store.setUser(result.user);
      populateSidebar(result.user);
      populateNavigation(result.user.role);
      initTopbarHandlers();
      window.location.hash = '#/dashboard';
    } catch (err) {
      errBox.textContent = err.message || 'Login gagal. Periksa username dan password.';
      errBox.style.display = 'flex';
    } finally {
      btn.classList.remove('btn-loading');
      btn.disabled = false;
    }
  }
};
