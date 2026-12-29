document.addEventListener('alpine:init', () => {
  Alpine.data('siswaBelajar', () => ({
    user: null,
        loading: true,
    activeSection: 'hub',
    filterMapel: '',
    searchQuery: '',
    openVideoId: '',
    showReaderModal: false,
    readerMateri: null,
    errorMessage: '',
    materiList: [],

    init() {
      const user = window.SabilajarAuth.requireRole(['siswa']);
      if (!user) return;
      this.user = user;
      this.loadMateri();
      if (window.SabilajarUI && window.SabilajarUI.refreshIcons) {
        this.$nextTick(() => window.SabilajarUI.refreshIcons());
      }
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

    getExcerpt(raw) {
      if (!raw) return 'Buka materi untuk membaca isi lengkap lalu kerjakan latihan soal.';
      if (window.SabilajarEditor && typeof window.SabilajarEditor.stripToExcerpt === 'function') {
        return window.SabilajarEditor.stripToExcerpt(raw, 140) || 'Buka materi untuk membaca isi lengkap lalu kerjakan latihan soal.';
      }
      const text = String(raw).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      return text.length > 140 ? text.slice(0, 140) + '...' : text;
    },

    getReaderHtml() {
      if (!this.readerMateri || !this.readerMateri.Ringkasan) {
        return '<p><em>Belum ada isi catatan materi.</em></p>';
      }
      return window.SabilajarEditor
        ? window.SabilajarEditor.sanitizeHtml(this.readerMateri.Ringkasan)
        : this.readerMateri.Ringkasan;
    },

    openReader(materi) {
      this.readerMateri = materi;
      this.showReaderModal = true;
      if (window.SabilajarUI && window.SabilajarUI.refreshIcons) {
        this.$nextTick(() => window.SabilajarUI.refreshIcons());
      }
    },

        closeReader() {
      this.showReaderModal = false;
      this.readerMateri = null;
    },

    openSection(section) {
      this.activeSection = section;
      if (window.SabilajarUI && window.SabilajarUI.refreshIcons) {
        this.$nextTick(() => window.SabilajarUI.refreshIcons());
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },

    backToHub() {
      this.activeSection = 'hub';
      this.openVideoId = '';
      if (window.SabilajarUI && window.SabilajarUI.refreshIcons) {
        this.$nextTick(() => window.SabilajarUI.refreshIcons());
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },

    notifyComingSoon(namaFitur) {
      const msg = namaFitur + ' sedang dalam pengembangan. Yuk belajar lewat Materi & Kuis dulu!';
      if (window.SabilajarUI && typeof window.SabilajarUI.toast === 'function') {
        window.SabilajarUI.toast(msg, 'info');
      }
    },

    logout() {

      window.SabilajarAuth.logout();
    }
  }));
});