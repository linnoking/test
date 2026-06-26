const Api = {
  baseUrl: 'http://localhost:3001/api',

  async request(method, path, body = null) {
    const headers = { 'Content-Type': 'application/json' };
    const token = Auth.getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const opts = { method, headers };
    if (body && method !== 'GET') opts.body = JSON.stringify(body);
    const res = await fetch(`${this.baseUrl}${path}`, opts);
    const text = await res.text();
    let data;
    try { data = text ? JSON.parse(text) : {}; } catch { data = {}; }
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return data;
  },

  login(username, password) {
    return this.request('POST', '/auth/login', { username, password });
  },

  getProfile() {
    return this.request('GET', '/auth/me');
  },

  getNotifications() {
    return this.request('GET', '/auth/notifications');
  },

  markNotificationsRead() {
    return this.request('PUT', '/auth/notifications/read');
  },

  getFarms() {
    return this.request('GET', '/farms');
  },

  createFarm(data) {
    return this.request('POST', '/farms', data);
  },

  getFarmById(id) {
    return this.request('GET', `/farms/${id}`);
  },

  getHarvests(params = {}) {
    const q = new URLSearchParams(params).toString();
    return this.request('GET', `/harvest${q ? '?' + q : ''}`);
  },

  createHarvest(data) {
    return this.request('POST', '/harvest', data);
  },

  updateHarvest(id, data) {
    return this.request('PUT', `/harvest/${id}`, data);
  },

  getForecastPrice(commodity, weeks) {
    return this.request('GET', `/harvest/forecast/price?commodity=${encodeURIComponent(commodity)}&weeks=${weeks || 4}`);
  },

  getHeatmapData() {
    return this.request('GET', '/harvest/heatmap/data');
  },

  getHarvestStats() {
    return this.request('GET', '/harvest/stats/aggregate');
  },

  getDemands(params = {}) {
    const q = new URLSearchParams(params).toString();
    return this.request('GET', `/matching/demands${q ? '?' + q : ''}`);
  },

  createDemand(data) {
    return this.request('POST', '/matching/demands', data);
  },

  runMatching(demandId) {
    return this.request('GET', `/matching/run/${demandId}`);
  },

  getMatches(params = {}) {
    const q = new URLSearchParams(params).toString();
    return this.request('GET', `/matching/matches${q ? '?' + q : ''}`);
  },

  confirmMatch(matchId) {
    return this.request('POST', `/matching/confirm/${matchId}`);
  },

  optimizeRoute(k, name) {
    return this.request('POST', '/routing/optimize', { k, name });
  },

  getRoutingSessions() {
    return this.request('GET', '/routing/sessions');
  },

  submitGrading(data) {
    return this.request('POST', '/grading', data);
  },

  getGradingHistory() {
    return this.request('GET', '/grading');
  },

  submitDisease(data) {
    return this.request('POST', '/disease', data);
  },

  getDiseaseHistory() {
    return this.request('GET', '/disease');
  },

  getBatches() {
    return this.request('GET', '/traceability/batches');
  },

  getBatchChain(batchId) {
    return this.request('GET', `/traceability/${batchId}`);
  },

  verifyBatch(batchId) {
    return this.request('GET', `/traceability/${batchId}/verify`);
  },

  createBatch(data) {
    return this.request('POST', '/traceability/new', data);
  },

  appendBlock(batchId, data) {
    return this.request('POST', `/traceability/${batchId}/append`, data);
  },

  getWeather(province, district) {
    return this.request('GET', `/weather?province=${encodeURIComponent(province || '')}&district=${encodeURIComponent(district || '')}`);
  },

  getAdminDashboard() {
    return this.request('GET', '/admin/dashboard');
  },

  getUsers() {
    return this.request('GET', '/admin/users');
  },

  toggleUser(id) {
    return this.request('PUT', `/admin/users/${id}/toggle`);
  },

  getFarmers() {
    return this.request('GET', '/users/farmers');
  },

  getFintechCredit(farmerId) {
    return this.request('GET', `/fintech/credit/${farmerId}`);
  },

  getFintechFarmers() {
    return this.request('GET', '/fintech/farmers');
  }
};
