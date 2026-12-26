document.addEventListener('alpine:init', () => {
  Alpine.data('adminKelas', () => ({
    user: null,
    loading: true,
    saving: false,
    showForm: false,
    errorMessage: '',
    toastMessage: '',
    toastTimer: null,
    kelasList: [],
    tentorList: [],
    form: {
      ID_Kelas: '',
      Nama_Kelas: '',
      ID_Tentor: '',
      Hari: '',
      Jam_Mulai: '',
      Jam_Selesai: '',
      Ruangan: '',
      Tarif_Bulanan: 0
    },

    init() {
      const user = window.SabilajarAuth.requireRole(['admin']);
      if (!user) return;
      this.user = user;
      this.loadAll();
    },

    async loadAll() {
      this.errorMessage = '';
      const [resKelas, resTentor] = await Promise.all([
        window.SabilajarApi.swr('kelas.list', {}, 'admin_kelas', (data) => {
          if (Array.isArray(data)) {
            this.kelasList = data;
            this.loading = false;
          }
        }),
        window.SabilajarApi.swr('tentor.list', {}, 'admin_tentor', (data) => {
          if (Array.isArray(data)) {
            this.tentorList = data;
          }
        })
      ]);
      this.loading = false;
      if (!resKelas.success && resKelas.code !== 'UNAUTHORIZED') {
        this.errorMessage = resKelas.message || 'Gagal memuat data kelas.';
      }
      if (resTentor.success && Array.isArray(resTentor.data)) {
        this.tentorList = resTentor.data;
      }
    },

    getNamaTentor(idTentor) {
      const found = this.tentorList.find((t) => String(t.ID_Tentor) === String(idTentor));
      return found ? found.Nama_Lengkap : (idTentor || '-');
    },

    openCreate() {
      this.form = {
        ID_Kelas: '',
        Nama_Kelas: '',
        ID_Tentor: this.tentorList.length > 0 ? this.tentorList[0].ID_Tentor : '',
        Hari: '',
        Jam_Mulai: '15:30',
        Jam_Selesai: '17:00',
        Ruangan: '',
        Tarif_Bulanan: 0
      };
      this.errorMessage = '';
      this.showForm = true;
    },

    openEdit(k) {
      const cleanJam = (val) => {
        const s = String(val || '').trim();
        return /^\d{2}:\d{2}/.test(s) ? s.slice(0, 5) : '';
      };
      this.form = {
        ID_Kelas: k.ID_Kelas || '',
        Nama_Kelas: k.Nama_Kelas || '',
        ID_Tentor: k.ID_Tentor || '',
        Hari: k.Hari || '',
        Jam_Mulai: cleanJam(k.Jam_Mulai),
        Jam_Selesai: cleanJam(k.Jam_Selesai),
        Ruangan: k.Ruangan || '',
        Tarif_Bulanan: Number(k.Tarif_Bulanan) || 0
      };
      this.errorMessage = '';
      this.showForm = true;
    },

    closeForm() {
      this.showForm = false;
      this.errorMessage = '';
    },

    async submitForm() {
      if (!this.form.Nama_Kelas.trim()) {
        this.errorMessage = 'Nama kelas wajib diisi.';
        return;
      }
      this.saving = true;
      this.errorMessage = '';
      const res = await window.SabilajarApi.call('kelas.save', this.form);
      this.saving = false;

      if (!res.success) {
        this.errorMessage = res.message || 'Gagal menyimpan kelas.';
        return;
      }
      this.showForm = false;
      this.showToast(res.message || 'Data kelas tersimpan.');
      window.SabilajarApi.clearCache('admin_kelas');
      this.loadAll();
    },

    formatRupiah(val) {
      return window.SabilajarUtils.formatRupiah(val);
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