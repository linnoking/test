const Store = {
  state: {
    user: null,
    route: window.location.hash || AppConfig.defaultRoute,
    notifications: [],
    weather: null,
    cache: {}
  },

  setUser(user) {
    this.state.user = user;
  },

  getUser() {
    return this.state.user;
  },

  setRoute(route) {
    this.state.route = route;
  },

  setNotifications(notifs) {
    this.state.notifications = notifs;
  },

  setWeather(data) {
    this.state.weather = data;
  },

  getCached(key, ttlMs = 300000) {
    const entry = this.state.cache[key];
    if (entry && Date.now() - entry.ts < ttlMs) return entry.data;
    return null;
  },

  setCache(key, data) {
    this.state.cache[key] = { data, ts: Date.now() };
  }
};
