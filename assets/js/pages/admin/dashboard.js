document.addEventListener('alpine:init', () => {
  Alpine.data('adminDashboard', () => ({
    user: null,
    loading: true,
    syncing: false,
    toastMessage: '',
    toastTimer: null,
    errorMessage: '',
    todayLabel: '',
    masukanBaru: 0,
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

    get statusMessage() {
      const pending = [];
      if (this.stats.sesiPending > 0) {
        pending.push(this.stats.sesiPending + ' jurnal pending');
      }
      if (this.masukanBaru > 0) {
        pending.push(this.masukanBaru + ' masukan baru');
      }
      if (pending.length === 0) {
        return 'Semua aman — belum ada tugas tertunda hari ini.';
      }
      return 'Ada ' + pending.join(' dan ') + ' yang perlu segera dicek.';
    },

    formatToday() {
      try {
        return new Date().toLocaleDateString('id-ID', {
          weekday: 'long',
          day: 'numeric',
          month: 'short',
          year: 'numeric'
        });
      } catch (err) {
        return '';
      }
    },

    init() {
      const user = window.SabilajarAuth.requireRole(['admin']);
      if (!user) return;
      this.user = user;
      this.todayLabel = this.formatToday();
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
            if (window.SabilajarUI && typeof window.SabilajarUI.setNavBadge === 'function') {
              window.SabilajarUI.setNavBadge('/admin/tentor', this.stats.sesiPending);
            }
          }
        }
      );
      this.loading = false;
      if (!res.success && res.code !== 'UNAUTHORIZED') {
        this.errorMessage = res.message || 'Gagal memuat ringkasan dashboard.';
      }

      try {
        const fbRes = await window.SabilajarApi.call('feedback.list', { Status: 'Baru' });
        if (fbRes && fbRes.success && Array.isArray(fbRes.data)) {
          this.masukanBaru = fbRes.data.filter(
            (item) => String(item.Status || '').toLowerCase() === 'baru'
          ).length;
          if (window.SabilajarUI && typeof window.SabilajarUI.setNavBadge === 'function') {
            window.SabilajarUI.setNavBadge('/admin/masukan', this.masukanBaru);
          }
        }
      } catch (err) {}

      if (window.SabilajarUI && typeof window.SabilajarUI.refreshIcons === 'function') {
        this.$nextTick(() => window.SabilajarUI.refreshIcons());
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

    showToast(msg, type) {
      if (window.SabilajarUI && typeof window.SabilajarUI.toast === 'function') {
        window.SabilajarUI.toast(msg, type || 'info');
        return;
      }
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