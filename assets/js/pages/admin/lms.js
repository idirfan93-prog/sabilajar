document.addEventListener('alpine:init', () => {
  Alpine.data('adminLms', () => ({
    user: null,
    loading: true,
    saving: false,
    activeView: 'list',
    panduanMateri: null,
    editingPanduan: false,
    previewMateri: null,
    feedbackMateri: null,
    feedbackList: [],
    feedbackLoading: false,
    aksiOpenId: '',
    aksiPos: { top: 0, left: 0 },

    ringkasanMode: 'compose',
    panduanMode: 'compose',
    uploadingEditorKey: '',
    filterKelas: '',
    filterMapel: '',
    filterStatus: '',
    searchQuery: '',
    uploadingIdx: -1,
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
      Tipe_Konten: 'artikel',
      URL_Konten: '',
      Ringkasan: '',
      Panduan_Tentor: '',
      Urutan: 1,
      Status: 'terbit'
    },

    init() {
      const user = window.SabilajarAuth.requireRole(['admin']);
      if (!user) return;
      this.user = user;
      document.addEventListener('click', (e) => {
        if (!e.target.closest('.lms-aksi-wrap') && !e.target.closest('.lms-aksi-menu')) {
          this.aksiOpenId = '';
        }
      });
      window.addEventListener('scroll', () => {
        this.aksiOpenId = '';
      }, true);
      window.addEventListener('resize', () => {
        this.aksiOpenId = '';
      });
      this.loadAll();
    },

    async loadAll() {
      this.loading = true;
      this.errorMessage = '';
      const [resMateri, resKelas] = await Promise.all([
        window.SabilajarApi.call('lms.list', {}),
        window.SabilajarApi.swr('kelas.list', {}, 'admin_kelas', (data) => {
          if (Array.isArray(data)) this.kelasList = data;
        })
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
      if (window.SabilajarUI && window.SabilajarUI.refreshIcons) {
        this.$nextTick(() => window.SabilajarUI.refreshIcons());
      }
    },

    get filteredMateri() {
      const q = this.searchQuery.trim().toLowerCase();
      return this.materiList.filter((m) => {
        if (this.filterKelas && String(m.ID_Kelas) !== String(this.filterKelas)) return false;
        if (this.filterMapel && String(m.Mapel) !== this.filterMapel) return false;
        if (this.filterStatus && String(m.Status) !== this.filterStatus) return false;
        if (q) {
          const hay = (String(m.Judul_Materi || '') + ' ' + String(m.Bab_Topik || '')).toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
    },

    getNamaKelas(idKelas) {
      const found = this.kelasList.find((k) => String(k.ID_Kelas) === String(idKelas));
      return found ? found.Nama_Kelas : (idKelas || '-');
    },

    getEditorField(key) {
      return key === 'panduan' ? 'Panduan_Tentor' : 'Ringkasan';
    },

    getEditorRef(key) {
      return key === 'panduan' ? this.$refs.panduanEditor : this.$refs.ringkasanEditor;
    },

        loadEditorsIntoDom() {
      this.$nextTick(() => {
        if (this.$refs.ringkasanEditor) {
          this.$refs.ringkasanEditor.innerHTML = window.SabilajarEditor
            ? window.SabilajarEditor.sanitizeHtml(this.materiForm.Ringkasan)
            : (this.materiForm.Ringkasan || '');
        }
      });
    },

    loadPanduanEditorIntoDom() {
      this.$nextTick(() => {
        if (this.$refs.panduanEditor) {
          this.$refs.panduanEditor.innerHTML = window.SabilajarEditor
            ? window.SabilajarEditor.sanitizeHtml(this.materiForm.Panduan_Tentor)
            : (this.materiForm.Panduan_Tentor || '');
        }
      });
    },


    syncEditorFromCompose(key) {
      const el = this.getEditorRef(key);
      if (!el) return;
      this.materiForm[this.getEditorField(key)] = el.innerHTML;
    },

    switchEditorMode(key, mode) {
      const currentMode = key === 'panduan' ? this.panduanMode : this.ringkasanMode;
      if (currentMode === 'compose') {
        this.syncEditorFromCompose(key);
      }
      if (key === 'panduan') {
        this.panduanMode = mode;
      } else {
        this.ringkasanMode = mode;
      }
      if (mode === 'compose') {
        this.$nextTick(() => {
          const el = this.getEditorRef(key);
          if (el) {
            el.innerHTML = window.SabilajarEditor
              ? window.SabilajarEditor.sanitizeHtml(this.materiForm[this.getEditorField(key)])
              : (this.materiForm[this.getEditorField(key)] || '');
          }
        });
      }
    },

    editorExec(key, cmd, value) {
      const el = this.getEditorRef(key);
      if (!el || !window.SabilajarEditor) return;
      window.SabilajarEditor.exec(el, cmd, value);
      this.syncEditorFromCompose(key);
    },

    async insertEditorImage(event, key) {
      const file = event.target.files && event.target.files[0];
      if (!file || !window.SabilajarEditor) return;
      this.uploadingEditorKey = key;
      this.errorMessage = '';
      try {
        const compressed = await window.SabilajarEditor.compressImage(file, 960, 0.78);
        const res = await window.SabilajarApi.call('kuis.uploadImage', compressed);
        if (!res.success || !res.data || !res.data.url) {
          this.errorMessage = res.message || 'Gagal mengunggah gambar.';
          this.showToast(this.errorMessage, 'error');
        } else {
          const el = this.getEditorRef(key);
          const html = '<p><img src="' + res.data.url + '" alt="Gambar materi"></p>';
          window.SabilajarEditor.insertHtmlAtCursor(el, html);
          this.syncEditorFromCompose(key);
          this.showToast('Gambar berhasil disisipkan.', 'success');
        }
      } catch (err) {
        this.errorMessage = err.message || 'Gagal memproses gambar.';
        this.showToast(this.errorMessage, 'error');
      } finally {
        this.uploadingEditorKey = '';
        event.target.value = '';
      }
    },

    insertEditorUrl(key) {
      if (!window.SabilajarEditor) return;
      const url = window.prompt('Masukkan URL YouTube, PDF Google Drive, Tryout CBT, atau tautan web:');
      if (!url || !url.trim()) return;
      const ytId = window.SabilajarEditor.extractYoutubeId(url);
      let label = 'Buka Tautan Materi';
      if (!ytId) {
        const customLabel = window.prompt('Teks tombol tautan (kosongkan untuk default):', 'Buka Tautan Materi');
        if (customLabel && customLabel.trim()) label = customLabel.trim();
      }
      const el = this.getEditorRef(key);
      const html = window.SabilajarEditor.buildUrlEmbedHtml(url.trim(), label);
      window.SabilajarEditor.insertHtmlAtCursor(el, html);
      this.syncEditorFromCompose(key);
    },

    getEditorPreview(key) {
      const raw = this.materiForm[this.getEditorField(key)] || '';
      return window.SabilajarEditor ? window.SabilajarEditor.sanitizeHtml(raw) : raw;
    },

    scrollToTop() {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      if (window.SabilajarUI && window.SabilajarUI.refreshIcons) {
        this.$nextTick(() => window.SabilajarUI.refreshIcons());
      }
    },

        backToList() {
      this.activeView = 'list';
      this.editingPanduan = false;
      this.aksiOpenId = '';
      this.errorMessage = '';
      this.scrollToTop();
    },

    get activeAksiMateri() {
      if (!this.aksiOpenId) return null;
      return this.materiList.find((m) => String(m.ID_Materi) === String(this.aksiOpenId)) || null;
    },

    toggleAksiMenu(m, event) {
      if (!m || !m.ID_Materi) return;
      if (String(this.aksiOpenId) === String(m.ID_Materi)) {
        this.aksiOpenId = '';
        return;
      }
      const btn = event.currentTarget;
      const rect = btn.getBoundingClientRect();
      const menuWidth = 196;
      const menuHeight = 250;
      const left = Math.max(12, Math.min(window.innerWidth - menuWidth - 12, rect.right - menuWidth));
      const openUp = rect.bottom + menuHeight > window.innerHeight - 16 && rect.top > menuHeight;
      const top = openUp ? Math.max(12, rect.top - menuHeight - 6) : Math.min(window.innerHeight - 60, rect.bottom + 6);
      this.aksiPos = { top: Math.round(top), left: Math.round(left) };
      this.aksiOpenId = m.ID_Materi;
      if (window.SabilajarUI && window.SabilajarUI.refreshIcons) {
        this.$nextTick(() => window.SabilajarUI.refreshIcons());
      }
    },

    closeAksiMenu() {
      this.aksiOpenId = '';
    },

    get feedbackPahamCount() {
      return this.feedbackList.filter((f) => String(f.Status_Paham) === 'paham').length;
    },

    get feedbackBingungCount() {
      return this.feedbackList.filter((f) => String(f.Status_Paham) === 'bingung').length;
    },

    formatTanggalFeedback(val) {
      if (!val) return '-';
      if (window.SabilajarUtils && typeof window.SabilajarUtils.formatTanggal === 'function') {
        return window.SabilajarUtils.formatTanggal(val);
      }
      return String(val).slice(0, 10);
    },

    async openFeedback(m) {
      if (!m || !m.ID_Materi) return;
      this.aksiOpenId = '';
      this.selectedMateri = m;
      this.feedbackMateri = m;
      this.activeView = 'feedback';
      this.feedbackList = [];
      this.feedbackLoading = true;
      this.errorMessage = '';
      this.scrollToTop();

      const res = await window.SabilajarApi.call('lms.feedbackList', { idMateri: m.ID_Materi });
      this.feedbackLoading = false;
      if (res.success && Array.isArray(res.data)) {
        this.feedbackList = res.data;
      } else {
        this.errorMessage = res.message || 'Gagal memuat rekap feedback.';
      }
      if (window.SabilajarUI && window.SabilajarUI.refreshIcons) {
        this.$nextTick(() => window.SabilajarUI.refreshIcons());
      }
    },


    openCreateMateri() {
      this.selectedMateri = null;
      this.materiForm = {
        ID_Materi: '',
        ID_Kelas: this.kelasList.length > 0 ? this.kelasList[0].ID_Kelas : '',
        Mapel: 'Matematika',
        Bab_Topik: '',
        Judul_Materi: '',
        Tipe_Konten: 'artikel',
        URL_Konten: '',
        Ringkasan: '',
        Panduan_Tentor: '',
        Urutan: this.materiList.length + 1,
        Status: 'terbit'
      };
      this.ringkasanMode = 'compose';
      this.panduanMode = 'compose';
      this.activeView = 'materi';
      this.errorMessage = '';
      this.loadEditorsIntoDom();
      this.scrollToTop();
    },

    openEditMateri(m) {
      this.aksiOpenId = '';
      this.selectedMateri = m;
      this.materiForm = {
        ID_Materi: m.ID_Materi || '',
        ID_Kelas: m.ID_Kelas || '',
        Mapel: m.Mapel || 'Matematika',
        Bab_Topik: m.Bab_Topik || '',
        Judul_Materi: m.Judul_Materi || '',
        Tipe_Konten: m.Tipe_Konten || 'artikel',
        URL_Konten: m.URL_Konten || '',
        Ringkasan: m.Ringkasan || '',
        Panduan_Tentor: m.Panduan_Tentor || '',
        Urutan: Number(m.Urutan) || 1,
        Status: m.Status || 'terbit'
      };
      this.ringkasanMode = 'compose';
      this.panduanMode = 'compose';
      this.activeView = 'materi';
      this.errorMessage = '';
      this.loadEditorsIntoDom();
      this.scrollToTop();
    },

        openPanduan(m) {
      this.aksiOpenId = '';
      this.selectedMateri = m;
      this.panduanMateri = m;
      this.editingPanduan = false;
      this.panduanMode = 'compose';
      this.materiForm.Panduan_Tentor = m ? (m.Panduan_Tentor || '') : '';
      this.activeView = 'panduan';
      this.errorMessage = '';
      this.scrollToTop();
    },

    startEditPanduan() {
      if (!this.panduanMateri) return;
      this.materiForm.Panduan_Tentor = this.panduanMateri.Panduan_Tentor || '';
      this.panduanMode = 'compose';
      this.editingPanduan = true;
      this.errorMessage = '';
      this.loadPanduanEditorIntoDom();
      this.scrollToTop();
    },

    cancelEditPanduan() {
      this.editingPanduan = false;
      this.errorMessage = '';
      this.scrollToTop();
    },

    async submitPanduan() {
      if (!this.panduanMateri) return;
      if (this.panduanMode === 'compose') this.syncEditorFromCompose('panduan');
      const m = this.panduanMateri;
      const payload = {
        ID_Materi: m.ID_Materi || '',
        ID_Kelas: m.ID_Kelas || '',
        Mapel: m.Mapel || 'Matematika',
        Bab_Topik: m.Bab_Topik || '',
        Judul_Materi: m.Judul_Materi || '',
        Tipe_Konten: m.Tipe_Konten || 'artikel',
        URL_Konten: m.URL_Konten || '',
        Ringkasan: m.Ringkasan || '',
        Panduan_Tentor: this.materiForm.Panduan_Tentor || '',
        Urutan: Number(m.Urutan) || 1,
        Status: m.Status || 'terbit'
      };
      this.saving = true;
      this.errorMessage = '';
      const res = await window.SabilajarApi.call('lms.save', payload);
      this.saving = false;
      if (!res.success) {
        this.errorMessage = res.message || 'Gagal menyimpan panduan.';
        this.showToast(this.errorMessage, 'error');
        return;
      }
      this.panduanMateri.Panduan_Tentor = payload.Panduan_Tentor;
      if (this.selectedMateri && String(this.selectedMateri.ID_Materi) === String(m.ID_Materi)) {
        this.selectedMateri.Panduan_Tentor = payload.Panduan_Tentor;
      }
      this.editingPanduan = false;
      this.showToast(res.message || 'Panduan mengajar tersimpan.', 'success');
      this.loadAll();
      this.scrollToTop();
    },


    openPreviewMateri(m) {
      this.aksiOpenId = '';
      this.selectedMateri = m;
      this.previewMateri = m;
      this.activeView = 'preview';
      this.errorMessage = '';
      this.scrollToTop();
    },

    closePreviewMateri() {
      this.backToList();
      this.previewMateri = null;
    },

        async submitMateri() {
      if (this.ringkasanMode === 'compose') this.syncEditorFromCompose('ringkasan');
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
      this.activeView = 'list';
      this.showToast(res.message || 'Materi tersimpan.', 'success');
      this.loadAll();
      this.scrollToTop();
    },

    async deleteMateri(m) {
      this.aksiOpenId = '';
      if (!m || !m.ID_Materi) return;
      const ok = window.SabilajarUI && window.SabilajarUI.confirmModal
        ? await window.SabilajarUI.confirmModal({
            title: 'Hapus Materi?',
            message: 'Materi "' + m.Judul_Materi + '" beserta seluruh soal kuis dan progres siswa terkait akan dihapus permanen.',
            confirmText: 'Ya, Hapus',
            danger: true
          })
        : true;
      if (!ok) return;

      const res = await window.SabilajarApi.call('lms.delete', { ID_Materi: m.ID_Materi });
      if (!res.success) {
        this.errorMessage = res.message || 'Gagal menghapus materi.';
        this.showToast(this.errorMessage, 'error');
        return;
      }
      this.showToast(res.message || 'Materi dihapus.', 'success');
      this.loadAll();
    },

    emptySoal() {
      return {
        ID_Kuis: '',
        Tipe_Soal: 'pg',
        Pertanyaan: '',
        Gambar_URL: '',
        Opsi_A: '',
        Opsi_B: '',
        Opsi_C: '',
        Opsi_D: '',
        Kunci: 'A',
        Kunci_MCMA: [],
        Kategori_Data: {
          labelA: 'Benar',
          labelB: 'Salah',
          rows: [
            { teks: '', kunci: 'A' },
            { teks: '', kunci: 'B' }
          ]
        },
        Pembahasan: ''
      };
    },

    normalizeSoalFromServer(q) {
      const tipe = ['pg', 'mcma', 'kategori'].includes(String(q.Tipe_Soal || '').toLowerCase())
        ? String(q.Tipe_Soal).toLowerCase()
        : 'pg';
      const base = this.emptySoal();
      base.ID_Kuis = q.ID_Kuis || '';
      base.Tipe_Soal = tipe;
      base.Pertanyaan = q.Pertanyaan || '';
      base.Gambar_URL = q.Gambar_URL || '';
      base.Opsi_A = q.Opsi_A || '';
      base.Opsi_B = q.Opsi_B || '';
      base.Opsi_C = q.Opsi_C || '';
      base.Opsi_D = q.Opsi_D || '';
      base.Kunci = q.Kunci || 'A';
      base.Pembahasan = q.Pembahasan || '';
      if (tipe === 'mcma') {
        base.Kunci_MCMA = String(q.Kunci || '')
          .split(',')
          .map((s) => s.trim().toUpperCase())
          .filter((s) => ['A', 'B', 'C', 'D'].includes(s));
      }
      if (tipe === 'kategori' && q.Kategori_Data) {
        base.Kategori_Data = {
          labelA: q.Kategori_Data.labelA || 'Benar',
          labelB: q.Kategori_Data.labelB || 'Salah',
          rows: Array.isArray(q.Kategori_Data.rows) && q.Kategori_Data.rows.length > 0
            ? q.Kategori_Data.rows.map((r) => ({ teks: r.teks || '', kunci: r.kunci === 'B' ? 'B' : 'A' }))
            : [{ teks: '', kunci: 'A' }]
        };
      }
      return base;
    },

    toggleMcmaKunci(idx, opsi) {
      const list = this.kuisItems[idx].Kunci_MCMA || [];
      const pos = list.indexOf(opsi);
      if (pos === -1) {
        list.push(opsi);
        list.sort();
      } else {
        list.splice(pos, 1);
      }
      this.kuisItems[idx].Kunci_MCMA = list;
    },

    addKategoriRow(idx) {
      this.kuisItems[idx].Kategori_Data.rows.push({ teks: '', kunci: 'A' });
    },

    removeKategoriRow(idx, rIdx) {
      if (this.kuisItems[idx].Kategori_Data.rows.length <= 1) return;
      this.kuisItems[idx].Kategori_Data.rows.splice(rIdx, 1);
    },

    async openKuis(materi) {
      this.aksiOpenId = '';
      const idMateri = materi.ID_Materi;
      const cacheKey = 'lms_kuis_' + idMateri;
      const isSameMateri = this.selectedMateri && String(this.selectedMateri.ID_Materi) === String(idMateri);
      this.selectedMateri = materi;
      this.activeView = 'kuis';
      this.errorMessage = '';
      if (!isSameMateri || this.kuisItems.length === 0) {
        this.kuisItems = [];
      }
      this.scrollToTop();

      const applySoal = (data) => {
        if (!this.selectedMateri || String(this.selectedMateri.ID_Materi) !== String(idMateri)) return;
        if (Array.isArray(data) && data.length > 0) {
          this.kuisItems = data.map((q) => this.normalizeSoalFromServer(q));
        } else if (this.kuisItems.length === 0) {
          this.kuisItems = [this.emptySoal()];
        }
      };

      const res = await window.SabilajarApi.swr(
        'kuis.get',
        { idMateri: idMateri },
        cacheKey,
        (cachedOrFresh) => {
          if (this.saving) return;
          if (!isSameMateri || this.kuisItems.length === 0) {
            applySoal(cachedOrFresh);
          }
        }
      );

      if (res.success) {
        if (!isSameMateri || this.kuisItems.length === 0) {
          applySoal(res.data);
        }
      } else if (this.kuisItems.length === 0) {
        this.kuisItems = [this.emptySoal()];
      }
    },

    addSoal() {
      this.kuisItems.push(this.emptySoal());
    },

    async removeSoal(idx) {
      const ok = window.SabilajarUI && window.SabilajarUI.confirmModal
        ? await window.SabilajarUI.confirmModal({
            title: 'Hapus Soal?',
            message: 'Soal nomor ' + (idx + 1) + ' akan dihapus dari daftar.',
            confirmText: 'Ya, Hapus',
            danger: true
          })
        : true;
      if (!ok) return;
      this.kuisItems.splice(idx, 1);
    },

    compressImage(file, maxWidth, quality) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
        reader.onload = (ev) => {
          const img = new Image();
          img.onerror = () => reject(new Error('File bukan gambar yang valid.'));
          img.onload = () => {
            const scale = img.width > maxWidth ? (maxWidth / img.width) : 1;
            const canvas = document.createElement('canvas');
            canvas.width = Math.round(img.width * scale);
            canvas.height = Math.round(img.height * scale);
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            const dataUrl = canvas.toDataURL('image/jpeg', quality);
            resolve({
              base64: dataUrl,
              mimeType: 'image/jpeg',
              fileName: 'soal-' + Date.now() + '.jpg'
            });
          };
          img.src = ev.target.result;
        };
        reader.readAsDataURL(file);
      });
    },

    async uploadSoalImage(event, idx) {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      this.uploadingIdx = idx;
      this.errorMessage = '';
      try {
        const compressed = await this.compressImage(file, 960, 0.78);
        const res = await window.SabilajarApi.call('kuis.uploadImage', compressed);
        if (!res.success || !res.data || !res.data.url) {
          this.errorMessage = res.message || 'Gagal mengunggah gambar.';
          this.showToast(this.errorMessage, 'error');
        } else {
          this.kuisItems[idx].Gambar_URL = res.data.url;
          this.showToast('Gambar berhasil diunggah.', 'success');
        }
      } catch (err) {
        this.errorMessage = err.message || 'Gagal memproses gambar.';
        this.showToast(this.errorMessage, 'error');
      } finally {
        this.uploadingIdx = -1;
        event.target.value = '';
      }
    },

    async submitKuis() {
      if (!this.selectedMateri || this.kuisItems.length === 0) return;
      const payloadItems = this.kuisItems.map((q) => {
        const out = {
          ID_Kuis: q.ID_Kuis || '',
          Tipe_Soal: q.Tipe_Soal || 'pg',
          Pertanyaan: q.Pertanyaan || '',
          Gambar_URL: q.Gambar_URL || '',
          Opsi_A: q.Opsi_A || '',
          Opsi_B: q.Opsi_B || '',
          Opsi_C: q.Opsi_C || '',
          Opsi_D: q.Opsi_D || '',
          Kunci: q.Kunci || 'A',
          Pembahasan: q.Pembahasan || ''
        };
        if (out.Tipe_Soal === 'mcma') {
          out.Kunci = Array.isArray(q.Kunci_MCMA) ? q.Kunci_MCMA.slice().sort().join(',') : '';
        }
        if (out.Tipe_Soal === 'kategori') {
          out.Kategori_Data = q.Kategori_Data;
          out.Kunci = '';
        }
        return out;
      });

      this.saving = true;
      this.errorMessage = '';
      const res = await window.SabilajarApi.call('kuis.save', {
        ID_Materi: this.selectedMateri.ID_Materi,
        items: payloadItems
      });
      this.saving = false;
      if (!res.success) {
        this.errorMessage = res.message || 'Gagal menyimpan soal kuis.';
        this.showToast(this.errorMessage, 'error');
        return;
      }
      if (window.SabilajarApi && typeof window.SabilajarApi.clearCache === 'function') {
        window.SabilajarApi.clearCache('lms_kuis_' + this.selectedMateri.ID_Materi);
      }
      this.activeView = 'list';
      this.showToast(res.message || 'Soal kuis tersimpan.', 'success');
      this.loadAll();
      this.scrollToTop();
    },

    showToast(msg, type) {
      if (window.SabilajarUI && typeof window.SabilajarUI.toast === 'function') {
        window.SabilajarUI.toast(msg, type || 'info');
        return;
      }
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