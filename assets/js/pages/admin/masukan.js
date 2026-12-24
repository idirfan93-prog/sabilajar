document.addEventListener('alpine:init', () => {
  Alpine.data('adminMasukan', () => ({
    user: null,
    loading: true,
    saving: false,
    filterStatus: 'baru',
    errorMessage: '',
    toastMessage: '',
    toastTimer: null,
    items: [],
    selectedItem: null,
    statusDraft: 'diproses',
    catatanDraft: '',

    init() {
      const user = window.SabilajarAuth.requireRole(['admin']);
      if (!user) return;
      this.user = user;
      this.loadItems();
    },

    async loadItems() {
      this.loading = true;
      this.errorMessage = '';
      const res = await window.SabilajarApi.call('feedback.list', {
        status: this.filterStatus
      });
      this.loading = false;

      if (res.success && Array.isArray(res.data)) {
        this.items = res.data;
      } else if (!res.success && res.code !== 'UNAUTHORIZED') {
        this.errorMessage = res.message || 'Gagal memuat kotak masuk masukan.';
      }
      this.$nextTick(() => {
        if (window.SabilajarUI) window.SabilajarUI.refreshIcons();
      });
    },

    openDetail(item) {
      this.selectedItem = item;
      this.statusDraft = item.Status || 'diproses';
      this.catatanDraft = item.Catatan_Admin || '';
    },

    closeDetail() {
      this.selectedItem = null;
      this.catatanDraft = '';
    },

    async submitUpdate() {
      if (!this.selectedItem) return;
      this.saving = true;
      const res = await window.SabilajarApi.call('feedback.update', {
        ID_Masukan: this.selectedItem.ID_Masukan,
        Status: this.statusDraft,
        Catatan_Admin: this.catatanDraft.trim()
      });
      this.saving = false;

      if (!res.success) {
        this.showToast(res.message || 'Gagal memperbarui status masukan.');
        return;
      }
      this.closeDetail();
      this.showToast(res.message || 'Status masukan diperbarui.');
      this.loadItems();
    },

    getStatusBadge(status) {
      if (status === 'selesai') return 'badge-success';
      if (status === 'diproses') return 'badge-sky';
      return 'badge-warning';
    },

    getRoleBadge(role) {
      if (role === 'tentor') return 'badge-sky';
      if (role === 'siswa') return 'badge-success';
      return 'badge-magenta';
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