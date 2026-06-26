const Router = {
  routes: {},

  init() {
    window.addEventListener('hashchange', () => this.navigate(window.location.hash));
    this.navigate(window.location.hash || AppConfig.defaultRoute);
  },

  register(route, handler) {
    this.routes[route] = handler;
  },

  navigate(hash) {
    const route = hash.replace('#', '') || '/login';
    Store.setRoute(route);
    const handler = this.routes[route] || this.routes['/login'];
    if (handler) handler();
  }
};
