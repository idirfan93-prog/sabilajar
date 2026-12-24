document.addEventListener('alpine:init', () => {
  Alpine.data('tentorRapor', () => ({
    user: null,
    loading: true,
    savingNote: false,
    filterPaket: '',
    filterSiswa: '',
    errorMessage: '',
    toastMessage: '',
    toastTimer: null,
    items: [],
    siswaList: [],
    selectedRapor: null,
    noteDraft: '',

    init() {
      const user = window.SabilajarAuth.requireRole(['tentor']);
      if (!user) return;
      this.user = user;
      this.loadAll();
    },

    async loadAll() {
      this.loading = true;
      this.errorMessage = '';
      const [resRapor, resSiswa] = await Promise.all([
        window.SabilajarApi.call('rapor.list', {
          paket: this.filterPaket,
          idSiswa: this.filterSiswa
        }),
        window.SabilajarApi.call('siswa.list', {})
      ]);
      this.loading = false;

      if (resRapor.success && resRapor.data) {
        this.items = Array.isArray(resRapor.data.items) ? resRapor.data.items : [];
      } else if (!resRapor.success && resRapor.code !== 'UNAUTHORIZED') {
        this.errorMessage = resRapor.message || 'Gagal memuat daftar rapor siswa.';
      }

      if (resSiswa.success && Array.isArray(resSiswa.data)) {
        this.siswaList = resSiswa.data;
      }
    },

    get paketOptions() {
      const set = new Set();
      this.items.forEach((r) => {
        if (r.Paket_Ujian) set.add(r.Paket_Ujian);
      });
      return Array.from(set);
    },

    openDetail(rapor) {
      this.selectedRapor = rapor;
      this.noteDraft = rapor.Catatan_Tentor || '';
    },

    closeDetail() {
      this.selectedRapor = null;
      this.noteDraft = '';
    },

    async saveNote() {
      if (!this.selectedRapor) return;
      this.savingNote = true;
      const res = await window.SabilajarApi.call('rapor.note', {
        ID_Sync: this.selectedRapor.ID_Sync,
        Catatan_Tentor: this.noteDraft.trim()
      });
      this.savingNote = false;

      if (!res.success) {
        this.showToast(res.message || 'Gagal menyimpan catatan tentor.');
        return;
      }
      this.selectedRapor.Catatan_Tentor = this.noteDraft.trim();
      const idx = this.items.findIndex((i) => i.ID_Sync === this.selectedRapor.ID_Sync);
      if (idx !== -1) {
        this.items[idx].Catatan_Tentor = this.noteDraft.trim();
      }
      this.showToast(res.message || 'Catatan tentor berhasil disimpan.');
    },

    getCapaianBadge(val) {
      const n = Number(val) || 0;
      if (n >= 75) return 'badge-success';
      if (n >= 60) return 'badge-sky';
      return 'badge-warning';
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