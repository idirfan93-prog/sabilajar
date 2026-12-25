document.addEventListener('alpine:init', () => {
  Alpine.data('siswaBelajar', () => ({
    user: null,
    loading: true,
    filterMapel: '',
    searchQuery: '',
    openVideoId: '',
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
      const q = this.searchQuery.trim().toLowerCase();
      return this.materiList.filter((m) => {
        if (this.filterMapel && String(m.Mapel) !== this.filterMapel) return false;
        if (q) {
          const hay = (String(m.Judul_Materi || '') + ' ' + String(m.Bab_Topik || '') + ' ' + String(m.Ringkasan || '')).toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
    },

    getTipeLabel(tipe) {
      if (tipe === 'video') return 'Video';
      if (tipe === 'pdf') return 'Modul PDF';
      if (tipe === 'link_cbt') return 'Link Tryout CBT';
      return 'Catatan';
    },

    getYoutubeEmbedUrl(url) {
      const raw = String(url || '').trim();
      if (!raw) return '';
      const match = raw.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
      return match ? ('https://www.youtube.com/embed/' + match[1]) : '';
    },

    toggleVideo(idMateri) {
      this.openVideoId = this.openVideoId === idMateri ? '' : idMateri;
    },

    logout() {
      window.SabilajarAuth.logout();
    }
  }));
});