document.addEventListener('alpine:init', () => {
  Alpine.data('adminAkun', () => ({
    user: null,
    loading: true,
    savingPassword: false,
    savingReset: false,
    errorMessage: '',
    toastMessage: '',
    toastTimer: null,

    akunList: [],
    filterRole: '',
    filterResetOnly: false,
    searchQuery: '',

    passwordForm: {
      oldPassword: '',
      newPassword: '',
      confirmPassword: ''
    },

    showPasswordModal: false,
    showResetModal: false,
    selectedAkun: null,
    resetPasswordValue: '',

    init() {
      const user = window.SabilajarAuth.requireRole(['admin']);
      if (!user) return;
      this.user = user;
      this.loadAkun();
    },

    showToast(msg, type) {
      if (window.SabilajarUI && window.SabilajarUI.toast) {
        window.SabilajarUI.toast(msg, type || 'info');
        return;
      }
      this.toastMessage = msg;
      if (this.toastTimer) clearTimeout(this.toastTimer);
      this.toastTimer = setTimeout(() => {
        this.toastMessage = '';
      }, 3000);
    },

    isOnline(lastLogin) {
      if (!lastLogin) return false;
      const t = new Date(lastLogin).getTime();
      if (Number.isNaN(t)) return false;
      const diffMinutes = (Date.now() - t) / 60000;
      return diffMinutes >= 0 && diffMinutes <= 15;
    },

    formatWaktu(iso) {
      if (!iso) return 'Belum pernah login';
      const raw = String(iso).trim();
      const d = new Date(raw);
      if (Number.isNaN(d.getTime())) return raw;

      const isDateOnly =
        /^\d{4}-\d{2}-\d{2}$/.test(raw) ||
        /T00:00:00(\.000)?Z$/.test(raw);

      if (isDateOnly) {
        return d.toLocaleDateString('id-ID', {
          day: '2-digit',
          month: 'short',
          year: 'numeric'
        });
      }

      return d.toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }).replace('.', ':');
    },

    hasResetRequest(a) {
      return Boolean(a && String(a.Req_Reset || '').trim() !== '');
    },

    get resetRequestCount() {
      return this.akunList.filter((a) => this.hasResetRequest(a)).length;
    },

    get onlineCount() {
      return this.akunList.filter((a) => this.isOnline(a.Last_Login)).length;
    },

    get filteredAkun() {
      const q = this.searchQuery.trim().toLowerCase();
      return this.akunList
        .filter((a) => {
          if (this.filterRole && String(a.Role) !== this.filterRole) return false;
          if (this.filterResetOnly && !this.hasResetRequest(a)) return false;
          if (!q) return true;
          return (
            String(a.Username || '').toLowerCase().includes(q) ||
            String(a.User_ID || '').toLowerCase().includes(q) ||
            String(a.Role || '').toLowerCase().includes(q)
          );
        })
        .slice()
        .sort((a, b) => {
          const rA = this.hasResetRequest(a) ? 1 : 0;
          const rB = this.hasResetRequest(b) ? 1 : 0;
          if (rB !== rA) return rB - rA;
          const oA = this.isOnline(a.Last_Login) ? 1 : 0;
          const oB = this.isOnline(b.Last_Login) ? 1 : 0;
          if (oB !== oA) return oB - oA;
          return String(a.Username || '').localeCompare(String(b.Username || ''));
        });
    },

    async loadAkun() {
      this.loading = true;
      this.errorMessage = '';
      const res = await window.SabilajarApi.call('akun.list', {});
      this.loading = false;

      if (!res.success) {
        this.errorMessage = res.message || 'Gagal memuat daftar akun.';
        return;
      }

      this.akunList = Array.isArray(res.data) ? res.data : [];
      if (window.SabilajarUI && window.SabilajarUI.setNavBadge) {
        window.SabilajarUI.setNavBadge('/admin/akun', this.resetRequestCount);
      }
      if (window.SabilajarUI && window.SabilajarUI.refreshIcons) {
        this.$nextTick(() => window.SabilajarUI.refreshIcons());
      }
    },

    openPasswordModal() {
      this.passwordForm = { oldPassword: '', newPassword: '', confirmPassword: '' };
      this.errorMessage = '';
      this.showPasswordModal = true;
      if (window.SabilajarUI && window.SabilajarUI.refreshIcons) {
        this.$nextTick(() => window.SabilajarUI.refreshIcons());
      }
    },

    closePasswordModal() {
      this.showPasswordModal = false;
      this.passwordForm = { oldPassword: '', newPassword: '', confirmPassword: '' };
    },

    async submitChangePassword() {
      const oldP = this.passwordForm.oldPassword;
      const newP = this.passwordForm.newPassword;
      const confP = this.passwordForm.confirmPassword;

      if (!oldP || newP.length < 6) {
        this.showToast('Password lama wajib diisi dan password baru minimal 6 karakter.', 'warning');
        return;
      }
      if (newP !== confP) {
        this.showToast('Konfirmasi password baru tidak sama.', 'warning');
        return;
      }

      this.savingPassword = true;
      this.errorMessage = '';
      const res = await window.SabilajarApi.call('auth.changePassword', {
        oldPassword: oldP,
        newPassword: newP
      });
      this.savingPassword = false;

      if (!res.success) {
        this.errorMessage = res.message || 'Gagal memperbarui password.';
        this.showToast(this.errorMessage, 'error');
        return;
      }

      this.closePasswordModal();
      this.showToast(res.message || 'Password berhasil diperbarui.', 'success');
    },

    openResetModal(akun) {
      this.selectedAkun = akun;
      this.resetPasswordValue = '';
      this.showResetModal = true;
      if (window.SabilajarUI && window.SabilajarUI.refreshIcons) {
        this.$nextTick(() => window.SabilajarUI.refreshIcons());
      }
    },

    closeResetModal() {
      this.showResetModal = false;
      this.selectedAkun = null;
      this.resetPasswordValue = '';
    },

    async submitResetPassword() {
      if (!this.selectedAkun) return;
      if (String(this.resetPasswordValue || '').length < 6) {
        this.showToast('Password baru minimal 6 karakter.', 'warning');
        return;
      }

      this.savingReset = true;
      this.errorMessage = '';
      const res = await window.SabilajarApi.call('auth.resetPassword', {
        userId: this.selectedAkun.User_ID,
        newPassword: this.resetPasswordValue
      });
      this.savingReset = false;

      if (!res.success) {
        this.errorMessage = res.message || 'Gagal mereset password.';
        this.showToast(this.errorMessage, 'error');
        return;
      }

      this.closeResetModal();
      this.showToast(res.message || 'Password akun berhasil direset.', 'success');
      this.loadAkun();
    },

    getRoleLabel(role) {
      const r = String(role || '').toLowerCase();
      if (r === 'admin') return 'Admin';
      if (r === 'tentor') return 'Tentor';
      if (r === 'siswa') return 'Siswa';
      return role || '-';
    },

    logout() {
      window.SabilajarAuth.logout();
    }
  }));
});