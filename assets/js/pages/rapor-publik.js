(function () {
  const LABEL_MAP = {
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

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&')
      .replace(/</g, '<')
      .replace(/>/g, '>')
      .replace(/"/g, '"');
  }

  function getLabelInfo(rawKodeOrName) {
    const clean = String(rawKodeOrName || '').trim();
    const key = clean.toUpperCase().replace(/\s+/g, '_');
    if (LABEL_MAP[key]) return LABEL_MAP[key];
    return { elemen: clean, nama: clean };
  }

  function showError(msg) {
    const loading = document.getElementById('rpLoading');
    const errEl = document.getElementById('rpError');
    loading.hidden = true;
    errEl.textContent = msg;
    errEl.hidden = false;
  }

  function renderRapor(item) {
    const raw = Array.isArray(item.Kompetensi) ? item.Kompetensi : [];
    const bersih = raw
      .filter((el) => {
        const text = String(el.kode || el.elemen || '').toLowerCase();
        return text && !text.includes('gemini');
      })
      .map((el) => {
        const info = getLabelInfo(el.kode || el.elemen);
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

    const groups = {};
    bersih.forEach((b) => {
      if (!groups[b.elemen]) groups[b.elemen] = [];
      groups[b.elemen].push(b);
    });
    const grouped = Object.keys(groups).map((elemen) => {
      const items = groups[elemen];
      const sum = items.reduce((acc, it) => acc + it.capaian, 0);
      return { elemen, rata: Math.round((sum / items.length) * 10) / 10, items };
    });

    const rowsHtml = grouped.map((g, idx) => {
      const sub = g.items.map((it) => (
        `<tr><td class="sub-ind">${escapeHtml(it.label)}</td><td class="num-right">${it.capaian}%</td></tr>`
      )).join('');
      return `<tr class="row-grup"><td>${idx + 1}. ${escapeHtml(g.elemen)}</td><td class="num-right">${g.rata}%</td></tr>${sub}`;
    }).join('');

    const skor = Number(item.Skor_Akademik) || 0;
    const status = skor >= 75
      ? 'menunjukkan penguasaan baik.'
      : skor >= 60
        ? 'mencapai ketuntasan dasar, namun masih perlu penguatan bertahap pada beberapa indikator.'
        : 'memerlukan pendampingan dan latihan bertahap pada materi inti.';
    const ringkasan = bersih.length > 0
      ? `Peserta didik ${item.Nama_Siswa} memperoleh skor akademik ${skor}/100 pada ${bersih.length} indikator yang diujikan dan ${status}`
      : 'Belum ada ringkasan analisis akademik.';

    const kuatItems = bersih.filter((it) => it.capaian >= 75);
    const lemahItems = bersih.filter((it) => it.capaian < 67);

    const kuatHtml = kuatItems.length
      ? kuatItems.map((it) => `<div class="eval-item"><span>${escapeHtml(it.label)}</span><span class="eval-badge eval-badge-ok">${it.capaian}%</span></div>`).join('')
      : '<div class="eval-empty">Belum ada indikator di atas 75%.</div>';
    const lemahHtml = lemahItems.length
      ? lemahItems.map((it) => `<div class="eval-item"><span>${escapeHtml(it.label)}</span><span class="eval-badge eval-badge-warn">${it.capaian}%</span></div>`).join('')
      : '<div class="eval-empty">Semua indikator sudah mencapai ketuntasan dasar.</div>';

    const catatan = String(item.Catatan_Tentor || 'Belum ada catatan khusus dari tentor.').trim();
    const tgl = new Date().toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });

    const sheet = document.getElementById('rpSheet');
    sheet.classList.toggle('is-compact', catatan.length > 180);
    document.title = `Rapor TKA - ${item.Nama_Siswa}`;

    sheet.innerHTML = [
      `<div class="kop"><h1>SABILAJAR BIMBINGAN BELAJAR</h1><p>LAPORAN INDIVIDUAL HASIL TRYOUT TKA & ANALISIS KOMPETENSI PESERTA DIDIK</p></div>`,
      `<table class="meta">`,
      `<tr><td style="width:120px;">Nama Siswa</td><td>: <strong>${escapeHtml(item.Nama_Siswa)}</strong></td><td style="width:110px;">Paket Ujian</td><td>: ${escapeHtml(item.Paket_Ujian || '-')}</td></tr>`,
      `<tr><td>NISN / Username</td><td>: ${escapeHtml(item.NISN_Username || '-')}</td><td>Mapel</td><td>: ${escapeHtml(item.Mapel || '-')}</td></tr>`,
      `<tr><td>Skor Akademik</td><td>: <strong style="font-size:12.5px;">${skor} / 100</strong></td><td>Benar / Salah</td><td>: ${item.Benar} / ${item.Salah}</td></tr>`,
      `</table>`,
      `<div class="sec-title">A. Capaian Kompetensi Mata Pelajaran</div>`,
      `<table class="tbl"><thead><tr><th>Elemen & Penjelasan Kompetensi</th><th style="width:88px;text-align:right;">Capaian</th></tr></thead><tbody>${rowsHtml || '<tr><td colspan="2">Rincian belum tersedia.</td></tr>'}</tbody></table>`,
      `<div class="sec-title">B. Analisis Capaian & Catatan Tentor</div>`,
      `<div class="box">`,
      `<p style="margin:0 0 6px;"><strong>Ringkasan:</strong> ${escapeHtml(ringkasan)}</p>`,
      `<div class="eval-grid">`,
      `<div class="eval-col-left"><strong class="eval-title">Kekuatan Utama:</strong>${kuatHtml}</div>`,
      `<div class="eval-col-right"><strong class="eval-title">Perlu Ditingkatkan:</strong>${lemahHtml}</div>`,
      `</div>`,
      `<p class="catatan-line"><strong>Catatan Tentor:</strong> ${escapeHtml(catatan)}</p>`,
      `</div>`,
      `<table class="ttd"><tr>`,
      `<td>Mengetahui,<br>Orang Tua / Wali Murid<div class="ttd-space"></div>( ............................ )</td>`,
      `<td>Tirtomoyo, ${escapeHtml(tgl)}<br>Tentor / Pengampu SABILAJAR<div class="ttd-space"></div>( ............................ )</td>`,
      `</tr></table>`
    ].join('');

    document.getElementById('rpLoading').hidden = true;
    document.getElementById('rpToolbar').hidden = false;
    sheet.hidden = false;
  }

  async function init() {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('id') || '';
    const key = params.get('key') || '';
    if (!id || !key) {
      showError('Tautan rapor tidak lengkap. Pastikan Anda membuka tautan penuh dari pesan WhatsApp.');
      return;
    }

    const res = await window.SabilajarApi.call('rapor.public', { id, key }, { skipAuthRedirect: true });
    if (!res || !res.success || !res.data) {
      showError((res && res.message) || 'Tautan rapor tidak valid atau gagal dimuat.');
      return;
    }

    renderRapor(res.data);

    const btn = document.getElementById('btnSimpanHp');
    if (btn) {
      btn.addEventListener('click', async () => {
        const sheet = document.getElementById('rpSheet');
        if (!sheet) return;

        if (typeof window.html2pdf !== 'function') {
          window.print();
          return;
        }

        const safeName = String(res.data.Nama_Siswa || 'Siswa')
          .trim()
          .replace(/[^a-zA-Z0-9]+/g, '-')
          .replace(/^-|-$/g, '');

        const originalText = btn.textContent;
        btn.disabled = true;
        btn.textContent = 'Menyiapkan PDF...';

        try {
          await window.html2pdf().set({
            margin: [8, 10, 8, 10],
            filename: `Rapor-TKA-${safeName || 'Siswa'}.pdf`,
            image: { type: 'jpeg', quality: 0.96 },
            html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff' },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
            pagebreak: { mode: ['avoid-all', 'css', 'legacy'] }
          }).from(sheet).save();
        } catch (err) {
          window.print();
        } finally {
          btn.disabled = false;
          btn.textContent = originalText;
        }
      });
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();