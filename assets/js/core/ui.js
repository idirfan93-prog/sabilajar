(function () {
  function refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  }

  function getVersionLabel() {
    const v = window.SABILAJAR_CONFIG && window.SABILAJAR_CONFIG.APP_VERSION
      ? window.SABILAJAR_CONFIG.APP_VERSION
      : '1.0.1';
    return 'V.' + v;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function injectSidebarVersion(user) {
    const sidebar = document.querySelector('.sidebar');
    if (!sidebar) return;

    const oldFooter = document.querySelector('.app-footer');
    if (oldFooter) {
      oldFooter.style.display = 'none';
    }

    if (sidebar.querySelector('.sidebar-footer')) return;

    const nav = sidebar.querySelector('.sidebar-nav');
    if (user && user.role === 'admin' && nav && !nav.querySelector('a[href="/admin/masukan"]')) {
      const link = document.createElement('a');
      link.href = '/admin/masukan';
      link.className = 'nav-link' + (window.location.pathname.startsWith('/admin/masukan') ? ' active' : '');
      link.innerHTML = '<i data-lucide="inbox"></i><span>Kotak Masuk</span>';
      nav.appendChild(link);
    }

    const logoutBtn = sidebar.querySelector('button.btn-danger');
    const footer = document.createElement('div');
    footer.className = 'sidebar-footer';

    if (user && (user.role === 'tentor' || user.role === 'siswa')) {
      const fbBtn = document.createElement('button');
      fbBtn.type = 'button';
      fbBtn.className = 'btn btn-outline btn-block';
      fbBtn.innerHTML = '<i data-lucide="message-square-plus"></i><span>Masukan &amp; Kendala</span>';
      fbBtn.addEventListener('click', openFeedbackModal);
      footer.appendChild(fbBtn);
    }

    if (logoutBtn) {
      footer.appendChild(logoutBtn);
    }

    const versionRow = document.createElement('div');
    versionRow.className = 'version-row';
    const verText = document.createElement('span');
    verText.textContent = getVersionLabel();
    versionRow.appendChild(verText);

    if (user && user.role === 'admin') {
      const infoBtn = document.createElement('button');
      infoBtn.type = 'button';
      infoBtn.className = 'icon-info-btn';
      infoBtn.title = 'Lihat Changelog Aplikasi';
      infoBtn.setAttribute('aria-label', 'Changelog Aplikasi');
      infoBtn.innerHTML = '<i data-lucide="info"></i>';
      infoBtn.addEventListener('click', openChangelogModal);
      versionRow.appendChild(infoBtn);
    }

    footer.appendChild(versionRow);
    sidebar.appendChild(footer);
  }

  function enhanceNavIcons() {
    const iconMap = {
      '/admin': 'layout-dashboard',
      '/admin/siswa': 'users',
      '/admin/tentor': 'user-check',
      '/admin/kelas': 'book-open',
      '/admin/keuangan': 'wallet',
      '/admin/lms': 'library',
      '/admin/rapor-tka': 'file-bar-chart',
      '/admin/akun': 'shield',
      '/admin/masukan': 'inbox',
      '/tentor': 'layout-dashboard',
      '/tentor/absensi': 'clipboard-check',
      '/tentor/lms': 'library',
      '/tentor/rapor': 'file-bar-chart',
      '/tentor/honor': 'banknote',
      '/siswa': 'home',
      '/siswa/belajar': 'book-open',
      '/siswa/rapor': 'award',
      '/siswa/profil': 'user'
    };

    document.querySelectorAll('.sidebar-nav a.nav-link').forEach((a) => {
      if (a.querySelector('[data-lucide], svg')) return;
      const href = a.getAttribute('href') || '';
      const iconName = iconMap[href];
      if (!iconName) return;
      const label = a.textContent.trim();
      a.innerHTML = '<i data-lucide="' + iconName + '"></i><span>' + escapeHtml(label) + '</span>';
    });
  }

  function openChangelogModal() {
    const existing = document.getElementById('sabilajar-changelog-modal');
    if (existing) existing.remove();

    const logs = (window.SABILAJAR_CONFIG && Array.isArray(window.SABILAJAR_CONFIG.CHANGELOG))
      ? window.SABILAJAR_CONFIG.CHANGELOG
      : [];

    const backdrop = document.createElement('div');
    backdrop.id = 'sabilajar-changelog-modal';
    backdrop.className = 'sabilajar-modal-backdrop';

    const listHtml = logs.map((entry) => {
      const items = (entry.items || []).map((t) => '<li>' + escapeHtml(t) + '</li>').join('');
      return (
        '<div class="changelog-entry">' +
        '<div><strong>' + escapeHtml(entry.version) + '</strong> · <small>' + escapeHtml(entry.date) + '</small></div>' +
        '<ul>' + items + '</ul>' +
        '</div>'
      );
    }).join('');

    backdrop.innerHTML =
      '<div class="sabilajar-modal-card" role="dialog" aria-modal="true">' +
      '<div class="sabilajar-modal-header">' +
      '<h2 class="sabilajar-modal-title"><i data-lucide="history"></i><span>Changelog Aplikasi</span></h2>' +
      '<button type="button" class="icon-info-btn" data-close-modal aria-label="Tutup"><i data-lucide="x"></i></button>' +
      '</div>' +
      (listHtml || '<p>Belum ada catatan perubahan.</p>') +
      '</div>';

    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop || e.target.closest('[data-close-modal]')) {
        backdrop.remove();
      }
    });

    document.body.appendChild(backdrop);
    refreshIcons();
  }

  function openFeedbackModal() {
    const existing = document.getElementById('sabilajar-feedback-modal');
    if (existing) existing.remove();

    const backdrop = document.createElement('div');
    backdrop.id = 'sabilajar-feedback-modal';
    backdrop.className = 'sabilajar-modal-backdrop';

    backdrop.innerHTML =
      '<div class="sabilajar-modal-card" role="dialog" aria-modal="true">' +
      '<div class="sabilajar-modal-header">' +
      '<h2 class="sabilajar-modal-title"><i data-lucide="message-square-plus"></i><span>Masukan &amp; Kendala</span></h2>' +
      '<button type="button" class="icon-info-btn" data-close-modal aria-label="Tutup"><i data-lucide="x"></i></button>' +
      '</div>' +
      '<div class="alert alert-error" id="fb-error" style="display:none;"></div>' +
      '<div class="alert alert-success" id="fb-success" style="display:none;"></div>' +
      '<form id="fb-form">' +
      '<div class="form-group">' +
      '<label class="form-label" for="fb-kategori">Jenis Laporan</label>' +
      '<select id="fb-kategori" class="form-select">' +
      '<option value="Kendala / Bug">Kendala / Bug</option>' +
      '<option value="Saran Fitur Baru">Saran Fitur Baru</option>' +
      '<option value="Perbaikan Tampilan">Perbaikan Tampilan</option>' +
      '<option value="Lainnya">Lainnya</option>' +
      '</select>' +
      '</div>' +
      '<div class="form-group">' +
      '<label class="form-label" for="fb-pesan">Pesan</label>' +
      '<textarea id="fb-pesan" rows="4" class="form-textarea" placeholder="Ceritakan kendala yang dialami atau fitur yang diinginkan..." required></textarea>' +
      '</div>' +
      '<div class="topbar-actions">' +
      '<button type="submit" class="btn btn-primary" id="fb-submit">Kirim ke Admin</button>' +
      '<button type="button" class="btn btn-outline" data-close-modal>Batal</button>' +
      '</div>' +
      '</form>' +
      '</div>';

    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop || e.target.closest('[data-close-modal]')) {
        backdrop.remove();
      }
    });

    const form = backdrop.querySelector('#fb-form');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errEl = backdrop.querySelector('#fb-error');
      const okEl = backdrop.querySelector('#fb-success');
      const btn = backdrop.querySelector('#fb-submit');
      const kategori = backdrop.querySelector('#fb-kategori').value;
      const pesan = backdrop.querySelector('#fb-pesan').value.trim();

      errEl.style.display = 'none';
      okEl.style.display = 'none';

      if (pesan.length < 5) {
        errEl.textContent = 'Tuliskan pesan minimal 5 karakter.';
        errEl.style.display = 'block';
        return;
      }

      btn.disabled = true;
      btn.textContent = 'Mengirim...';
      const res = await window.SabilajarApi.call('feedback.submit', {
        Kategori: kategori,
        Pesan: pesan,
        Halaman: window.location.pathname,
        Versi_App: getVersionLabel()
      });
      btn.disabled = false;
      btn.textContent = 'Kirim ke Admin';

      if (!res.success) {
        errEl.textContent = res.message || 'Gagal mengirim masukan.';
        errEl.style.display = 'block';
        return;
      }

      form.reset();
      okEl.textContent = res.message || 'Masukan terkirim ke Admin.';
      okEl.style.display = 'block';
    });

    document.body.appendChild(backdrop);
    refreshIcons();
  }

  window.SabilajarUI = {
    refreshIcons,
    openChangelogModal,
    openFeedbackModal
  };

  document.addEventListener('DOMContentLoaded', () => {
    const user = window.SabilajarAuth ? window.SabilajarAuth.getUser() : null;
    enhanceNavIcons();
    injectSidebarVersion(user);
    refreshIcons();
  });
})();