window.SabilajarAuth = {
  getToken() {
    return localStorage.getItem(window.SABILAJAR_CONFIG.STORAGE_TOKEN_KEY) || '';
  },

  getUser() {
    const raw = localStorage.getItem(window.SABILAJAR_CONFIG.STORAGE_USER_KEY);
    return window.SabilajarUtils.safeJsonParse(raw, null);
  },

  saveSession(token, user) {
    localStorage.setItem(window.SABILAJAR_CONFIG.STORAGE_TOKEN_KEY, token);
    localStorage.setItem(window.SABILAJAR_CONFIG.STORAGE_USER_KEY, JSON.stringify(user));
  },

  clearSession() {
    localStorage.removeItem(window.SABILAJAR_CONFIG.STORAGE_TOKEN_KEY);
    localStorage.removeItem(window.SABILAJAR_CONFIG.STORAGE_USER_KEY);
    window.SabilajarApi.clearCache();
  },

  getHomeByRole(role) {
    return window.SABILAJAR_CONFIG.ROLE_HOME[role] || '/login';
  },

  requireRole(allowedRoles = []) {
    const token = this.getToken();
    const user = this.getUser();
    if (!token || !user) {
      window.location.href = '/login';
      return null;
    }
    if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
      window.location.href = this.getHomeByRole(user.role);
      return null;
    }
    return user;
  },

  async logout() {
    await window.SabilajarApi.call('auth.logout', {}, { skipAuthRedirect: true });
    this.clearSession();
    window.location.href = '/login';
  }
};