document.addEventListener('alpine:init', () => {
  Alpine.data('siswaBelajar', () => ({
    user: null,
        loading: true,
        activeSection: 'hub',
    selectedElemen: '',
    filterMapel: '',
    searchQuery: '',
    openBabKey: '',

    openVideoId: '',
    readerMateri: null,
    feedbackModalOpen: false,
    feedbackStep: 'choice',
    feedbackNote: '',
    feedbackError: '',
    feedbackSubmitting: false,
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

        getElemenInfo(babTopik) {
      const raw = String(babTopik || '').trim();
      const match = raw.match(/^\[([^\]]+)\]/);
      const tag = match ? match[1].trim().toLowerCase() : '';
      if (tag === 'bilangan') return { key: 'bilangan', label: 'Bilangan', order: 1 };
      if (tag === 'geometri' || tag === 'pengukuran' || tag === 'geometri & pengukuran') {
        return { key: 'geometri_pengukuran', label: 'Geometri & Pengukuran', order: 2 };
      }
      if (tag === 'data') return { key: 'data', label: 'Data', order: 3 };
      if (tag) return { key: tag, label: match[1].trim(), order: 9 };
      return { key: 'umum', label: 'Umum', order: 10 };
    },

    getLevelLabel(judul) {
      const match = String(judul || '').trim().match(/^\[([^\]]+)\]/);
      return match ? match[1].trim() : '';
    },

    getCleanJudul(judul) {
      return String(judul || '').replace(/^\[[^\]]+\]\s*/, '').trim();
    },

    getCleanBab(babTopik) {
      return String(babTopik || '').replace(/^\[[^\]]+\]\s*/, '').trim();
    },

    get elemenList() {
      const map = {};
      this.materiList.forEach((m) => {
        const info = this.getElemenInfo(m.Bab_Topik);
        if (!map[info.key]) {
          map[info.key] = {
            key: info.key,
            label: info.label,
            order: info.order,
            total: 0,
            selesai: 0,
            percent: 0
          };
        }
        map[info.key].total += 1;
        if (m.Status_Materi === 'selesai') {
          map[info.key].selesai += 1;
        }
      });
      return Object.values(map)
        .map((item) => {
          item.percent = item.total > 0 ? Math.round((item.selesai / item.total) * 100) : 0;
          return item;
        })
        .sort((a, b) => a.order - b.order);
    },

    get selectedElemenLabel() {
      const found = this.elemenList.find((e) => e.key === this.selectedElemen);
      return found ? found.label : 'Semua Elemen';
    },

    get filteredMateri() {
      const q = this.searchQuery.trim().toLowerCase();
      return this.materiList
        .filter((m) => {
          if (this.selectedElemen) {
            const info = this.getElemenInfo(m.Bab_Topik);
            if (info.key !== this.selectedElemen) return false;
          }
          if (this.filterMapel && String(m.Mapel) !== this.filterMapel) return false;
          if (q) {
            const hay = (String(m.Judul_Materi || '') + ' ' + String(m.Bab_Topik || '') + ' ' + String(m.Ringkasan || '')).toLowerCase();
            if (!hay.includes(q)) return false;
          }
          return true;
        })
        .sort((a, b) => (Number(a.Urutan) || 0) - (Number(b.Urutan) || 0));
    },

    get groupedMateri() {
      const map = {};
      this.filteredMateri.forEach((m) => {
        const label = this.getCleanBab(m.Bab_Topik) || 'Umum';
        const key = label.toLowerCase();
        const order = Number(m.Urutan) || 0;
        if (!map[key]) {
          map[key] = {
            key,
            label,
            minOrder: order,
            total: 0,
            selesai: 0,
            percent: 0,
            items: []
          };
        }
        if (order < map[key].minOrder) {
          map[key].minOrder = order;
        }
        map[key].total += 1;
        if (m.Status_Materi === 'selesai') {
          map[key].selesai += 1;
        }
        map[key].items.push(m);
      });
      return Object.values(map)
        .map((group) => {
          group.percent = group.total > 0 ? Math.round((group.selesai / group.total) * 100) : 0;
          return group;
        })
        .sort((a, b) => a.minOrder - b.minOrder);
    },

    isBabOpen(babKey) {
      if (this.searchQuery.trim()) return true;
      return this.openBabKey === babKey;
    },

    toggleBab(babKey) {
      this.openBabKey = this.openBabKey === babKey ? '' : babKey;
      if (window.SabilajarUI && window.SabilajarUI.refreshIcons) {
        this.$nextTick(() => window.SabilajarUI.refreshIcons());
      }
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
      this.activeSection = 'reader';
      if (window.SabilajarUI && window.SabilajarUI.refreshIcons) {
        this.$nextTick(() => window.SabilajarUI.refreshIcons());
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },

    closeReader() {
      this.activeSection = 'lms';
      this.readerMateri = null;
      this.feedbackModalOpen = false;
      this.feedbackStep = 'choice';
      this.feedbackNote = '';
      this.feedbackError = '';
      if (window.SabilajarUI && window.SabilajarUI.refreshIcons) {
        this.$nextTick(() => window.SabilajarUI.refreshIcons());
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },

    openFeedbackModal(materi) {
      if (!materi || !materi.ID_Materi) return;
      this.readerMateri = materi;
      this.feedbackStep = 'choice';
      this.feedbackNote = '';
      this.feedbackError = '';
      this.feedbackModalOpen = true;
      if (window.SabilajarUI && window.SabilajarUI.refreshIcons) {
        this.$nextTick(() => window.SabilajarUI.refreshIcons());
      }
    },

    closeFeedbackModal() {
      if (this.feedbackSubmitting) return;
      this.feedbackModalOpen = false;
      this.feedbackError = '';
    },

    goToKuis(idMateri) {
      window.location.href = '/siswa/belajar/kuis?id=' + encodeURIComponent(idMateri);
    },

    async submitFeedbackPaham() {
      if (!this.readerMateri || !this.readerMateri.ID_Materi) return;
      const idMateri = this.readerMateri.ID_Materi;
      this.feedbackSubmitting = true;
      this.feedbackError = '';
      const res = await window.SabilajarApi.call('lms.feedbackSubmit', {
        ID_Materi: idMateri,
        Status_Paham: 'paham',
        Catatan: ''
      });
      this.feedbackSubmitting = false;
      if (!res.success) {
        this.feedbackError = res.message || 'Gagal menyimpan feedback. Silakan coba lagi.';
        return;
      }
      this.goToKuis(idMateri);
    },

    chooseFeedbackBingung() {
      this.feedbackStep = 'bingung';
      this.feedbackError = '';
      this.$nextTick(() => {
        const input = document.getElementById('feedbackNoteInput');
        if (input) input.focus();
      });
    },

    async submitFeedbackBingung() {
      if (!this.readerMateri || !this.readerMateri.ID_Materi) return;
      const catatan = this.feedbackNote.trim();
      if (!catatan) {
        this.feedbackError = 'Tuliskan bagian materi yang masih membingungkan.';
        return;
      }
      const idMateri = this.readerMateri.ID_Materi;
      this.feedbackSubmitting = true;
      this.feedbackError = '';
      const res = await window.SabilajarApi.call('lms.feedbackSubmit', {
        ID_Materi: idMateri,
        Status_Paham: 'bingung',
        Catatan: catatan
      });
      this.feedbackSubmitting = false;
      if (!res.success) {
        this.feedbackError = res.message || 'Gagal mengirim catatan. Silakan coba lagi.';
        return;
      }
      this.goToKuis(idMateri);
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
      this.selectedElemen = '';
      this.searchQuery = '';
      this.openBabKey = '';
      this.openVideoId = '';
      if (window.SabilajarUI && window.SabilajarUI.refreshIcons) {
        this.$nextTick(() => window.SabilajarUI.refreshIcons());
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },

    openElemen(elemenKey) {
      this.selectedElemen = elemenKey;
      this.searchQuery = '';
      this.openVideoId = '';
      const groups = this.groupedMateri;
      const firstUnfinished = groups.find((g) => g.selesai < g.total);
      this.openBabKey = firstUnfinished ? firstUnfinished.key : (groups[0] ? groups[0].key : '');
      this.activeSection = 'lms';
      if (window.SabilajarUI && window.SabilajarUI.refreshIcons) {
        this.$nextTick(() => window.SabilajarUI.refreshIcons());
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },

    backToElemen() {
      this.activeSection = 'lms_elemen';
      this.searchQuery = '';
      this.openBabKey = '';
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