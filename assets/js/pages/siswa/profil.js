document.addEventListener('alpine:init', () => {
  Alpine.data('siswaProfil', () => ({
    user: null,
    loading: true,
    saving: false,
    errorMessage: '',
    successMessage: '',
    kelasList: [],
    form: {
      oldPassword: '',
      newPassword: '',
      confirmPassword: ''
    },

    init() {
      const user = window.SabilajarAuth.requireRole(['siswa']);
      if (!user) return;
      this.user = user;
      this.loadKelas();
    },

    async loadKelas() {
      this.loading = true;
      const res = await window.SabilajarApi.call('kelas.list', {});
      this.loading = false;
      if (res.success && Array.isArray(res.data)) {
        this.kelasList = res.data;
      }
    },

    async changePassword() {
      this.errorMessage = '';
      this.successMessage = '';

      if (!this.form.oldPassword || this.form.newPassword.length < 6) {
        this.errorMessage = 'Password lama wajib diisi dan password baru minimal 6 karakter.';
        return;
      }
      if (this.form.newPassword !== this.form.confirmPassword) {
        this.errorMessage = 'Konfirmasi password baru tidak sama.';
        return;
      }

      this.saving = true;
      const res = await window.SabilajarApi.call('auth.changePassword', {
        oldPassword: this.form.oldPassword,
        newPassword: this.form.newPassword
      });
      this.saving = false;

      if (!res.success) {
        this.errorMessage = res.message || 'Gagal memperbarui password.';
        return;
      }
      this.form = { oldPassword: '', newPassword: '', confirmPassword: '' };
      this.successMessage = res.message || 'Password berhasil diperbarui.';
    },

    logout() {
      window.SabilajarAuth.logout();
    }
  }));
});