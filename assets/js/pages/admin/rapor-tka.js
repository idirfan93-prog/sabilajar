document.addEventListener('alpine:init', () => {
  Alpine.data('adminRaporTka', () => ({
    user: null,
    loading: true,
    syncing: false,
    savingNote: false,
    errorMessage: '',
    successMessage: '',
    items: [],
    lastSync: '',
    searchQuery: '',
    filterPaket: '',
    selectedItem: null,
    catatanDraft: '',

    init() {
      const user = window.SabilajarAuth.requireRole(['admin']);
      if (!user) return;
      this.user = user;
      this.loadList();
    },

    get paketOptions() {
      const set = new Set();
      this.items.forEach((item) => {
        if (item.Paket_Ujian) set.add(item.Paket_Ujian);
      });
      return Array.from(set).sort();
    },

    get filteredItems() {
      const q = this.searchQuery.trim().toLowerCase();
      return this.items.filter((item) => {
        const matchPaket = !this.filterPaket || item.Paket_Ujian === this.filterPaket;
        if (!matchPaket) return false;
        if (!q) return true;
        return (
          String(item.Nama_Siswa || '').toLowerCase().includes(q) ||
          String(item.NISN_Username || '').toLowerCase().includes(q) ||
          String(item.Mapel || '').toLowerCase().includes(q) ||
          String(item.Paket_Ujian || '').toLowerCase().includes(q)
        );
      });
    },

    get totalSiswaUnik() {
      return new Set(this.filteredItems.map((i) => i.ID_Siswa)).size;
    },

    get rataRataSkor() {
      if (this.filteredItems.length === 0) return '0';
      const total = this.filteredItems.reduce((sum, i) => sum + (Number(i.Skor_Akademik) || 0), 0);
      return (Math.round((total / this.filteredItems.length) * 10) / 10).toString();
    },

    async loadList() {
      this.loading = true;
      this.errorMessage = '';
      const res = await window.SabilajarApi.post('rapor.list', {});
      this.loading = false;
      if (!res || !res.success) {
        if (res && res.code !== 'UNAUTHORIZED') {
          this.errorMessage = res.message || 'Gagal memuat daftar rapor TKA.';
        }
        return;
      }
      const data = res.data || {};
      this.items = Array.isArray(data.items) ? data.items : [];
      this.lastSync = data.lastSync || '';
    },

    async syncCbt() {
      this.syncing = true;
      this.errorMessage = '';
      this.successMessage = '';
      const res = await window.SabilajarApi.post('cbt.sync', {});
      this.syncing = false;
      if (!res || !res.success) {
        this.errorMessage = (res && res.message) || 'Sinkronisasi nilai CBT gagal.';
        return;
      }
      this.successMessage = res.message || 'Sinkronisasi nilai CBT selesai.';
      await this.loadList();
    },

    openDetail(item) {
      this.selectedItem = item;
      this.catatanDraft = item.Catatan_Tentor || '';
    },

    closeDetail() {
      this.selectedItem = null;
      this.catatanDraft = '';
    },

    async simpanCatatan() {
      if (!this.selectedItem) return;
      this.savingNote = true;
      this.errorMessage = '';
      this.successMessage = '';
      const res = await window.SabilajarApi.post('rapor.note', {
        ID_Sync: this.selectedItem.ID_Sync,
        Catatan_Tentor: this.catatanDraft
      });
      this.savingNote = false;
      if (!res || !res.success) {
        this.errorMessage = (res && res.message) || 'Gagal menyimpan catatan tentor.';
        return;
      }
      this.selectedItem.Catatan_Tentor = this.catatanDraft;
      const idx = this.items.findIndex((i) => i.ID_Sync === this.selectedItem.ID_Sync);
      if (idx !== -1) this.items[idx].Catatan_Tentor = this.catatanDraft;
      this.successMessage = res.message || 'Catatan tentor berhasil disimpan.';
      this.closeDetail();
    },

    getSkorBadge(val) {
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