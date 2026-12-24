document.addEventListener('alpine:init', () => {
  Alpine.data('tentorDashboard', () => ({
    user: null,
    loading: true,
    errorMessage: '',
    stats: {
      bulan: '',
      kelas: [],
      sesiValidBulanIni: 0,
      sesiPending: 0
    },

    init() {
      const user = window.SabilajarAuth.requireRole(['tentor']);
      if (!user) return;
      this.user = user;
      this.loadDashboard();
    },

    async loadDashboard() {
      this.errorMessage = '';
      const res = await window.SabilajarApi.swr(
        'dashboard.load',
        {},
        'tentor_dashboard',
        (data) => {
          if (data) {
            this.stats = { ...this.stats, ...data };
            this.loading = false;
          }
        }
      );
      this.loading = false;
      if (!res.success && res.code !== 'UNAUTHORIZED') {
        this.errorMessage = res.message || 'Gagal memuat dashboard tentor.';
      }
    },

    logout() {
      window.SabilajarAuth.logout();
    }
  }));
});