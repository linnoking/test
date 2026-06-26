document.addEventListener('DOMContentLoaded', async () => {
  UI.init();
  UI.showLoading('Memuat aplikasi...');

  Router.register('/login', () => {
    UI.hideLoading();
    document.getElementById('sidebar').classList.add('hidden');
    document.getElementById('topbar').classList.add('hidden');
    LoginView.render();
  });

  Router.register('/dashboard', async () => {
    UI.hideLoading();
    showShell();
    updateBreadcrumb('Dashboard');
    const user = Store.getUser();
    if (user) {
      populateSidebar(user);
      populateNavigation(user.role);
      renderDashboardByRole(user);
    } else {
      window.location.hash = '#/login';
    }
  });

  Router.register('/lahan', async () => {
    UI.hideLoading();
    showShell();
    updateBreadcrumb('Lahan & Tanam');
    if (typeof LahanView !== 'undefined') LahanView.render();
  });

  Router.register('/forecast', async () => {
    UI.hideLoading();
    showShell();
    updateBreadcrumb('Prediksi Harga');
    if (typeof ForecastView !== 'undefined') ForecastView.render();
  });

  Router.register('/cuaca', async () => {
    UI.hideLoading();
    showShell();
    updateBreadcrumb('Cuaca');
    if (typeof CuacaView !== 'undefined') CuacaView.render();
  });

  Router.register('/matching', async () => {
    UI.hideLoading();
    showShell();
    updateBreadcrumb('Matching & Pre-Order');
    if (typeof MatchingView !== 'undefined') MatchingView.render();
  });

  Router.register('/routing', async () => {
    UI.hideLoading();
    showShell();
    updateBreadcrumb('Optimasi Rute');
    if (typeof RoutingView !== 'undefined') RoutingView.render();
  });

  Router.register('/grading', async () => {
    UI.hideLoading();
    showShell();
    updateBreadcrumb('Quality Grading');
    if (typeof GradingView !== 'undefined') GradingView.render();
  });

  Router.register('/disease', async () => {
    UI.hideLoading();
    showShell();
    updateBreadcrumb('Deteksi Penyakit');
    if (typeof DiseaseView !== 'undefined') DiseaseView.render();
  });

  Router.register('/traceability', async () => {
    UI.hideLoading();
    showShell();
    updateBreadcrumb('Traceability');
    if (typeof TraceabilityView !== 'undefined') TraceabilityView.render();
  });

  if (Auth.isAuthenticated()) {
    try {
      const user = await Api.getProfile();
      Store.setUser(user);
      populateSidebar(user);
      populateNavigation(user.role);
      initTopbarHandlers();
      loadWeatherWidget(user);
      loadNotifications();
      UI.hideLoading();
      Router.init();
      const currentRoute = window.location.hash.replace('#', '') || '/dashboard';
      if (currentRoute === '/dashboard' || currentRoute === '/' || currentRoute === '') {
        renderDashboardByRole(user);
      }
    } catch {
      Auth.clear();
      UI.hideLoading();
      window.location.hash = '#/login';
      Router.init();
    }
  } else {
    UI.hideLoading();
    Router.init();
  }
});

function showShell() {
  document.getElementById('sidebar').classList.remove('hidden');
  document.getElementById('topbar').classList.remove('hidden');
}

function updateBreadcrumb(text) {
  document.getElementById('breadcrumb').innerHTML = `<span>${text}</span>`;
}

function populateSidebar(user) {
  if (!user) return;
  const initials = (user.full_name || user.username || '?').split(' ').map(w => w[0]).join('').substring(0, 2).toUpperCase();
  document.getElementById('user-avatar-sidebar').textContent = initials;
  document.getElementById('user-name-sidebar').textContent = user.full_name || user.username;
  document.getElementById('user-role-badge').textContent = user.role;
  document.getElementById('topbar-avatar').textContent = initials;
  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) {
    logoutBtn.onclick = () => {
      Auth.clear();
      window.location.hash = '#/login';
    };
  }
}

function populateNavigation(role) {
  const nav = document.getElementById('sidebar-nav');
  if (!nav) return;
  const menus = {
    petani: [
      { label: 'Menu', type: 'section' },
      { icon: 'layout-dashboard', label: 'Dashboard', route: '/dashboard' },
      { icon: 'sprout', label: 'Lahan & Tanam', route: '/lahan' },
      { icon: 'trending-up', label: 'Prediksi Harga', route: '/forecast' },
      { icon: 'cloud-sun', label: 'Cuaca', route: '/cuaca' },
      { label: 'Aktivitas', type: 'section' },
      { icon: 'scan-line', label: 'Quality Grading', route: '/grading' },
      { icon: 'bug', label: 'Deteksi Penyakit', route: '/disease' },
      { icon: 'link', label: 'Traceability', route: '/traceability' }
    ],
    pembeli: [
      { label: 'Menu', type: 'section' },
      { icon: 'layout-dashboard', label: 'Dashboard', route: '/dashboard' },
      { icon: 'map-pin', label: 'Heatmap Panen', route: '/forecast' },
      { label: 'Transaksi', type: 'section' },
      { icon: 'shopping-cart', label: 'Demand & Pre-Order', route: '/matching' },
      { icon: 'truck', label: 'Optimasi Rute', route: '/routing' },
      { icon: 'link', label: 'Traceability', route: '/traceability' }
    ],
    dinas: [
      { label: 'Menu', type: 'section' },
      { icon: 'layout-dashboard', label: 'Dashboard', route: '/dashboard' },
      { icon: 'map', label: 'Monitoring Regional', route: '/forecast' },
      { icon: 'truck', label: 'Optimasi Rute', route: '/routing' },
      { icon: 'trending-up', label: 'Tren Harga', route: '/forecast' },
      { icon: 'link', label: 'Traceability', route: '/traceability' }
    ],
    fintech: [
      { label: 'Menu', type: 'section' },
      { icon: 'layout-dashboard', label: 'Dashboard', route: '/dashboard' },
      { icon: 'credit-card', label: 'Skor Kredit Petani', route: '/dashboard' },
      { icon: 'users', label: 'Data Petani', route: '/dashboard' },
      { icon: 'link', label: 'Traceability', route: '/traceability' }
    ],
    admin: [
      { label: 'Menu', type: 'section' },
      { icon: 'layout-dashboard', label: 'Dashboard', route: '/dashboard' },
      { label: 'Modul', type: 'section' },
      { icon: 'trending-up', label: 'Prediksi Harga', route: '/forecast' },
      { icon: 'shopping-cart', label: 'Matching', route: '/matching' },
      { icon: 'truck', label: 'Routing', route: '/routing' },
      { icon: 'scan-line', label: 'Grading', route: '/grading' },
      { icon: 'bug', label: 'Disease', route: '/disease' },
      { icon: 'link', label: 'Traceability', route: '/traceability' },
      { label: 'Sistem', type: 'section' },
      { icon: 'users', label: 'User Management', route: '/dashboard' }
    ]
  };
  const items = menus[role] || menus.petani;
  nav.innerHTML = items.map(item => {
    if (item.type === 'section') return `<div class="nav-section-label">${item.label}</div>`;
    const active = window.location.hash === `#${item.route}` ? 'active' : '';
    return `<div class="nav-item ${active}" onclick="navigateTo('${item.route}')"><i data-lucide="${item.icon}"></i><span class="nav-label">${item.label}</span></div>`;
  }).join('');
  if (typeof lucide !== 'undefined') lucide.createIcons();
}

function navigateTo(route) {
  window.location.hash = `#${route}`;
  document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
  event.currentTarget?.classList.add('active');
}

function renderDashboardByRole(user) {
  const page = document.getElementById('page-content');
  const role = user.role;
  if (role === 'petani' && typeof DashboardFarmer !== 'undefined') DashboardFarmer.render(page, user);
  else if (role === 'pembeli' && typeof DashboardBuyer !== 'undefined') DashboardBuyer.render(page, user);
  else if (role === 'dinas' && typeof DashboardDinas !== 'undefined') DashboardDinas.render(page, user);
  else if (role === 'fintech' && typeof DashboardFintech !== 'undefined') DashboardFintech.render(page, user);
  else if (role === 'admin' && typeof DashboardAdmin !== 'undefined') DashboardAdmin.render(page, user);
  else page.innerHTML = `<div class="dashboard-header"><div><h2>Selamat datang, ${user.full_name || user.username}!</h2><p>Role: ${user.role}</p></div></div>`;
}

function initTopbarHandlers() {
  const notifBtn = document.getElementById('notif-btn');
  const notifPanel = document.getElementById('notif-panel');
  const markReadBtn = document.getElementById('mark-read-btn');
  if (notifBtn && notifPanel) {
    notifBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      notifPanel.classList.toggle('hidden');
    });
    document.addEventListener('click', (e) => {
      if (!notifPanel.contains(e.target) && e.target !== notifBtn) notifPanel.classList.add('hidden');
    });
  }
  if (markReadBtn) {
    markReadBtn.addEventListener('click', async () => {
      try {
        await Api.markNotificationsRead();
        document.getElementById('notif-badge')?.classList.add('hidden');
        document.getElementById('notif-list').innerHTML = '<div class="notif-empty">Tidak ada notifikasi</div>';
      } catch (e) { console.error(e); }
    });
  }
  const sidebarToggle = document.getElementById('sidebar-toggle');
  const sidebar = document.getElementById('sidebar');
  if (sidebarToggle && sidebar) {
    sidebarToggle.addEventListener('click', () => sidebar.classList.toggle('collapsed'));
  }
  const mobileMenuBtn = document.getElementById('mobile-menu-btn');
  if (mobileMenuBtn && sidebar) {
    mobileMenuBtn.addEventListener('click', () => sidebar.classList.toggle('open'));
  }
}

async function loadWeatherWidget(user) {
  try {
    const province = user?.province || 'Jawa Barat';
    const district = user?.district || '';
    const data = await Api.getWeather(province, district);
    Store.setWeather(data);
    const widget = document.getElementById('weather-mini-text');
    if (widget && data?.forecast?.[0]) {
      widget.textContent = `${data.forecast[0].temp_max}\u00B0C`;
    }
  } catch (e) { console.error('Weather widget error:', e); }
}

async function loadNotifications() {
  try {
    const notifs = await Api.getNotifications();
    const list = Array.isArray(notifs) ? notifs : [];
    const badge = document.getElementById('notif-badge');
    const notifList = document.getElementById('notif-list');
    const unread = list.filter(n => !n.is_read).length;
    if (badge) {
      if (unread > 0) { badge.textContent = unread; badge.classList.remove('hidden'); }
      else badge.classList.add('hidden');
    }
    if (notifList) {
      if (list.length === 0) {
        notifList.innerHTML = '<div class="notif-empty">Tidak ada notifikasi</div>';
      } else {
        notifList.innerHTML = list.slice(0, 10).map(n => `
          <div class="notif-item ${n.is_read ? '' : 'unread'}">
            <div class="notif-item-title">${n.title || 'Notifikasi'}</div>
            <div class="notif-item-msg">${n.message || ''}</div>
            <div class="notif-item-time">${UI.formatDate(n.created_at)}</div>
          </div>
        `).join('');
      }
    }
  } catch (e) { console.error('Notifications error:', e); }
}
