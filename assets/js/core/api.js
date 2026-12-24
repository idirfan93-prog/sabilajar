window.SabilajarApi = {
  getCache(cacheKey) {
    const fullKey = window.SABILAJAR_CONFIG.CACHE_PREFIX + cacheKey;
    return window.SabilajarUtils.safeJsonParse(localStorage.getItem(fullKey), null);
  },

  setCache(cacheKey, data) {
    const fullKey = window.SABILAJAR_CONFIG.CACHE_PREFIX + cacheKey;
    try {
      localStorage.setItem(fullKey, JSON.stringify(data));
    } catch (e) {}
  },

  clearCache(cacheKey) {
    const prefix = window.SABILAJAR_CONFIG.CACHE_PREFIX;
    if (cacheKey) {
      localStorage.removeItem(prefix + cacheKey);
      return;
    }
    const keysToRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(prefix)) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));
  },

  async call(action, payload = {}, options = {}) {
    const cfg = window.SABILAJAR_CONFIG;
    if (!cfg.API_URL || cfg.API_URL.includes('GANTI_DENGAN_URL')) {
      return {
        success: false,
        data: null,
        message: 'API_URL belum dikonfigurasi di assets/js/core/config.js.',
        code: 'CONFIG_MISSING'
      };
    }

    const token = localStorage.getItem(cfg.STORAGE_TOKEN_KEY) || '';
    const body = JSON.stringify({
      action,
      token,
      payload
    });

    try {
      const res = await fetch(cfg.API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8'
        },
        body
      });

      const result = await res.json();
      if (!result.success && result.code === 'UNAUTHORIZED' && !options.skipAuthRedirect) {
        window.SabilajarAuth.clearSession();
        window.location.href = '/login';
        return result;
      }

      if (result.success && options.cacheKey) {
        this.setCache(options.cacheKey, result.data);
      }

      return result;
    } catch (err) {
      return {
        success: false,
        data: null,
        message: 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda.',
        code: 'NETWORK_ERROR'
      };
    }
  },

  async swr(action, payload, cacheKey, onData) {
    const cached = this.getCache(cacheKey);
    if (cached !== null && typeof onData === 'function') {
      onData(cached, true);
    }
    const res = await this.call(action, payload, { cacheKey });
    if (res.success && typeof onData === 'function') {
      onData(res.data, false);
    }
    return res;
  }
};