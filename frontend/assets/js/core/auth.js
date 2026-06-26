const Auth = {
  getToken() {
    return sessionStorage.getItem('agrichain_token');
  },

  setToken(token) {
    sessionStorage.setItem('agrichain_token', token);
  },

  clear() {
    sessionStorage.removeItem('agrichain_token');
    Store.setUser(null);
  },

  isAuthenticated() {
    return !!this.getToken();
  },

  getTokenPayload() {
    try {
      const token = this.getToken();
      if (!token) return null;
      const payload = token.split('.')[1];
      return JSON.parse(atob(payload));
    } catch { return null; }
  },

  isTokenValid() {
    const payload = this.getTokenPayload();
    if (!payload || !payload.exp) return false;
    return payload.exp * 1000 > Date.now();
  },

  getRole() {
    const payload = this.getTokenPayload();
    return payload?.role || null;
  }
};
