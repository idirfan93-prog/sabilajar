document.addEventListener('alpine:init', () => {
  Alpine.data('adminRaporTka', () => ({
    user: null,
    loading: true,
    syncing: false,
    savingNote: false,
    errorMessage: '',
    successMessage: '',
    items: [],
    lastSync: '',
    searchQuery: '',
    filterPaket: '',
    selectedItem: null,
    catatanDraft: '',

    init() {
      const user = window.SabilajarAuth.requireRole(['admin']);
      if (!user) return;
      this.user = user;
      this.loadList();
    },

    get paketOptions() {
      const set = new Set();
      this.items.forEach((item) => {
        if (item.Paket_Ujian) set.add(item.Paket_Ujian);
      });
      return Array.from(set).sort();
    },

    get filteredItems() {
      const q = this.searchQuery.trim().toLowerCase();
      return this.items.filter((item) => {
        const matchPaket = !this.filterPaket || item.Paket_Ujian === this.filterPaket;
        if (!matchPaket) return false;
        if (!q) return true;
        return (
          String(item.Nama_Siswa || '').toLowerCase().includes(q) ||
          String(item.NISN_Username || '').toLowerCase().includes(q) ||
          String(item.Mapel || '').toLowerCase().includes(q) ||
          String(item.Paket_Ujian || '').toLowerCase().includes(q)
        );
      });
    },

    get totalSiswaUnik() {
      return new Set(this.filteredItems.map((i) => i.ID_Siswa)).size;
    },

    get rataRataSkor() {
      if (this.filteredItems.length === 0) return '0';
      const total = this.filteredItems.reduce((sum, i) => sum + (Number(i.Skor_Akademik) || 0), 0);
      return (Math.round((total / this.filteredItems.length) * 10) / 10).toString();
    },

    getLabelInfo(rawKodeOrName) {
      const clean = String(rawKodeOrName || '').trim();
      const key = clean.toUpperCase().replace(/\s+/g, '_');
      const map = {
        BIN_IKHTISAR: { elemen: 'Pemahaman Tekstual', nama: 'Menyusun ikhtisar/bagan teks' },
        BIN_TERSURAT: { elemen: 'Pemahaman Tekstual', nama: 'Mengidentifikasi informasi tersurat' },
        BIN_UNGKAPAN: { elemen: 'Pemahaman Inferensial', nama: 'Menjelaskan makna ungkapan/idiom' },
        BIN_SIMPULAN: { elemen: 'Pemahaman Inferensial', nama: 'Menyimpulkan ide pokok, amanat, & tokoh' },
        BIN_PERUBAHAN: { elemen: 'Pemahaman Inferensial', nama: 'Menyimpulkan perubahan objek/karakter' },
        BIN_KESESUAIAN: { elemen: 'Evaluasi & Apresiasi', nama: 'Menilai kesesuaian judul/ilustrasi teks' },
        BIN_RELEVANSI: { elemen: 'Evaluasi & Apresiasi', nama: 'Menilai relevansi & refleksi kehidupan' },
        BIN_EMOSIONAL: { elemen: 'Evaluasi & Apresiasi', nama: 'Menyimpulkan respons emosional teks fiksi' },
        MAT_BIL_PECAHAN: { elemen: 'Bilangan', nama: 'Pecahan senilai, perbandingan, pengurutan, & relasi antarbentuk' },
        MAT_BIL_CACAH: { elemen: 'Bilangan', nama: 'Operasi hitung dasar bilangan cacah' },
        MAT_BIL_OP_PECAHAN: { elemen: 'Bilangan', nama: 'Operasi pecahan & perkalian/pembagian dengan bilangan asli' },
        MAT_BIL_KPK_FPB: { elemen: 'Bilangan', nama: 'Kelipatan, faktor, KPK, dan FPB bilangan asli' },
        MAT_GEO_OBJEK: { elemen: 'Geometri & Pengukuran', nama: 'Sifat bangun datar & visualisasi bangun ruang' },
        MAT_GEO_UKUR: { elemen: 'Geometri & Pengukuran', nama: 'Satuan baku, kecepatan, keliling, luas, volume, & sudut' },
        MAT_DATA_SAJI: { elemen: 'Data', nama: 'Penyajian gambar, piktogram, diagram batang, & tabel frekuensi' },
        MAT_DATA_OLAH: { elemen: 'Data', nama: 'Pengambilan informasi & penggunaan data untuk pemecahan masalah' }
      };
      if (map[key]) return map[key];
      return { elemen: clean, nama: clean };
    },

    get kompetensiBersih() {
      const raw = this.selectedItem && Array.isArray(this.selectedItem.Kompetensi)
        ? this.selectedItem.Kompetensi
        : [];
      return raw
        .filter((el) => {
          const text = String(el.kode || el.elemen || '').toLowerCase();
          return text && !text.includes('gemini');
        })
        .map((el) => {
          const info = this.getLabelInfo(el.kode || el.elemen);
          const ind = Array.isArray(el.indikator) && el.indikator[0] ? el.indikator[0] : null;
          const namaInd = ind && ind.nama && !String(ind.nama).startsWith('Skor ')
            ? ind.nama
            : info.nama;
          return {
            elemen: el.kode ? el.elemen : info.elemen,
            label: namaInd,
            capaian: Math.round((Number(el.capaian) || 0) * 10) / 10
          };
        });
    },

    get kompetensiGrup() {
      const groups = {};
      this.kompetensiBersih.forEach((item) => {
        if (!groups[item.elemen]) groups[item.elemen] = [];
        groups[item.elemen].push(item);
      });
      return Object.keys(groups).map((elemen) => {
        const items = groups[elemen];
        const sum = items.reduce((acc, it) => acc + it.capaian, 0);
        const rata = Math.round((sum / items.length) * 10) / 10;
        return { elemen, rata, items };
      });
    },

    get kekuatanList() {
      return this.kompetensiBersih
        .filter((it) => it.capaian >= 75)
        .map((it) => `${it.elemen} - ${it.label} (${it.capaian}%)`);
    },

    get kelemahanList() {
      return this.kompetensiBersih
        .filter((it) => it.capaian < 67)
        .map((it) => `${it.elemen} - ${it.label} (${it.capaian}%)`);
    },

    get ringkasanAnalisis() {
      if (!this.selectedItem) return '';
      const skor = Number(this.selectedItem.Skor_Akademik) || 0;
      const total = this.kompetensiBersih.length;
      if (total === 0) return 'Belum ada ringkasan analisis akademik.';
      const status = skor >= 75
        ? 'menunjukkan penguasaan baik.'
        : skor >= 60
          ? 'mencapai ketuntasan dasar, namun masih perlu penguatan bertahap pada beberapa indikator.'
          : 'memerlukan pendampingan dan latihan bertahap pada materi inti.';
      return `Peserta didik ${this.selectedItem.Nama_Siswa} memperoleh skor akademik ${skor}/100 pada ${total} indikator yang diujikan dan ${status}`;
    },

    async loadList() {
      this.loading = true;
      this.errorMessage = '';
      const res = await window.SabilajarApi.call('rapor.list', {});
      this.loading = false;
      if (!res || !res.success) {
        if (res && res.code !== 'UNAUTHORIZED') {
          this.errorMessage = res.message || 'Gagal memuat daftar rapor TKA.';
        }
        return;
      }
      const data = res.data || {};
      this.items = Array.isArray(data.items) ? data.items : [];
      this.lastSync = data.lastSync || '';
    },

    async syncCbt() {
      this.syncing = true;
      this.errorMessage = '';
      this.successMessage = '';
      const res = await window.SabilajarApi.call('cbt.sync', {});
      this.syncing = false;
      if (!res || !res.success) {
        this.errorMessage = (res && res.message) || 'Sinkronisasi nilai CBT gagal.';
        return;
      }
      this.successMessage = res.message || 'Sinkronisasi nilai CBT selesai.';
      await this.loadList();
    },

    openDetail(item) {
      this.selectedItem = item;
      this.catatanDraft = item.Catatan_Tentor || '';
    },

    closeDetail() {
      this.selectedItem = null;
      this.catatanDraft = '';
    },

    async simpanCatatan() {
      if (!this.selectedItem) return;
      this.savingNote = true;
      this.errorMessage = '';
      this.successMessage = '';
      const res = await window.SabilajarApi.call('rapor.note', {
        ID_Sync: this.selectedItem.ID_Sync,
        Catatan_Tentor: this.catatanDraft
      });
      this.savingNote = false;
      if (!res || !res.success) {
        this.errorMessage = (res && res.message) || 'Gagal menyimpan catatan tentor.';
        return;
      }
      this.selectedItem.Catatan_Tentor = this.catatanDraft;
      const idx = this.items.findIndex((i) => i.ID_Sync === this.selectedItem.ID_Sync);
      if (idx !== -1) this.items[idx].Catatan_Tentor = this.catatanDraft;
      this.successMessage = res.message || 'Catatan tentor berhasil disimpan.';
      this.closeDetail();
    },

    escapeHtml(str) {
      return String(str || '')
        .replace(/&/g, '&')
        .replace(/</g, '<')
        .replace(/>/g, '>')
        .replace(/"/g, '"');
    },

    cetakPdf() {
      if (!this.selectedItem) return;
      const item = this.selectedItem;
      const tgl = this.formatTanggal(new Date().toISOString());
      const rowsHtml = this.kompetensiGrup.map((g, idx) => {
        const sub = g.items.map((it) => (
          `<tr><td style="padding:6px 10px 6px 24px;border:1px solid #cbd5e1;">${this.escapeHtml(it.label)}</td><td style="padding:6px 10px;border:1px solid #cbd5e1;text-align:right;font-variant-numeric:tabular-nums;">${it.capaian}%</td></tr>`
        )).join('');
        return `<tr style="background:#f1f5f9;font-weight:700;"><td style="padding:7px 10px;border:1px solid #cbd5e1;">${idx + 1}. ${this.escapeHtml(g.elemen)}</td><td style="padding:7px 10px;border:1px solid #cbd5e1;text-align:right;font-variant-numeric:tabular-nums;">${g.rata}%</td></tr>${sub}`;
      }).join('');

      const kuatHtml = this.kekuatanList.length
        ? this.kekuatanList.map((k) => `<li>${this.escapeHtml(k)}</li>`).join('')
        : '<li>Belum ada indikator di atas 75%.</li>';
      const lemahHtml = this.kelemahanList.length
        ? this.kelemahanList.map((w) => `<li>${this.escapeHtml(w)}</li>`).join('')
        : '<li>Semua indikator sudah mencapai ketuntasan dasar.</li>';
      const catatan = this.catatanDraft || item.Catatan_Tentor || 'Belum ada catatan khusus dari tentor.';

      const html = `<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"><title>Rapor TKA - ${this.escapeHtml(item.Nama_Siswa)}</title><style>body{font-family:Arial,sans-serif;color:#0f172a;margin:0;padding:24px;font-size:12px;line-height:1.5}.kop{border-bottom:3px double #0f172a;padding-bottom:10px;margin-bottom:14px;text-align:center}.kop h1{margin:0;font-size:18px;letter-spacing:.03em}.kop p{margin:2px 0 0;font-size:12px;color:#334155}.meta{width:100%;border-collapse:collapse;margin-bottom:14px}.meta td{padding:3px 6px;vertical-align:top}.sec-title{font-size:13px;font-weight:700;margin:14px 0 6px;color:#0f172a}table.tbl{width:100%;border-collapse:collapse;margin-bottom:12px}.tbl th{background:#e2e8f0;padding:7px 10px;border:1px solid #cbd5e1;text-align:left}.box{border:1px solid #cbd5e1;border-radius:6px;padding:10px 12px;background:#f8fafc;margin-bottom:10px}.ttd{width:100%;margin-top:28px;border-collapse:collapse}.ttd td{width:50%;text-align:center;vertical-align:top;padding:6px}@media print{body{padding:10px}@page{size:A4;margin:14mm}}</style></head><body><div class="kop"><h1>SABILAJAR BIMBINGAN BELAJAR</h1><p>LAPORAN INDIVIDUAL HASIL TRYOUT TKA & ANALISIS KOMPETENSI PESERTA DIDIK</p></div><table class="meta"><tr><td style="width:150px;">Nama Siswa</td><td>: <strong>${this.escapeHtml(item.Nama_Siswa)}</strong></td><td style="width:130px;">Paket Ujian</td><td>: ${this.escapeHtml(item.Paket_Ujian || '-')}</td></tr><tr><td>NISN / Username</td><td>: ${this.escapeHtml(item.NISN_Username || '-')}</td><td>Mapel</td><td>: ${this.escapeHtml(item.Mapel || '-')}</td></tr><tr><td>Skor Akademik</td><td>: <strong style="font-size:14px;">${item.Skor_Akademik} / 100</strong></td><td>Benar / Salah</td><td>: ${item.Benar} / ${item.Salah}</td></tr></table><div class="sec-title">A. Capaian Kompetensi Mata Pelajaran</div><table class="tbl"><thead><tr><th>Elemen & Penjelasan Kompetensi</th><th style="width:100px;text-align:right;">Capaian</th></tr></thead><tbody>${rowsHtml || '<tr><td colspan="2" style="padding:8px;border:1px solid #cbd5e1;">Rincian belum tersedia.</td></tr>'}</tbody></table><div class="sec-title">B. Analisis Capaian & Catatan Tentor</div><div class="box"><p style="margin:0 0 8px;"><strong>Ringkasan:</strong> ${this.escapeHtml(this.ringkasanAnalisis)}</p><p style="margin:0 0 4px;"><strong>Kekuatan Utama:</strong></p><ul style="margin:0 0 8px;padding-left:18px;">${kuatHtml}</ul><p style="margin:0 0 4px;"><strong>Perlu Ditingkatkan:</strong></p><ul style="margin:0 0 8px;padding-left:18px;">${lemahHtml}</ul><p style="margin:0;"><strong>Catatan Tentor:</strong> ${this.escapeHtml(catatan)}</p></div><table class="ttd"><tr><td>Mengetahui,<br>Orang Tua / Wali Murid<br><br><br><br>( ............................ )</td><td>${this.escapeHtml(tgl)}<br>Tentor / Pengampu SABILAJAR<br><br><br><br>( ............................ )</td></tr></table><script>window.onload=function(){window.print();};</script></body></html>`;

      const win = window.open('', '_blank');
      if (!win) {
        this.errorMessage = 'Popup diblokir browser. Izinkan popup untuk mencetak PDF.';
        return;
      }
      win.document.open();
      win.document.write(html);
      win.document.close();
    },

    kirimWa() {
      if (!this.selectedItem) return;
      const item = this.selectedItem;
      const kuat = this.kekuatanList.length > 0 ? this.kekuatanList.map((k) => `- ${k}`).join('\n') : '- (Belum ada indikator di atas 75%)';
      const lemah = this.kelemahanList.length > 0 ? this.kelemahanList.map((w) => `- ${w}`).join('\n') : '- Semua indikator sudah tuntas dasar';
      const catatan = (this.catatanDraft || item.Catatan_Tentor || '').trim();
      const linkPdf = item.Link_Laporan_CBT ? `\n\nLaporan PDF Lengkap:\n${item.Link_Laporan_CBT}` : '';

      const pesan = [
        `*LAPORAN TRYOUT TKA — SABILAJAR*`,
        `Nama: *${item.Nama_Siswa}*`,
        `NISN/Username: ${item.NISN_Username || '-'}`,
        `Paket: ${item.Paket_Ujian || '-'}`,
        `Skor Akademik: *${item.Skor_Akademik}/100* (Benar: ${item.Benar} | Salah: ${item.Salah})`,
        ``,
        `*Kekuatan Utama:*`,
        kuat,
        ``,
        `*Perlu Ditingkatkan:*`,
        lemah,
        catatan ? `\n*Catatan Tentor:*\n${catatan}` : '',
        linkPdf
      ].filter(Boolean).join('\n');

      window.open(`https://wa.me/?text=${encodeURIComponent(pesan)}`, '_blank', 'noopener,noreferrer');
    },

    getSkorBadge(val) {
      const n = Number(val) || 0;
      if (n >= 75) return 'badge-success';
      if (n >= 60) return 'badge-sky';
      return 'badge-warning';
    },

    formatTanggal(val) {
      return window.SabilajarUtils.formatTanggal(val);
    },

    logout() {
      window.SabilajarAuth.logout();
    }
  }));
});