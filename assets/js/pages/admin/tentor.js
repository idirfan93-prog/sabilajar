document.addEventListener('alpine:init', () => {
  Alpine.data('adminTentor', () => ({
    user: null,
    activeTab: 'tentor',
    loading: true,
    saving: false,
    showForm: false,
    filterStatus: 'pending',
    errorMessage: '',
    toastMessage: '',
    toastTimer: null,
    tentorList: [],
    sesiList: [],
    kelasList: [],
    form: {
      ID_Tentor: '',
      Nama_Lengkap: '',
      Mapel_Utama: '',
      No_WA: '',
      Tarif_Per_Sesi: 0,
      Status: 'aktif',
      Username: '',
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
      const [resTentor, resSesi, resKelas] = await Promise.all([
        window.SabilajarApi.swr('tentor.list', {}, 'admin_tentor', (data) => {
          if (Array.isArray(data)) {
            this.tentorList = data;
            this.loading = false;
          }
        }),
        window.SabilajarApi.call('sesi.list', {}),
        window.SabilajarApi.swr('kelas.list', {}, 'admin_kelas', (data) => {
          if (Array.isArray(data)) {
            this.kelasList = data;
          }
        })
      ]);
      this.loading = false;
      if (!resTentor.success && resTentor.code !== 'UNAUTHORIZED') {
        this.errorMessage = resTentor.message || 'Gagal memuat data tentor.';
      }
      if (resSesi.success && Array.isArray(resSesi.data)) {
        this.sesiList = resSesi.data;
      }
      if (resKelas.success && Array.isArray(resKelas.data)) {
        this.kelasList = resKelas.data;
      }
    },

    get filteredSesi() {
      if (!this.filterStatus) return this.sesiList;
      return this.sesiList.filter((s) => String(s.Validasi_Admin) === this.filterStatus);
    },

    getNamaTentor(idTentor) {
      const found = this.tentorList.find((t) => String(t.ID_Tentor) === String(idTentor));
      return found ? found.Nama_Lengkap : (idTentor || '-');
    },

    getNamaKelas(idKelas) {
      const found = this.kelasList.find((k) => String(k.ID_Kelas) === String(idKelas));
      return found ? found.Nama_Kelas : (idKelas || '-');
    },

    openCreate() {
      this.form = {
        ID_Tentor: '',
        Nama_Lengkap: '',
        Mapel_Utama: '',
        No_WA: '',
        Tarif_Per_Sesi: 0,
        Status: 'aktif',
        Username: '',
        Password_Awal: ''
      };
      this.errorMessage = '';
      this.showForm = true;
    },

    openEdit(t) {
      this.form = {
        ID_Tentor: t.ID_Tentor || '',
        Nama_Lengkap: t.Nama_Lengkap || '',
        Mapel_Utama: t.Mapel_Utama || '',
        No_WA: t.No_WA || '',
        Tarif_Per_Sesi: Number(t.Tarif_Per_Sesi) || 0,
        Status: t.Status || 'aktif',
        Username: '',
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
        this.errorMessage = 'Nama tentor wajib diisi.';
        return;
      }
      if (!this.form.ID_Tentor && this.form.Password_Awal.length < 6) {
        this.errorMessage = 'Password awal tentor minimal 6 karakter.';
        return;
      }
      this.saving = true;
      this.errorMessage = '';
      const res = await window.SabilajarApi.call('tentor.save', this.form);
      this.saving = false;

      if (!res.success) {
        this.errorMessage = res.message || 'Gagal menyimpan data tentor.';
        return;
      }
      this.showForm = false;
      this.showToast(res.message || 'Data tentor tersimpan.');
      window.SabilajarApi.clearCache('admin_tentor');
      this.loadAll();
    },

    async validateSesi(sesi, status) {
      const res = await window.SabilajarApi.call('sesi.validate', {
        ID_Sesi: sesi.ID_Sesi,
        Validasi_Admin: status
      });
      if (!res.success) {
        this.showToast(res.message || 'Gagal memvalidasi sesi.');
        return;
      }
      this.showToast('Status sesi diperbarui menjadi ' + status + '.');
      this.loadAll();
    },

    formatRupiah(val) {
      return window.SabilajarUtils.formatRupiah(val);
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