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

    get answeredCount() {
      return this.soalList.filter((q) => {
        const val = this.jawaban[q.ID_Kuis];
        const tipe = String(q.Tipe_Soal || 'pg').toLowerCase();
        if (tipe === 'mcma') {
          return Array.isArray(val) && val.length > 0;
        }
        if (tipe === 'kategori') {
          const rows = q.Kategori_Data && Array.isArray(q.Kategori_Data.rows) ? q.Kategori_Data.rows : [];
          if (!val || typeof val !== 'object' || rows.length === 0) return false;
          return rows.every((_, rIdx) => Boolean(val[rIdx]));
        }
        return Boolean(val);
      }).length;
    },

    get progressPercent() {
      if (this.soalList.length === 0) return 0;
      return Math.round((this.answeredCount / this.soalList.length) * 100);
    },

    getTipeLabel(tipe) {
      const t = String(tipe || 'pg').toLowerCase();
      if (t === 'mcma') return 'PG Kompleks (Pilih lebih dari 1)';
      if (t === 'kategori') return 'PG Kompleks (Tabel Kategori)';
      return 'PG Biasa';
    },

    formatMath(val) {
      if (window.SabilajarEditor && typeof window.SabilajarEditor.formatMath === 'function') {
        return window.SabilajarEditor.formatMath(val);
      }
      return String(val || '');
    },

    pilihJawaban(idKuis, opsi) {
      if (this.hasil) return;
      this.jawaban[idKuis] = opsi;
    },

    toggleMcma(idKuis, opsi) {
      if (this.hasil) return;
      const current = Array.isArray(this.jawaban[idKuis]) ? this.jawaban[idKuis].slice() : [];
      const pos = current.indexOf(opsi);
      if (pos === -1) {
        current.push(opsi);
        current.sort();
      } else {
        current.splice(pos, 1);
      }
      this.jawaban[idKuis] = current;
    },

    isMcmaSelected(idKuis, opsi) {
      const current = this.jawaban[idKuis];
      return Array.isArray(current) && current.indexOf(opsi) !== -1;
    },

    pilihKategori(idKuis, rIdx, val) {
      if (this.hasil) return;
      const current = this.jawaban[idKuis] && typeof this.jawaban[idKuis] === 'object'
        ? { ...this.jawaban[idKuis] }
        : {};
      current[rIdx] = val;
      this.jawaban[idKuis] = current;
    },

    getKategoriPick(idKuis, rIdx) {
      const current = this.jawaban[idKuis];
      return current && typeof current === 'object' ? (current[rIdx] || '') : '';
    },

    getPembahasan(idKuis) {
      if (!this.hasil || !Array.isArray(this.hasil.pembahasan)) return null;
      return this.hasil.pembahasan.find((p) => String(p.ID_Kuis) === String(idKuis)) || null;
    },

    async submitKuis() {
      if (this.soalList.length === 0) return;
      const belumDijawab = this.soalList.length - this.answeredCount;
      if (belumDijawab > 0) {
        const lanjut = window.SabilajarUI && window.SabilajarUI.confirmModal
          ? await window.SabilajarUI.confirmModal({
              title: 'Ada Soal Belum Dijawab',
              message: 'Masih ada ' + belumDijawab + ' soal yang belum dipilih. Tetap kirim jawaban sekarang?',
              confirmText: 'Ya, Kirim',
              cancelText: 'Periksa Lagi'
            })
          : true;
        if (!lanjut) return;
      }

      this.submitting = true;
      this.errorMessage = '';
      const res = await window.SabilajarApi.call('kuis.submit', {
        idMateri: this.idMateri,
        jawaban: this.jawaban,
        soalIds: this.soalList.map((q) => q.ID_Kuis)
      });
      this.submitting = false;
      if (!res.success) {
        this.errorMessage = res.message || 'Gagal menilai kuis.';
        if (window.SabilajarUI && window.SabilajarUI.toast) {
          window.SabilajarUI.toast(this.errorMessage, 'error');
        }
        return;
      }
      this.hasil = res.data;
      if (window.SabilajarUI && window.SabilajarUI.toast) {
        window.SabilajarUI.toast('Latihan selesai dinilai. Skor kamu: ' + res.data.skor, 'success');
      }
      window.SabilajarApi.clearCache('siswa_lms');
      window.SabilajarApi.clearCache('siswa_dashboard');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },

    ulangiKuis() {
      this.hasil = null;
      this.jawaban = {};
      this.loadSoal();
    },

    logout() {
      window.SabilajarAuth.logout();
    }
  }));
});