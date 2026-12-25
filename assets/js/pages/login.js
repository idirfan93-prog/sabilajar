document.addEventListener('alpine:init', () => {
  Alpine.data('loginPage', () => ({
    username: '',
    password: '',
    showPassword: false,
    loading: false,
    resetting: false,
    errorMessage: '',
    successMessage: '',

    init() {
      const token = window.SabilajarAuth.getToken();
      const user = window.SabilajarAuth.getUser();
      if (token && user && user.role) {
        window.location.replace(window.SabilajarAuth.getHomeByRole(user.role));
      }
    },

    async submitLogin() {
      this.errorMessage = '';
      this.successMessage = '';
      const username = this.username.trim();
      const password = this.password;

      if (!username || !password) {
        this.errorMessage = 'Username dan password wajib diisi.';
        return;
      }

      this.loading = true;
      const res = await window.SabilajarApi.call(
        'auth.login',
        { username, password },
        { skipAuthRedirect: true }
      );
      this.loading = false;

      if (!res.success) {
        this.errorMessage = res.message || 'Login gagal. Periksa kembali akun Anda.';
        return;
      }

      window.SabilajarAuth.saveSession(res.data.token, res.data.user);
      window.location.replace(window.SabilajarAuth.getHomeByRole(res.data.user.role));
    },

    async requestReset() {
      this.errorMessage = '';
      this.successMessage = '';
      const username = this.username.trim();

      if (!username) {
        this.errorMessage = 'Masukkan Username atau NISN terlebih dahulu sebelum meminta reset password.';
        return;
      }

      this.resetting = true;
      const res = await window.SabilajarApi.call(
        'auth.requestReset',
        { username },
        { skipAuthRedirect: true }
      );
      this.resetting = false;

      if (!res.success) {
        this.errorMessage = res.message || 'Gagal mengirim permintaan reset password.';
        return;
      }

      this.successMessage = res.message || 'Permintaan reset password telah dikirim ke Admin.';
    }
  }));
});