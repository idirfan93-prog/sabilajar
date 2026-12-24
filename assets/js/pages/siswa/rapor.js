document.addEventListener('alpine:init', () => {
  Alpine.data('siswaRapor', () => ({
    user: null,
    loading: true,
    errorMessage: '',
    kehadiran: {
      hadir: 0,
      total: 0,
      persen: 0
    },
    lms: {
      materiSelesai: 0,
      rataRataKuis: 0
    },
    tryoutTka: [],
    selectedTryout: null,

    init() {
      const user = window.SabilajarAuth.requireRole(['siswa']);
      if (!user) return;
      this.user = user;
      this.loadRapor();
    },

    async loadRapor() {
      this.loading = true;
      this.errorMessage = '';
      const res = await window.SabilajarApi.swr(
        'rapor.get',
        {},
        'siswa_rapor',
        (data) => {
          if (data) {
            this.applyData(data);
            this.loading = false;
          }
        }
      );
      this.loading = false;
      if (!res.success && res.code !== 'UNAUTHORIZED') {
        this.errorMessage = res.message || 'Gagal memuat rapor belajar.';
      }
    },

    applyData(data) {
      this.kehadiran = data.kehadiran || { hadir: 0, total: 0, persen: 0 };
      this.lms = data.lms || { materiSelesai: 0, rataRataKuis: 0 };
      this.tryoutTka = Array.isArray(data.tryoutTka) ? data.tryoutTka : [];
      if (this.tryoutTka.length > 0) {
        if (!this.selectedTryout || !this.tryoutTka.some((t) => t.ID_Sync === this.selectedTryout.ID_Sync)) {
          this.selectedTryout = this.tryoutTka[this.tryoutTka.length - 1];
        }
      } else {
        this.selectedTryout = null;
      }
    },

    pilihTryout(item) {
      this.selectedTryout = item;
    },

    getCapaianBadge(val) {
      const n = Number(val) || 0;
      if (n >= 75) return 'badge-success';
      if (n >= 60) return 'badge-sky';
      return 'badge-warning';
    },

    formatTanggal(val) {
      return window.SabilajarUtils.formatTanggal(val);
    },

    logout() {
      window.SabilajarAuth.logout();
    }
  }));
});