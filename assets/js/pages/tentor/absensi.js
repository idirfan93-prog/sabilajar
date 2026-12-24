document.addEventListener('alpine:init', () => {
  Alpine.data('tentorAbsensi', () => ({
    user: null,
    activeTab: 'form',
    loading: true,
    saving: false,
    errorMessage: '',
    toastMessage: '',
    toastTimer: null,
    kelasList: [],
    siswaList: [],
    sesiList: [],
    form: {
      Tanggal: new Date().toISOString().slice(0, 10),
      ID_Kelas: '',
      Status_Tentor: 'hadir',
      Materi_Diajarkan: '',
      Catatan_Kelas: '',
      Daftar_Hadir: {}
    },

    init() {
      const user = window.SabilajarAuth.requireRole(['tentor']);
      if (!user) return;
      this.user = user;
      this.loadAll();
    },

    async loadAll() {
      this.loading = true;
      this.errorMessage = '';
      const [resKelas, resSesi] = await Promise.all([
        window.SabilajarApi.call('kelas.list', {}),
        window.SabilajarApi.call('sesi.list', {})
      ]);
      this.loading = false;

      if (resKelas.success && Array.isArray(resKelas.data)) {
        this.kelasList = resKelas.data;
        const paramKelas = window.SabilajarUtils.getQueryParam('kelas');
        if (paramKelas && this.kelasList.some((k) => String(k.ID_Kelas) === paramKelas)) {
          this.form.ID_Kelas = paramKelas;
        } else if (!this.form.ID_Kelas && this.kelasList.length > 0) {
          this.form.ID_Kelas = this.kelasList[0].ID_Kelas;
        }
        if (this.form.ID_Kelas) {
          this.loadSiswaByKelas();
        }
      } else if (!resKelas.success && resKelas.code !== 'UNAUTHORIZED') {
        this.errorMessage = resKelas.message || 'Gagal memuat daftar kelas.';
      }

      if (resSesi.success && Array.isArray(resSesi.data)) {
        this.sesiList = resSesi.data;
      }
    },

    async loadSiswaByKelas() {
      if (!this.form.ID_Kelas) {
        this.siswaList = [];
        this.form.Daftar_Hadir = {};
        return;
      }
      const res = await window.SabilajarApi.call('siswa.list', {
        idKelas: this.form.ID_Kelas
      });
      if (res.success && Array.isArray(res.data)) {
        this.siswaList = res.data.filter((s) => String(s.Status) === 'aktif');
        const map = {};
        this.siswaList.forEach((s) => {
          map[s.ID_Siswa] = 'H';
        });
        this.form.Daftar_Hadir = map;
      }
    },

    setKehadiran(idSiswa, kode) {
      this.form.Daftar_Hadir[idSiswa] = kode;
    },

    getNamaKelas(idKelas) {
      const found = this.kelasList.find((k) => String(k.ID_Kelas) === String(idKelas));
      return found ? found.Nama_Kelas : (idKelas || '-');
    },

    async submitSesi() {
      if (!this.form.ID_Kelas || !this.form.Materi_Diajarkan.trim()) {
        this.errorMessage = 'Kelas dan materi yang diajarkan wajib diisi.';
        return;
      }
      this.saving = true;
      this.errorMessage = '';
      const res = await window.SabilajarApi.call('sesi.submit', {
        Tanggal: this.form.Tanggal,
        ID_Kelas: this.form.ID_Kelas,
        Status_Tentor: this.form.Status_Tentor,
        Materi_Diajarkan: this.form.Materi_Diajarkan.trim(),
        Catatan_Kelas: this.form.Catatan_Kelas.trim(),
        Daftar_Hadir: this.form.Daftar_Hadir
      });
      this.saving = false;

      if (!res.success) {
        this.errorMessage = res.message || 'Gagal menyimpan absensi dan jurnal.';
        return;
      }
      this.form.Materi_Diajarkan = '';
      this.form.Catatan_Kelas = '';
      this.showToast(res.message || 'Absensi dan jurnal terkirim (menunggu validasi admin).');
      this.activeTab = 'riwayat';
      this.loadAll();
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