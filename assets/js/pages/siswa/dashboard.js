document.addEventListener('alpine:init', () => {
  Alpine.data('siswaDashboard', () => ({
    user: null,
    loading: true,
    errorMessage: '',
    stats: {
      bulan: '',
      idKelas: '',
      totalMateri: 0,
      materiSelesai: 0,
      totalTryout: 0,
      skorTerakhir: null
    },

    init() {
      const user = window.SabilajarAuth.requireRole(['siswa']);
      if (!user) return;
      this.user = user;
      this.loadDashboard();
    },

    get persenProgres() {
      if (!this.stats.totalMateri) return 0;
      return Math.round((this.stats.materiSelesai / this.stats.totalMateri) * 100);
    },

    async loadDashboard() {
      this.errorMessage = '';
      const res = await window.SabilajarApi.swr(
        'dashboard.load',
        {},
        'siswa_dashboard',
        (data) => {
          if (data) {
            this.stats = { ...this.stats, ...data };
            this.loading = false;
          }
        }
      );
      this.loading = false;
      if (!res.success && res.code !== 'UNAUTHORIZED') {
        this.errorMessage = res.message || 'Gagal memuat beranda siswa.';
      }
    },

    logout() {
      window.SabilajarAuth.logout();
    }
  }));
});