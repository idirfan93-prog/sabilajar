document.addEventListener('alpine:init', () => {
  Alpine.data('adminSiswa', () => ({
    user: null,
    loading: true,
    saving: false,
    showForm: false,
    searchQuery: '',
    filterKelas: '',
    errorMessage: '',
    toastMessage: '',
    toastTimer: null,
    items: [],
    kelasList: [],
    form: {
      ID_Siswa: '',
      NISN: '',
      Nama_Lengkap: '',
      Jenjang_Kelas: '5 SD',
      Asal_Sekolah: '',
      Nama_Ortu: '',
      No_WA_Ortu: '',
      ID_Kelas: '',
      Paket_Belajar: 'Matematika dan Bahasa Indonesia',
      Status: 'aktif',
      Password_Awal: ''
    },

    init() {
      const user = window.SabilajarAuth.requireRole(['admin']);
      if (!user) return;
      this.user = user;
      this.loadAll();
    },

    async loadAll() {
      this.errorMessage = '';
      const [resSiswa, resKelas] = await Promise.all([
        window.SabilajarApi.swr('siswa.list', {}, 'admin_siswa', (data) => {
          if (Array.isArray(data)) {
            this.items = data;
            this.loading = false;
          }
        }),
        window.SabilajarApi.swr('kelas.list', {}, 'admin_kelas', (data) => {
          if (Array.isArray(data)) {
            this.kelasList = data;
          }
        })
      ]);
      this.loading = false;
      if (!resSiswa.success && resSiswa.code !== 'UNAUTHORIZED') {
        this.errorMessage = resSiswa.message || 'Gagal memuat data siswa.';
      }
      if (resKelas.success && Array.isArray(resKelas.data)) {
        this.kelasList = resKelas.data;
      }
    },

    get filteredItems() {
      const q = this.searchQuery.trim().toLowerCase();
      return this.items.filter((s) => {
        const matchKelas = !this.filterKelas || String(s.ID_Kelas) === String(this.filterKelas);
        const matchQ = !q ||
          String(s.Nama_Lengkap || '').toLowerCase().includes(q) ||
          String(s.NISN || '').toLowerCase().includes(q);
        return matchKelas && matchQ;
      });
    },

    getNamaKelas(idKelas) {
      const found = this.kelasList.find((k) => String(k.ID_Kelas) === String(idKelas));
      return found ? found.Nama_Kelas : (idKelas || '-');
    },

    openCreate() {
      this.form = {
        ID_Siswa: '',
        NISN: '',
        Nama_Lengkap: '',
        Jenjang_Kelas: '5 SD',
        Asal_Sekolah: '',
        Nama_Ortu: '',
        No_WA_Ortu: '',
        ID_Kelas: this.kelasList.length > 0 ? this.kelasList[0].ID_Kelas : '',
        Paket_Belajar: 'Matematika dan Bahasa Indonesia',
        Status: 'aktif',
        Password_Awal: ''
      };
      this.errorMessage = '';
      this.showForm = true;
    },

    openEdit(siswa) {
      this.form = {
        ID_Siswa: siswa.ID_Siswa || '',
        NISN: siswa.NISN || '',
        Nama_Lengkap: siswa.Nama_Lengkap || '',
        Jenjang_Kelas: siswa.Jenjang_Kelas || '5 SD',
        Asal_Sekolah: siswa.Asal_Sekolah || '',
        Nama_Ortu: siswa.Nama_Ortu || '',
        No_WA_Ortu: siswa.No_WA_Ortu || '',
        ID_Kelas: siswa.ID_Kelas || '',
        Paket_Belajar: siswa.Paket_Belajar || 'Matematika dan Bahasa Indonesia',
        Status: siswa.Status || 'aktif',
        Password_Awal: ''
      };
      this.errorMessage = '';
      this.showForm = true;
    },

    closeForm() {
      this.showForm = false;
      this.errorMessage = '';
    },

    async submitForm() {
      if (!this.form.Nama_Lengkap.trim()) {
        this.errorMessage = 'Nama lengkap wajib diisi.';
        return;
      }
      if (this.form.Status === 'aktif' && !this.form.NISN.trim()) {
        this.errorMessage = 'NISN wajib diisi untuk siswa berstatus aktif.';
        return;
      }
      this.saving = true;
      this.errorMessage = '';
      const res = await window.SabilajarApi.call('siswa.save', this.form);
      this.saving = false;

      if (!res.success) {
        this.errorMessage = res.message || 'Gagal menyimpan data siswa.';
        return;
      }
      this.showForm = false;
      this.showToast(res.message || 'Data siswa tersimpan.');
      window.SabilajarApi.clearCache('admin_siswa');
      this.loadAll();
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