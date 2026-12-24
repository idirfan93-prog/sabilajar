document.addEventListener('alpine:init', () => {
  Alpine.data('siswaKuis', () => ({
    user: null,
    idMateri: '',
    loading: true,
    submitting: false,
    errorMessage: '',
    soalList: [],
    jawaban: {},
    hasil: null,

    init() {
      const user = window.SabilajarAuth.requireRole(['siswa']);
      if (!user) return;
      this.user = user;
      this.idMateri = window.SabilajarUtils.getQueryParam('id');
      if (!this.idMateri) {
        this.loading = false;
        this.errorMessage = 'ID materi kuis tidak ditemukan.';
        return;
      }
      this.loadSoal();
    },

    async loadSoal() {
      this.loading = true;
      this.errorMessage = '';
      const res = await window.SabilajarApi.call('kuis.get', { idMateri: this.idMateri });
      this.loading = false;
      if (!res.success) {
        this.errorMessage = res.message || 'Gagal memuat soal kuis.';
        return;
      }
      this.soalList = Array.isArray(res.data) ? res.data : [];
    },

    pilihJawaban(idKuis, opsi) {
      if (this.hasil) return;
      this.jawaban[idKuis] = opsi;
    },

    getPembahasan(idKuis) {
      if (!this.hasil || !Array.isArray(this.hasil.pembahasan)) return null;
      return this.hasil.pembahasan.find((p) => String(p.ID_Kuis) === String(idKuis)) || null;
    },

    async submitKuis() {
      if (this.soalList.length === 0) return;
      this.submitting = true;
      this.errorMessage = '';
      const res = await window.SabilajarApi.call('kuis.submit', {
        idMateri: this.idMateri,
        jawaban: this.jawaban
      });
      this.submitting = false;
      if (!res.success) {
        this.errorMessage = res.message || 'Gagal menilai kuis.';
        return;
      }
      this.hasil = res.data;
      window.SabilajarApi.clearCache('siswa_lms');
      window.SabilajarApi.clearCache('siswa_dashboard');
    },

    ulangiKuis() {
      this.hasil = null;
      this.jawaban = {};
    },

    logout() {
      window.SabilajarAuth.logout();
    }
  }));
});