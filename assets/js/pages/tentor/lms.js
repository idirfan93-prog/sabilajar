document.addEventListener('alpine:init', () => {
  Alpine.data('tentorLms', () => ({
    user: null,
    loading: true,
    saving: false,
    showMateriForm: false,
    showKuisForm: false,
    filterKelas: '',
    errorMessage: '',
    toastMessage: '',
    toastTimer: null,
    materiList: [],
    kelasList: [],
    selectedMateri: null,
    kuisItems: [],
    materiForm: {
      ID_Materi: '',
      ID_Kelas: '',
      Mapel: 'Matematika',
      Bab_Topik: '',
      Judul_Materi: '',
      Tipe_Konten: 'video',
      URL_Konten: '',
      Ringkasan: '',
      Urutan: 1,
      Status: 'terbit'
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
      const [resMateri, resKelas] = await Promise.all([
        window.SabilajarApi.call('lms.list', {}),
        window.SabilajarApi.call('kelas.list', {})
      ]);
      this.loading = false;

      if (resMateri.success && Array.isArray(resMateri.data)) {
        this.materiList = resMateri.data;
      } else if (!resMateri.success && resMateri.code !== 'UNAUTHORIZED') {
        this.errorMessage = resMateri.message || 'Gagal memuat materi LMS.';
      }

      if (resKelas.success && Array.isArray(resKelas.data)) {
        this.kelasList = resKelas.data;
      }
    },

    get filteredMateri() {
      if (!this.filterKelas) return this.materiList;
      return this.materiList.filter((m) => String(m.ID_Kelas) === String(this.filterKelas));
    },

    getNamaKelas(idKelas) {
      const found = this.kelasList.find((k) => String(k.ID_Kelas) === String(idKelas));
      return found ? found.Nama_Kelas : (idKelas || '-');
    },

    openCreateMateri() {
      this.materiForm = {
        ID_Materi: '',
        ID_Kelas: this.kelasList.length > 0 ? this.kelasList[0].ID_Kelas : '',
        Mapel: 'Matematika',
        Bab_Topik: '',
        Judul_Materi: '',
        Tipe_Konten: 'video',
        URL_Konten: '',
        Ringkasan: '',
        Urutan: this.materiList.length + 1,
        Status: 'terbit'
      };
      this.showKuisForm = false;
      this.showMateriForm = true;
      this.errorMessage = '';
    },

    openEditMateri(m) {
      this.materiForm = {
        ID_Materi: m.ID_Materi || '',
        ID_Kelas: m.ID_Kelas || '',
        Mapel: m.Mapel || 'Matematika',
        Bab_Topik: m.Bab_Topik || '',
        Judul_Materi: m.Judul_Materi || '',
        Tipe_Konten: m.Tipe_Konten || 'video',
        URL_Konten: m.URL_Konten || '',
        Ringkasan: m.Ringkasan || '',
        Urutan: Number(m.Urutan) || 1,
        Status: m.Status || 'terbit'
      };
      this.showKuisForm = false;
      this.showMateriForm = true;
      this.errorMessage = '';
    },

    async submitMateri() {
      if (!this.materiForm.ID_Kelas || !this.materiForm.Judul_Materi.trim()) {
        this.errorMessage = 'Kelas dan judul materi wajib diisi.';
        return;
      }
      this.saving = true;
      this.errorMessage = '';
      const res = await window.SabilajarApi.call('lms.save', this.materiForm);
      this.saving = false;

      if (!res.success) {
        this.errorMessage = res.message || 'Gagal menyimpan materi.';
        return;
      }
      this.showMateriForm = false;
      this.showToast(res.message || 'Materi LMS tersimpan.');
      this.loadAll();
    },

    emptySoal() {
      return {
        ID_Kuis: '',
        Pertanyaan: '',
        Gambar_URL: '',
        Opsi_A: '',
        Opsi_B: '',
        Opsi_C: '',
        Opsi_D: '',
        Kunci: 'A',
        Pembahasan: ''
      };
    },

    async openKuis(materi) {
      this.selectedMateri = materi;
      this.showMateriForm = false;
      this.showKuisForm = true;
      this.kuisItems = [];
      this.errorMessage = '';

      const res = await window.SabilajarApi.call('kuis.get', { idMateri: materi.ID_Materi });
      if (res.success && Array.isArray(res.data) && res.data.length > 0) {
        this.kuisItems = res.data;
      } else {
        this.kuisItems = [this.emptySoal()];
      }
    },

    addSoal() {
      if (this.kuisItems.length >= 10) return;
      this.kuisItems.push(this.emptySoal());
    },

    removeSoal(idx) {
      this.kuisItems.splice(idx, 1);
    },

    async submitKuis() {
      if (!this.selectedMateri || this.kuisItems.length === 0) return;
      this.saving = true;
      this.errorMessage = '';
      const res = await window.SabilajarApi.call('kuis.save', {
        ID_Materi: this.selectedMateri.ID_Materi,
        items: this.kuisItems
      });
      this.saving = false;

      if (!res.success) {
        this.errorMessage = res.message || 'Gagal menyimpan soal kuis.';
        return;
      }
      this.showKuisForm = false;
      this.showToast(res.message || 'Soal kuis tersimpan.');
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