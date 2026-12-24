document.addEventListener('alpine:init', () => {
  Alpine.data('tentorHonor', () => ({
    user: null,
    loading: true,
    bulanFilter: window.SabilajarUtils.currentMonthLocal(),
    errorMessage: '',
    rekap: null,

    init() {
      const user = window.SabilajarAuth.requireRole(['tentor']);
      if (!user) return;
      this.user = user;
      this.loadHonor();
    },

    async loadHonor() {
      this.loading = true;
      this.errorMessage = '';
      const res = await window.SabilajarApi.call('honor.rekap', {
        bulan: this.bulanFilter
      });
      this.loading = false;

      if (res.success && Array.isArray(res.data)) {
        this.rekap = res.data.length > 0 ? res.data[0] : null;
      } else if (!res.success && res.code !== 'UNAUTHORIZED') {
        this.errorMessage = res.message || 'Gagal memuat rekap honor.';
      }
    },

    formatRupiah(val) {
      return window.SabilajarUtils.formatRupiah(val);
    },

    logout() {
      window.SabilajarAuth.logout();
    }
  }));
});