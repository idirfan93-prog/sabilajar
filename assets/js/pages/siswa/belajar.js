document.addEventListener('alpine:init', () => {
  Alpine.data('siswaBelajar', () => ({
    user: null,
    loading: true,
    filterMapel: '',
    errorMessage: '',
    materiList: [],

    init() {
      const user = window.SabilajarAuth.requireRole(['siswa']);
      if (!user) return;
      this.user = user;
      this.loadMateri();
    },

    async loadMateri() {
      this.errorMessage = '';
      const res = await window.SabilajarApi.swr(
        'lms.list',
        {},
        'siswa_lms',
        (data) => {
          if (Array.isArray(data)) {
            this.materiList = data;
            this.loading = false;
          }
        }
      );
      this.loading = false;
      if (!res.success && res.code !== 'UNAUTHORIZED') {
        this.errorMessage = res.message || 'Gagal memuat daftar materi.';
      }
    },

    get mapelOptions() {
      const set = new Set();
      this.materiList.forEach((m) => {
        if (m.Mapel) set.add(m.Mapel);
      });
      return Array.from(set);
    },

    get filteredMateri() {
      if (!this.filterMapel) return this.materiList;
      return this.materiList.filter((m) => String(m.Mapel) === this.filterMapel);
    },

    getTipeLabel(tipe) {
      if (tipe === 'video') return 'Video';
      if (tipe === 'pdf') return 'Modul PDF';
      if (tipe === 'link_cbt') return 'Link Tryout CBT';
      return 'Catatan';
    },

    logout() {
      window.SabilajarAuth.logout();
    }
  }));
});