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
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    },

    cetakPdf() {
      if (!this.selectedItem) return;
      const item = this.selectedItem;
      const tgl = new Date().toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      });
      const catatan = (this.catatanDraft || item.Catatan_Tentor || 'Belum ada catatan khusus dari tentor.').trim();
      const isCompact = catatan.length > 180;
      const bodyFontSize = isCompact ? '10px' : '11px';
      const bodyLineHeight = isCompact ? '1.28' : '1.35';
      const cellPad = isCompact ? '3px 7px' : '5px 8px';
      const subPad = isCompact ? '3px 7px 3px 18px' : '4px 8px 4px 20px';

      const rowsHtml = this.kompetensiGrup.map((g, idx) => {
        const sub = g.items.map((it) => (
          `<tr><td style="padding:${subPad};border:1px solid #cbd5e1;">${this.escapeHtml(it.label)}</td><td style="padding:${cellPad};border:1px solid #cbd5e1;text-align:right;font-variant-numeric:tabular-nums;">${it.capaian}%</td></tr>`
        )).join('');
        return `<tr style="background:#f1f5f9;font-weight:700;"><td style="padding:${cellPad};border:1px solid #cbd5e1;">${idx + 1}. ${this.escapeHtml(g.elemen)}</td><td style="padding:${cellPad};border:1px solid #cbd5e1;text-align:right;font-variant-numeric:tabular-nums;">${g.rata}%</td></tr>${sub}`;
      }).join('');

      const kuatItems = this.kompetensiBersih.filter((it) => it.capaian >= 75);
      const lemahItems = this.kompetensiBersih.filter((it) => it.capaian < 67);

      const kuatHtml = kuatItems.length
        ? kuatItems.map((it) => `<div class="eval-item"><span>${this.escapeHtml(it.label)}</span><span class="eval-badge eval-badge-ok">${it.capaian}%</span></div>`).join('')
        : '<div class="eval-empty">Belum ada indikator di atas 75%.</div>';
      const lemahHtml = lemahItems.length
        ? lemahItems.map((it) => `<div class="eval-item"><span>${this.escapeHtml(it.label)}</span><span class="eval-badge eval-badge-warn">${it.capaian}%</span></div>`).join('')
        : '<div class="eval-empty">Semua indikator sudah mencapai ketuntasan dasar.</div>';

      const html = `<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"><title>Rapor TKA - ${this.escapeHtml(item.Nama_Siswa)}</title><style>body{font-family:Arial,sans-serif;color:#0f172a;margin:0;padding:16px;font-size:${bodyFontSize};line-height:${bodyLineHeight}}.kop{border-bottom:3px double #0f172a;padding-bottom:8px;margin-bottom:10px;text-align:center}.kop h1{margin:0;font-size:16px;letter-spacing:.03em}.kop p{margin:2px 0 0;font-size:11px;color:#334155}.meta{width:100%;border-collapse:collapse;margin-bottom:10px}.meta td{padding:2px 4px;vertical-align:top}.sec-title{font-size:12px;font-weight:700;margin:10px 0 4px;color:#0f172a}table.tbl{width:100%;border-collapse:collapse;margin-bottom:8px}.tbl th{background:#e2e8f0;padding:${cellPad};border:1px solid #cbd5e1;text-align:left}.box{border:1px solid #cbd5e1;border-radius:6px;padding:8px 10px;background:#f8fafc;margin-bottom:8px}.eval-grid{display:grid;grid-template-columns:1fr 1fr;margin:6px 0}.eval-col-left{padding-right:10px;border-right:1px solid #cbd5e1}.eval-col-right{padding-left:10px}.eval-title{display:block;margin-bottom:4px}.eval-item{display:flex;justify-content:space-between;align-items:flex-start;gap:8px;padding:2.5px 0;border-bottom:1px dashed #e2e8f0}.eval-item:last-child{border-bottom:none}.eval-badge{white-space:nowrap;font-weight:700;font-variant-numeric:tabular-nums;font-size:0.92em;padding:1px 6px;border-radius:999px}.eval-badge-ok{background:#dcfce7;color:#166534}.eval-badge-warn{background:#fef3c7;color:#92400e}.eval-empty{color:#64748b;font-style:italic;padding:2px 0}.ttd{width:100%;margin-top:14px;border-collapse:collapse;page-break-inside:avoid;break-inside:avoid}.ttd td{width:50%;text-align:center;vertical-align:top;padding:4px}.ttd-space{height:50px}@media print{body{padding:0}@page{size:A4;margin:10mm 12mm}}</style></head><body><div class="kop"><h1>SABILAJAR BIMBINGAN BELAJAR</h1><p>LAPORAN INDIVIDUAL HASIL TRYOUT TKA & ANALISIS KOMPETENSI PESERTA DIDIK</p></div><table class="meta"><tr><td style="width:120px;">Nama Siswa</td><td>: <strong>${this.escapeHtml(item.Nama_Siswa)}</strong></td><td style="width:110px;">Paket Ujian</td><td>: ${this.escapeHtml(item.Paket_Ujian || '-')}</td></tr><tr><td>NISN / Username</td><td>: ${this.escapeHtml(item.NISN_Username || '-')}</td><td>Mapel</td><td>: ${this.escapeHtml(item.Mapel || '-')}</td></tr><tr><td>Skor Akademik</td><td>: <strong style="font-size:12.5px;">${item.Skor_Akademik} / 100</strong></td><td>Benar / Salah</td><td>: ${item.Benar} / ${item.Salah}</td></tr></table><div class="sec-title">A. Capaian Kompetensi Mata Pelajaran</div><table class="tbl"><thead><tr><th>Elemen & Penjelasan Kompetensi</th><th style="width:88px;text-align:right;">Capaian</th></tr></thead><tbody>${rowsHtml || '<tr><td colspan="2" style="padding:6px;border:1px solid #cbd5e1;">Rincian belum tersedia.</td></tr>'}</tbody></table><div class="sec-title">B. Analisis Capaian & Catatan Tentor</div><div class="box"><p style="margin:0 0 6px;"><strong>Ringkasan:</strong> ${this.escapeHtml(this.ringkasanAnalisis)}</p><div class="eval-grid"><div class="eval-col-left"><strong class="eval-title">Kekuatan Utama:</strong>${kuatHtml}</div><div class="eval-col-right"><strong class="eval-title">Perlu Ditingkatkan:</strong>${lemahHtml}</div></div><p style="margin:6px 0 0;padding-top:6px;border-top:1px dashed #cbd5e1;"><strong>Catatan Tentor:</strong> ${this.escapeHtml(catatan)}</p></div><table class="ttd"><tr><td>Mengetahui,<br>Orang Tua / Wali Murid<div class="ttd-space"></div>( ............................ )</td><td>Tirtomoyo, ${this.escapeHtml(tgl)}<br>Tentor / Pengampu SABILAJAR<div class="ttd-space"></div>( ............................ )</td></tr></table><script>window.onload=function(){window.print();};</script></body></html>`;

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
      const catatan = (this.catatanDraft || item.Catatan_Tentor || '').trim();
      const bagianCatatan = catatan ? `\n*Catatan Tentor:*\n${catatan}\n` : '';
      const linkRaporOnline = item.Public_Key
        ? `https://sabilajar.pages.dev/rapor/?id=${encodeURIComponent(item.ID_Sync)}&key=${encodeURIComponent(item.Public_Key)}`
        : (item.Link_Laporan_CBT || '');
      const bagianPdf = linkRaporOnline
        ? `Untuk melihat dan menyimpan laporan lengkap (PDF) ke HP, silakan buka tautan berikut:\n${linkRaporOnline}`
        : `Untuk rincian capaian kompetensi dan evaluasi lengkapnya, silakan lihat pada *dokumen PDF* yang kami lampirkan bersama pesan ini.`;

      const pesan = [
        `Assalamu'alaikum / Salam hangat Bapak/Ibu Orang Tua/Wali dari *${item.Nama_Siswa}*,`,
        ``,
        `Berikut kami sampaikan ringkasan hasil Tryout TKA ananda di *SABILAJAR*:`,
        `• Paket: ${item.Paket_Ujian || '-'}`,
        `• Skor Akademik: *${item.Skor_Akademik}/100* (Benar: ${item.Benar} | Salah: ${item.Salah})`,
        bagianCatatan,
        bagianPdf,
        ``,
        `Terima kasih atas perhatian dan kerja sama Bapak/Ibu.`,
        `Salam hangat,`,
        `*Tim SABILAJAR*`
      ].join('\n');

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