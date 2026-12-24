document.addEventListener('alpine:init', () => {
  Alpine.data('adminKeuangan', () => ({
    user: null,
    activeTab: 'ringkasan',
    loading: true,
    saving: false,
    showKasForm: false,
    bulanFilter: window.SabilajarUtils.currentMonthLocal(),
    tipeFilter: '',
    statusSppFilter: '',
    errorMessage: '',
    toastMessage: '',
    toastTimer: null,
    kasList: [],
    sppList: [],
    honorList: [],
    ringkasan: {
      bulan: '',
      totalMasuk: 0,
      totalKeluar: 0,
      profit: 0,
      saldoKas: 0
    },
    kasForm: {
      Tanggal: window.SabilajarUtils.todayLocal(),
      Tipe: 'keluar',
      Kategori: 'Operasional Belajar & ATK',
      Deskripsi: '',
      Nominal: '',
      Metode: 'tunai',
      Bukti_URL: ''
    },

    init() {
      const user = window.SabilajarAuth.requireRole(['admin']);
      if (!user) return;
      this.user = user;
      this.loadAll();
    },

    async loadAll() {
      this.loading = true;
      this.errorMessage = '';
      const [resKas, resSpp, resHonor] = await Promise.all([
        window.SabilajarApi.call('kas.list', {
          bulan: this.bulanFilter,
          tipe: this.tipeFilter
        }),
        window.SabilajarApi.call('spp.list', {
          bulan: this.bulanFilter,
          status: this.statusSppFilter
        }),
        window.SabilajarApi.call('honor.rekap', {
          bulan: this.bulanFilter
        })
      ]);
      this.loading = false;

      if (resKas.success && resKas.data) {
        this.kasList = Array.isArray(resKas.data.items) ? resKas.data.items : [];
        this.ringkasan = resKas.data.ringkasan || this.ringkasan;
      } else if (!resKas.success && resKas.code !== 'UNAUTHORIZED') {
        this.errorMessage = resKas.message || 'Gagal memuat Buku Besar.';
      }

      if (resSpp.success && Array.isArray(resSpp.data)) {
        this.sppList = resSpp.data;
      }

      if (resHonor.success && Array.isArray(resHonor.data)) {
        this.honorList = resHonor.data;
      }
    },

    async generateSpp() {
      this.saving = true;
      const res = await window.SabilajarApi.call('spp.generate', {
        bulan: this.bulanFilter
      });
      this.saving = false;
      this.showToast(res.message || (res.success ? 'Tagihan SPP dibuat.' : 'Gagal membuat tagihan SPP.'));
      if (res.success) {
        this.loadAll();
      }
    },

    async bayarSpp(item) {
      const res = await window.SabilajarApi.call('spp.pay', {
        ID_Transaksi: item.ID_Transaksi,
        Metode: 'tunai',
        Tanggal_Bayar: new Date().toISOString().slice(0, 10)
      });
      this.showToast(res.message || (res.success ? 'SPP ditandai lunas.' : 'Gagal mencatat pembayaran SPP.'));
      if (res.success) {
        this.loadAll();
      }
    },

    async bayarHonor(item) {
      const res = await window.SabilajarApi.call('honor.pay', {
        ID_Tentor: item.ID_Tentor,
        Bulan: item.Bulan,
        Metode: 'transfer',
        Tanggal: new Date().toISOString().slice(0, 10)
      });
      this.showToast(res.message || (res.success ? 'Honor tentor dicatat.' : 'Gagal mencatat honor tentor.'));
      if (res.success) {
        this.loadAll();
      }
    },

    openKasForm() {
      this.kasForm = {
        Tanggal: new Date().toISOString().slice(0, 10),
        Tipe: 'keluar',
        Kategori: 'Operasional Belajar & ATK',
        Deskripsi: '',
        Nominal: '',
        Metode: 'tunai',
        Bukti_URL: ''
      };
      this.errorMessage = '';
      this.showKasForm = true;
    },

    async submitKas() {
      if (!this.kasForm.Deskripsi.trim() || Number(this.kasForm.Nominal) <= 0) {
        this.errorMessage = 'Deskripsi dan nominal lebih dari 0 wajib diisi.';
        return;
      }
      this.saving = true;
      this.errorMessage = '';
      const res = await window.SabilajarApi.call('kas.add', {
        Tanggal: this.kasForm.Tanggal,
        Tipe: this.kasForm.Tipe,
        Kategori: this.kasForm.Kategori,
        Deskripsi: this.kasForm.Deskripsi.trim(),
        Nominal: Number(this.kasForm.Nominal),
        Metode: this.kasForm.Metode,
        Bukti_URL: this.kasForm.Bukti_URL.trim()
      });
      this.saving = false;

      if (!res.success) {
        this.errorMessage = res.message || 'Gagal mencatat transaksi kas.';
        return;
      }
      this.showKasForm = false;
      this.showToast(res.message || 'Transaksi kas dicatat.');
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