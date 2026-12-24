document.addEventListener('alpine:init', () => {
  Alpine.data('adminDashboard', () => ({
    user: null,
    loading: true,
    syncing: false,
    toastMessage: '',
    toastTimer: null,
    errorMessage: '',
    stats: {
      bulan: '',
      siswaAktif: 0,
      tentorAktif: 0,
      totalKelas: 0,
      sesiPending: 0,
      sppBelumLunas: 0,
      pemasukanBulanIni: 0,
      pengeluaranBulanIni: 0,
      profitBulanIni: 0,
      lastCbtSync: ''
    },

    init() {
      const user = window.SabilajarAuth.requireRole(['admin']);
      if (!user) return;
      this.user = user;
      this.loadDashboard();
    },

    async loadDashboard() {
      this.errorMessage = '';
      const res = await window.SabilajarApi.swr(
        'dashboard.load',
        {},
        'admin_dashboard',
        (data) => {
          if (data) {
            this.stats = { ...this.stats, ...data };
            this.loading = false;
          }
        }
      );
      this.loading = false;
      if (!res.success && res.code !== 'UNAUTHORIZED') {
        this.errorMessage = res.message || 'Gagal memuat ringkasan dashboard.';
      }
    },

    async syncCbt() {
      if (this.syncing) return;
      this.syncing = true;
      this.errorMessage = '';
      const res = await window.SabilajarApi.call('cbt.sync', {});
      this.syncing = false;

      if (!res.success) {
        this.showToast(res.message || 'Sinkronisasi CBT gagal.');
        return;
      }
      this.stats.lastCbtSync = res.data && res.data.lastSync ? res.data.lastSync : this.stats.lastCbtSync;
      this.showToast(res.message || 'Sinkronisasi CBT selesai.');
      this.loadDashboard();
    },

    formatRupiah(val) {
      return window.SabilajarUtils.formatRupiah(val);
    },

    formatTanggal(val) {
      return window.SabilajarUtils.formatTanggal(val);
    },

    showToast(msg) {
      this.toastMessage = msg;
      clearTimeout(this.toastTimer);
      this.toastTimer = setTimeout(() => {
        this.toastMessage = '';
      }, 3500);
    },

    logout() {
      window.SabilajarAuth.logout();
    }
  }));
});